import { compareWithOldLaw, grossToNet, netToGross, type SalaryResult } from '../lib/tax/calc';
import { employerTotalBp, type Period, type Region } from '../lib/tax/rules';
import { formatBp, formatNumber, formatVnd, parseAmount } from '../lib/format';
import {
  decodeSalary,
  encodeSalary,
  hasSalaryData,
  MAX_DEPENDENTS,
  stripSalaryParams,
  type SalaryLinkData,
} from '../lib/salary-link';
import { defaultSalaryPeriod, regionLabel, toPeriod, type SalaryPeriod } from '../lib/salary-period';
import { formatMoneyInput } from './money-input';
import { setupPeek } from './peek';

type Mode = 'g2n' | 'n2g';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const form = $<HTMLFormElement>('calc-form');
const amount = $<HTMLInputElement>('amount');
const amountLabel = $<HTMLLabelElement>('amount-label');
const dependents = $<HTMLInputElement>('dependents');
const region = $<HTMLSelectElement>('region');
const period = $<HTMLSelectElement>('period');
const insurance = $<HTMLInputElement>('insurance');
const exempt = $<HTMLInputElement>('exempt');
const noInsurance = $<HTMLInputElement>('no-insurance');
const headline = $('headline');
const headlineLabel = $('headline-label');
const split = $('split');
const breakdown = $('breakdown');
const compare = $('compare');
const bracketBody = $('bracket-body');
const employer = $('employer');
const toast = $('toast');
const linkFallback = $<HTMLInputElement>('link-fallback');
const peekLabel = $('peek-label');
const peekValue = $('peek-value');
const srSummary = $('sr-summary');

const mode = (): Mode =>
  (form.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value as Mode) ?? 'g2n';

const dependentCount = () => Math.max(0, Math.min(MAX_DEPENDENTS, Math.floor(Number(dependents.value) || 0)));

function row(label: string, value: string, opts: { swatch?: string; cls?: string } = {}) {
  const dt = document.createElement('dt');
  const dd = document.createElement('dd');
  if (opts.swatch) {
    const s = document.createElement('span');
    s.className = 'swatch';
    s.style.background = `var(${opts.swatch})`;
    dt.append(s);
  }
  dt.append(label);
  dd.textContent = value;
  if (opts.cls) {
    dt.classList.add(opts.cls);
    dd.classList.add(opts.cls);
  }
  breakdown.append(dt, dd);
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let displayed: number | undefined;
let target: number | undefined;
let frame = 0;

function showValue(value: number) {
  displayed = value;
  headline.textContent = peekValue.textContent = formatVnd(value);
}

// Both displays share one timeline. A later update may repeat the target.
function countTo(value: number) {
  if (target === value) return;
  cancelAnimationFrame(frame);
  target = value;
  const from = displayed;
  if (from === undefined || from === value || reducedMotion.matches) {
    showValue(value);
    return;
  }

  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.max(0, (now - start) / 350);
    if (t >= 1) {
      showValue(value);
      return;
    }
    showValue(Math.round(value + (from - value) * (1 - t) ** 3));
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && target !== undefined) {
    cancelAnimationFrame(frame);
    showValue(target);
  }
});

/** The employer rate changes one month into the 2027 period (NĐ 424/2026), so that period also shows February. */
const RATE_CHANGE: Period = { year: 2027, month: 2 };

function employerText(r: SalaryResult, later?: SalaryResult) {
  if (r.employerInsurance.total === 0) return '';
  const rate = (p: Period) => formatBp(employerTotalBp(p));
  const text = `Công ty đóng thêm ${formatVnd(r.employerInsurance.total)} bảo hiểm (${rate(toPeriod(period.value))}), tổng chi phí ${formatVnd(r.employerCost)}.`;
  if (!later) return text;
  return `${text} Từ 01/02 đến hết 2027: ${formatVnd(later.employerInsurance.total)} (${rate(RATE_CHANGE)}), tổng chi phí ${formatVnd(later.employerCost)}.`;
}

