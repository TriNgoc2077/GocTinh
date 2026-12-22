import { compareWithOldLaw, grossToNet, netToGross, type SalaryResult } from '../lib/tax/calc';
import type { Period, Region } from '../lib/tax/rules';
import { formatBp, formatVnd, parseAmount } from '../lib/format';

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
const peek = $('peek');
const peekLabel = $('peek-label');
const peekValue = $('peek-value');
const srSummary = $('sr-summary');

const mode = (): Mode =>
  (form.querySelector<HTMLInputElement>('input[name="mode"]:checked')?.value as Mode) ?? 'g2n';

const toPeriod = (v: string): Period => {
  const [y, m] = v.split('-').map(Number);
  return { year: y, month: m };
};

const dependentCount = () => Math.max(0, Math.min(20, Math.floor(Number(dependents.value) || 0)));

/** Re-format a money input in place, keeping the caret at the same digit. */
function formatMoneyInput(input: HTMLInputElement) {
  const caret = input.selectionStart ?? input.value.length;
  const digitsBeforeCaret = input.value.slice(0, caret).replace(/\D/g, '').length;
  const n = parseAmount(input.value);
  input.value = n === null ? '' : new Intl.NumberFormat('vi-VN').format(n);
  let pos = 0;
  let seen = 0;
  while (pos < input.value.length && seen < digitsBeforeCaret) {
    if (/\d/.test(input.value[pos])) seen++;
    pos++;
  }
  if (document.activeElement === input) input.setSelectionRange(pos, pos);
}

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

// Both displays share one timeline. A change event after input may repeat the target.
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

function render(r: SalaryResult, m: Mode, deps: number) {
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
    compare.textContent = 'Mức lương này không phải nộp thuế TNCN theo cả luật cũ và luật mới.';
  } else if (old.monthlySaving > 0) {
    compare.innerHTML = '';
    compare.append(
      'So với luật cũ, bạn nộp ít hơn ',
      Object.assign(document.createElement('strong'), { textContent: `${formatVnd(old.monthlySaving)} mỗi tháng` }),
      `, tức ${formatVnd(old.monthlySaving * 12)} mỗi năm. Luật cũ tính thuế ${formatVnd(old.incomeTax)}.`,
    );
  } else {
    compare.textContent = `Số thuế bằng với luật cũ (${formatVnd(old.incomeTax)}).`;
  }
  if (r.taxExemptIncome > 0) {
    // compareWithOldLaw treats overtime as fully exempt under both laws; the old law only exempted the premium part.
    compare.append(
      ' Phép so sánh coi tiền làm thêm giờ được miễn thuế ở cả hai luật. Thực ra luật cũ chỉ miễn phần trả cao hơn lương thường, nên luật cũ thu nhiều thuế hơn con số trên.',
    );
  }

  employer.hidden = r.employerInsurance.total === 0;
  employer.textContent =
    r.employerInsurance.total > 0
      ? `Doanh nghiệp đóng thêm ${formatVnd(r.employerInsurance.total)} bảo hiểm (21,5%). Tổng chi phí cho vị trí này: ${formatVnd(r.employerCost)}.`
      : '';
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

function syncUrl() {
  const p = new URLSearchParams();
  if (mode() === 'n2g') p.set('chieu', 'net');
  const a = parseAmount(amount.value);
  if (a !== null) p.set('luong', String(a));
  if (dependentCount()) p.set('npt', String(dependentCount()));
  if (region.value !== '1') p.set('vung', region.value);
  if (period.value !== '2026-07') p.set('ky', period.value);
  const i = parseAmount(insurance.value);
  if (i !== null) p.set('bh', String(i));
  const e = parseAmount(exempt.value);
  if (e) p.set('ot', String(e));
  if (noInsurance.checked) p.set('khongbh', '1');
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

function readUrl() {
  const p = new URLSearchParams(location.search);
  const fmt = (v: string | null) => (v && parseAmount(v) !== null ? new Intl.NumberFormat('vi-VN').format(parseAmount(v)!) : '');
  if (p.get('chieu') === 'net') form.querySelector<HTMLInputElement>('input[value="n2g"]')!.checked = true;
  if (p.has('luong')) amount.value = fmt(p.get('luong'));
  if (p.has('npt')) dependents.value = String(Number(p.get('npt')) || 0);
  if (['1', '2', '3', '4'].includes(p.get('vung') ?? '')) region.value = p.get('vung')!;
  if (p.get('ky') === '2026-01') period.value = '2026-01';
  insurance.value = fmt(p.get('bh'));
  exempt.value = fmt(p.get('ot'));
  noInsurance.checked = p.get('khongbh') === '1';
  if (p.has('bh') || p.has('ot') || noInsurance.checked)
    form.querySelector<HTMLDetailsElement>('details.more')!.open = true;
}

function update(speak = true) {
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
    render(r, m, deps);
    amount.removeAttribute('aria-invalid');
    if (speak) announce(summary(r, m));
  } catch {
    cancelAnimationFrame(frame);
    displayed = target = undefined;
    headline.textContent = peekValue.textContent = 'Kiểm tra lại số liệu';
    amount.setAttribute('aria-invalid', 'true');
    if (speak) announce('Kiểm tra lại số liệu');
  }
  syncUrl();
}

for (const input of [amount, insurance, exempt]) {
  input.addEventListener('input', () => formatMoneyInput(input));
}
form.addEventListener('input', () => update());
form.addEventListener('change', () => update());
form.addEventListener('submit', (e) => e.preventDefault());

for (const btn of form.querySelectorAll<HTMLButtonElement>('[data-step]')) {
  btn.addEventListener('click', () => {
    dependents.value = String(Math.max(0, Math.min(20, dependentCount() + Number(btn.dataset.step))));
    update();
  });
}

$('copy-link').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    toast.textContent = 'Đã sao chép liên kết';
  } catch {
    toast.textContent = 'Không sao chép được. Hãy sao chép địa chỉ trên thanh trình duyệt.';
  }
  setTimeout(() => (toast.textContent = ''), 2500);
});

/**
 * Mobile peek bar: on narrow screens the result sits below the form, so show the
 * headline figure in a bar pinned to the bottom until the real headline scrolls
 * into view. Once the reader has scrolled past it (into the article), stay hidden.
 */
function setupPeek() {
  if (!('IntersectionObserver' in window)) return;
  const setOff = (off: boolean) => {
    peek.classList.toggle('is-off', off);
    peek.inert = off;
  };
  setOff(true);
  peek.hidden = false;
  // Include the page above the viewport so jumping straight to the footer
  // also crosses the observer boundary, even if the headline was skipped.
  new IntersectionObserver(([entry]) => setOff(entry.isIntersecting), {
    rootMargin: `${document.documentElement.scrollHeight}px 0px 0px`,
  }).observe(headline);
  $('peek-more').addEventListener('click', () => {
    $('result-heading').closest('section')!.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    $('headline-block').focus({ preventScroll: true });
  });
}

readUrl();
update(false);
setupPeek();