function render(r: SalaryResult, m: Mode, deps: number, later?: SalaryResult) {
  headlineLabel.textContent = m === 'g2n' ? 'Lương net mỗi tháng' : 'Lương gross cần thỏa thuận';
  peekLabel.textContent = m === 'g2n' ? 'Lương net' : 'Lương gross cần';
  headline.style.color = peekValue.style.color = m === 'g2n' ? 'var(--net)' : 'var(--ink)';
  countTo(m === 'g2n' ? r.net : r.gross);

  const ins = r.employeeInsurance;
  const parts = { net: r.net, si: ins.total, tax: r.incomeTax };
  // Stack cumulative widths so the boundaries move without reflow.
  let cumulative = 0;
  for (const [key, value] of Object.entries(parts)) {
    const segment = split.querySelector<HTMLElement>(`[data-seg="${key}"]`)!;
    cumulative += value;
    segment.style.transform = `scaleX(${r.gross > 0 ? cumulative / r.gross : 0})`;
    $(`legend-${key}`).textContent = formatVnd(value);
  }

  breakdown.replaceChildren();
  row('Lương gross', formatVnd(r.gross), { cls: m === 'n2g' ? 'total' : undefined });
  row(`BHXH (8%)`, `− ${formatVnd(ins.socialInsurance)}`, { swatch: '--si' });
  row(`BHYT (1,5%)`, `− ${formatVnd(ins.healthInsurance)}`, { swatch: '--si' });
  row(`BHTN (1%)`, `− ${formatVnd(ins.unemploymentInsurance)}`, { swatch: '--si' });
  if (r.taxExemptIncome > 0) row('Tiền làm thêm giờ (miễn thuế)', formatVnd(r.taxExemptIncome), { cls: 'sub' });
  row('Giảm trừ bản thân', formatVnd(r.personalDeduction), { cls: 'sub' });
  if (deps > 0) row(`Giảm trừ ${deps} người phụ thuộc`, formatVnd(r.dependentDeduction), { cls: 'sub' });
  row('Thu nhập tính thuế', formatVnd(r.taxableIncome), { cls: 'sub' });
  row('Thuế TNCN', r.incomeTax ? `− ${formatVnd(r.incomeTax)}` : formatVnd(0), { swatch: '--tax' });
  row('Lương net', formatVnd(r.net), { swatch: '--net', cls: m === 'g2n' ? 'total' : undefined });

  bracketBody.replaceChildren(
    ...(r.brackets.length
      ? r.brackets.map((b, i) => {
          const tr = document.createElement('tr');
          for (const text of [`${i + 1} (${formatBp(b.rateBp)})`, formatVnd(b.taxableInBracket), formatVnd(b.tax)]) {
            const td = document.createElement('td');
            td.textContent = text;
            tr.append(td);
          }
          return tr;
        })
      : [Object.assign(document.createElement('tr'), { innerHTML: '<td colspan="3">Chưa đến mức phải nộp thuế.</td>' })]),
  );

  const old = compareWithOldLaw(r, deps);
  if (old.incomeTax === 0 && r.incomeTax === 0) {
    compare.textContent = 'Không phải nộp thuế theo cả luật cũ và luật mới.';
  } else if (old.monthlySaving > 0) {
    compare.innerHTML = '';
    compare.append(
      'Nộp ít hơn luật cũ ',
      Object.assign(document.createElement('strong'), { textContent: `${formatVnd(old.monthlySaving)} mỗi tháng` }),
      `, ${formatVnd(old.monthlySaving * 12)} mỗi năm.`,
    );
  } else {
    compare.textContent = `Bằng thuế theo luật cũ (${formatVnd(old.incomeTax)}).`;
  }
  if (r.taxExemptIncome > 0) {
    // compareWithOldLaw treats overtime as fully exempt under both laws; the old law only exempted the premium part.
    compare.append(
      ' Riêng tiền làm thêm, luật cũ chỉ miễn phần trả cao hơn lương thường, nên thuế theo luật cũ thực tế có thể cao hơn.',
    );
  }

  employer.hidden = r.employerInsurance.total === 0;
  employer.textContent = employerText(r, later);
}

/**
 * Screen readers get one short sentence after typing pauses, instead of the
 * whole result panel on every keystroke.
 */
let announceTimer: number | undefined;
function announce(text: string) {
  clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => (srSummary.textContent = text), 700);
}

function summary(r: SalaryResult, m: Mode) {
  const ins = r.employeeInsurance.total;
  const lead = m === 'g2n' ? `Lương net ${formatVnd(r.net)}` : `Lương gross cần ${formatVnd(r.gross)}`;
  return `${lead}. Bảo hiểm ${formatVnd(ins)}, thuế TNCN ${formatVnd(r.incomeTax)}.`;
}

/** Region options show the minimum wage of the selected period. */
function labelRegions() {
  for (const option of region.options) {
    option.textContent = regionLabel(Number(option.value) as Region, period.value as SalaryPeriod);
  }
}

function update(speak = true) {
  toast.textContent = '';
  linkFallback.hidden = true;
  labelRegions();
  const m = mode();
  amountLabel.textContent = m === 'g2n' ? 'Lương gross mỗi tháng' : 'Lương net mong muốn mỗi tháng';
  insurance.disabled = noInsurance.checked;

  const value = parseAmount(amount.value) ?? 0;
  const deps = dependentCount();
  const base = {
    dependents: deps,
    region: Number(region.value) as Region,
    period: toPeriod(period.value),
    insuranceSalary: parseAmount(insurance.value) ?? undefined,
    taxExemptIncome: parseAmount(exempt.value) ?? 0,
    noInsurance: noInsurance.checked,
  };
  try {
    const r =
      m === 'g2n'
        ? grossToNet({ ...base, gross: Math.max(value, base.taxExemptIncome) })
        : netToGross({ ...base, net: value });
    const later =
      period.value === '2027-01' ? grossToNet({ ...base, gross: r.gross, period: RATE_CHANGE }) : undefined;
    render(r, m, deps, later);
    amount.removeAttribute('aria-invalid');
    if (speak) announce(summary(r, m));
  } catch {
    cancelAnimationFrame(frame);
    displayed = target = undefined;
    headline.textContent = peekValue.textContent = 'Kiểm tra lại số liệu';
    amount.setAttribute('aria-invalid', 'true');
    if (speak) announce('Kiểm tra lại số liệu');
  }
}

// --- Share link ---

/** Sets every field from a link. Only the amount and dependents keep their HTML default when absent. */
function fill(data: SalaryLinkData) {
  form.reset();
  const money = (n: number | null | undefined) => (n === null || n === undefined ? '' : formatNumber(n));
  if (data.reverse) form.querySelector<HTMLInputElement>('input[value="n2g"]')!.checked = true;
  if (data.amount !== undefined) amount.value = money(data.amount);
  if (data.dependents) dependents.value = String(data.dependents);
  region.value = String(data.region ?? 1);
  // Reset returns to the period preselected at build time, not the visitor's.
  period.value = data.period;
  insurance.value = money(data.insurance);
  exempt.value = money(data.exempt);
  noInsurance.checked = data.noInsurance ?? false;
  form.querySelector<HTMLDetailsElement>('details.more')!.open =
    data.insurance !== undefined || data.exempt !== undefined || noInsurance.checked;
}

function formData(): SalaryLinkData {
  return {
    reverse: mode() === 'n2g',
    amount: parseAmount(amount.value),
    dependents: dependentCount(),
    region: Number(region.value) as Region,
    period: period.value as SalaryPeriod,
    insurance: parseAmount(insurance.value) ?? undefined,
    exempt: parseAmount(exempt.value) ?? undefined,
    noInsurance: noInsurance.checked,
  };
}

/**
 * Figures live after "#", which is never sent to the server. Links shared earlier
 * carry them in the query: those are read once and the address is rewritten.
 */
function loadPage() {
  const { pathname, search, hash } = location;
  const fromHash = hasSalaryData(hash);
  const fromQuery = hasSalaryData(search);
  if (fromHash) fill(decodeSalary(hash, new Date()));
  else if (fromQuery) fill(decodeSalary(search, new Date()));
  else fill({ period: defaultSalaryPeriod(new Date()) });
  if (fromQuery) {
    const fragment = fromHash ? hash : `#${encodeSalary(formData())}`;
    history.replaceState(null, '', pathname + stripSalaryParams(search) + fragment);
  }
}

/** Every change made by the user goes through here. Figures are never written to the URL. */
function edited() {
  if (hasSalaryData(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  update();
}

$('copy-link').addEventListener('click', async () => {
  const link = `${location.origin}${location.pathname}#${encodeSalary(formData())}`;
  try {
    await navigator.clipboard.writeText(link);
    linkFallback.hidden = true;
    toast.textContent = 'Đã sao chép liên kết';
    setTimeout(() => (toast.textContent = ''), 2500);
  } catch {
    toast.textContent = 'Không tự sao chép được, hãy chép liên kết bên dưới.';
    linkFallback.value = link;
    linkFallback.hidden = false;
    linkFallback.focus();
    linkFallback.select();
  }
});

// --- Events ---

for (const input of [amount, insurance, exempt]) {
  input.addEventListener('input', (e) => formatMoneyInput(input, e));
}
form.addEventListener('input', edited);
form.addEventListener('submit', (e) => e.preventDefault());

for (const btn of form.querySelectorAll<HTMLButtonElement>('[data-step]')) {
  btn.addEventListener('click', () => {
    dependents.value = String(Math.max(0, Math.min(MAX_DEPENDENTS, dependentCount() + Number(btn.dataset.step))));
    edited();
  });
}
window.addEventListener('hashchange', () => {
  if (!hasSalaryData(location.hash)) return;
  fill(decodeSalary(location.hash, new Date()));
  update();
});

loadPage();
update(false);
setupPeek();
