import { formatBp, formatMillions, formatNumber, formatVnd, parseAmount } from '../lib/format';
import {
  decodeSettlement,
  encodeSettlement,
  linkHasEstimates,
  MAX_DEPENDENTS,
  wholeNumber,
  type SettlementLinkData,
} from '../lib/settlement-link';
import {
  estimateYear,
  insuranceLooksTooHigh,
  settleYear,
  type AnnualInput,
  type AnnualResult,
  type SelfFileReason,
  type SettlementResult,
  type SettlementStatus,
} from '../lib/tax/annual';
import {
  EDUCATION_CAP,
  MEDICAL_CAP,
  PENSION_MONTHLY_CAP,
  SETTLEMENT_WAIVER,
  SIDE_INCOME_MONTHLY_LIMIT,
  type Region,
} from '../lib/tax/rules';
import { formatMoneyInput } from './money-input';
import { setupPeek } from './peek';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const input = (id: string) => $<HTMLInputElement>(id);
const select = (id: string) => $<HTMLSelectElement>(id);

const form = $<HTMLFormElement>('settle-form');
const amounts = {
  taxableGross: input('gross'),
  insurance: input('insurance'),
  withheld: input('withheld'),
  sideIncome: input('side-income'),
  sideWithheld: input('side-withheld'),
  medical: input('medical'),
  education: input('education'),
  charity: input('charity'),
  pension: input('pension'),
};
type AmountName = keyof typeof amounts;
const amountNames = Object.keys(amounts) as AmountName[];

const dependents = input('dependents');
const dependentList = $('dependent-list');
const pensionMonths = select('pension-months');
const singleEmployer = select('single-employer');
const stillEmployed = select('still-employed');
const estGross = input('est-gross');
const estBonus = input('est-bonus');
const estTo = select('est-to');
const headline = $('headline');
const peekValue = $('peek-value');
const breakdown = $('breakdown');
const linkFallback = input('link-fallback');
const toast = $('toast');
const srSummary = $('sr-summary');

const valueOf = (name: AmountName) => parseAmount(amounts[name].value) ?? 0;

const STATUS_LABEL: Record<SettlementStatus, string> = {
  refund: 'Bạn được hoàn',
  offset: 'Nộp thừa, bù trừ sang kỳ sau',
  even: 'Không phải nộp thêm',
  waived: 'Còn thiếu nhưng được miễn',
  owe: 'Bạn phải nộp thêm',
};

const STATUS_NOTE: Record<SettlementStatus, string> = {
  refund: 'Thuế đã khấu trừ nhiều hơn thuế phải nộp cả năm.',
  offset: `Số nộp thừa từ ${formatVnd(SETTLEMENT_WAIVER)} trở xuống không được hoàn mà bù trừ vào kỳ sau.`,
  even: 'Thuế đã khấu trừ bằng đúng thuế phải nộp cả năm. Quy định không nêu riêng trường hợp vừa đủ này có phải quyết toán hay không. Nếu cần chắc chắn, hãy hỏi công ty hoặc cơ quan thuế.',
  waived: `Số còn phải nộp từ ${formatVnd(SETTLEMENT_WAIVER)} trở xuống được miễn nộp, theo cách chúng tôi hiểu quy định. Văn bản không nói bạn được bỏ qua việc quyết toán.`,
  owe: 'Thuế đã khấu trừ ít hơn thuế phải nộp cả năm.',
};

/** Shown instead of STATUS_NOTE.even when no tax is due and none was withheld. */
const NO_TAX_NOTE =
  'Cả năm bạn chưa đến mức phải nộp thuế và số thuế đã khấu trừ là 0 đ, nên không có gì để hoàn hay nộp thêm. Quy định không nêu riêng trường hợp này có phải quyết toán hay không. Nếu cần chắc chắn, hãy hỏi công ty hoặc cơ quan thuế.';

const REASON_TEXT: Record<SelfFileReason, string> = {
  multipleEmployers: 'Trong năm bạn có hợp đồng từ 3 tháng trở lên ở nhiều nơi.',
  leftJob: 'Bạn không còn làm ở đó lúc quyết toán.',
  otherDeductions: 'Bạn muốn trừ chi phí y tế, giáo dục hoặc từ thiện.',
  sideIncomeMustMerge: 'Thu nhập phụ của bạn phải gộp vào quyết toán.',
};

/** Same outcome as STATUS_LABEL, short enough to compare two results side by side. */
function outcome(r: SettlementResult): string {
  const money = formatVnd(Math.abs(r.difference));
  switch (r.status) {
    case 'refund':
      return `Được hoàn ${money}`;
    case 'offset':
      return `Nộp thừa ${money}, bù trừ kỳ sau`;
    case 'even':
      return 'Không phải nộp thêm';
    case 'waived':
      return `Thiếu ${money}, được miễn`;
    case 'owe':
      return `Nộp thêm ${money}`;
  }
}

// --- Dependents ---

/** Months per dependent. Longer than the count on purpose, so lowering and raising it keeps the choices. */
let dependentMonths: number[] = [];

/** undefined when the field holds something other than a whole number. Blank counts as 0. */
const typedDependents = () => wholeNumber(dependents.value.trim() || '0');
const dependentCount = () => Math.min(MAX_DEPENDENTS, typedDependents() ?? 0);

function renderDependents() {
  const count = dependentCount();
  while (dependentMonths.length < count) dependentMonths.push(12);
  while (dependentList.children.length > count) dependentList.lastElementChild!.remove();
  for (let i = dependentList.children.length; i < count; i++) {
    const field = document.createElement('div');
    field.className = 'field';
    const label = document.createElement('label');
    label.htmlFor = `dependent-${i}`;
    label.textContent = `Người thứ ${i + 1}`;
    const months = document.createElement('select');
    months.id = label.htmlFor;
    for (let n = 1; n <= 12; n++) months.add(new Option(`${n} tháng`, String(n)));
    months.addEventListener('input', () => (dependentMonths[i] = Number(months.value)));
    field.append(label, months);
    dependentList.append(field);
  }
  dependentList.querySelectorAll('select').forEach((s, i) => (s.value = String(dependentMonths[i])));
  dependentList.hidden = count === 0;
}

// --- Reading and checking the form ---

function readInput(): AnnualInput {
  const result: AnnualInput = {
    taxableGross: valueOf('taxableGross'),
    insurance: valueOf('insurance'),
    withheld: valueOf('withheld'),
    dependentMonths: dependentMonths.slice(0, dependentCount()),
    singleEmployer: singleEmployer.value === '1',
    stillEmployed: stillEmployed.value === '1',
  };
  for (const name of ['pension', 'medical', 'education', 'charity', 'sideIncome', 'sideWithheld'] as const) {
    if (valueOf(name)) result[name] = valueOf(name);
  }
  if (result.pension) result.pensionMonths = Number(pensionMonths.value);
  return result;
}

/** settleYear rejects these too, but only the form can name the field in Vietnamese. */
function findErrors(i: AnnualInput): Partial<Record<AmountName, string>> {
  const errors: Partial<Record<AmountName, string>> = {};
  // Voluntary insurance can go with side income alone, tax withheld on the main income cannot.
  if (i.taxableGross === 0 && ((i.insurance && !i.sideIncome) || i.withheld)) {
    errors.taxableGross = 'Bạn chưa nhập thu nhập chịu thuế cả năm.';
  } else {
    if (i.insurance > i.taxableGross + (i.sideIncome ?? 0))
      errors.insurance = i.sideIncome
        ? 'Bảo hiểm đang lớn hơn tổng thu nhập cả năm, kể cả thu nhập phụ.'
        : 'Bảo hiểm đang lớn hơn thu nhập chịu thuế cả năm.';
    if (i.withheld > i.taxableGross) errors.withheld = 'Thuế đã khấu trừ đang lớn hơn thu nhập chịu thuế cả năm.';
  }
  if (!i.sideIncome && i.sideWithheld) errors.sideIncome = 'Bạn chưa nhập tổng thu nhập phụ cả năm.';
  else if ((i.sideWithheld ?? 0) > (i.sideIncome ?? 0))
    errors.sideWithheld = 'Thuế đã khấu trừ đang lớn hơn thu nhập phụ.';
  return errors;
}

function setError(el: HTMLInputElement | HTMLSelectElement, message = '') {
  $(`${el.id}-error`).textContent = message;
  if (message) el.setAttribute('aria-invalid', 'true');
  else el.removeAttribute('aria-invalid');
}

// --- Showing the result ---

/**
 * Screen readers get one short sentence after typing pauses, instead of the
 * whole result panel on every keystroke.
 */
let announceTimer: number | undefined;
function announce(text: string) {
  clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => (srSummary.textContent = text), 700);
}

type Tone = 'message' | 'good' | 'flat' | 'owe';
function showHeadline(label: string, value: string, note: string, tone: Tone, warning = '') {
  $('headline-label').textContent = $('peek-label').textContent = label;
  $('headline-note').textContent = note;
  $('headline-warning').textContent = warning;
  for (const el of [headline, peekValue]) {
    el.textContent = value;
    el.classList.toggle('is-message', tone === 'message');
    el.dataset.tone = tone;
  }
}

function showMessage(value: string, note: string) {
  showHeadline('Kết quả quyết toán', value, note, 'message');
  $('result-body').hidden = true;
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

const listItems = (texts: string[]) =>
  texts.map((text) => Object.assign(document.createElement('li'), { textContent: text }));

function renderBreakdown(r: SettlementResult, i: AnnualInput, isMerged: boolean) {
  const minus = (n: number) => (n ? `− ${formatVnd(n)}` : formatVnd(0));
  breakdown.replaceChildren();
  row(isMerged && i.taxableGross ? 'Thu nhập chịu thuế, gồm thu nhập phụ' : 'Thu nhập chịu thuế', formatVnd(r.income));
  row('Bảo hiểm bắt buộc', minus(r.insurance), { swatch: '--si' });
  if (r.pension) row('Hưu trí, bảo hiểm nhân thọ', minus(r.pension), { cls: 'sub' });
  row('Giảm trừ bản thân, 12 tháng', minus(r.personalDeduction), { cls: 'sub' });
  if (i.dependentMonths.length) {
    const months = i.dependentMonths.reduce((a, b) => a + b, 0);
    row(`Giảm trừ ${i.dependentMonths.length} người phụ thuộc, ${months} tháng`, minus(r.dependentDeduction), { cls: 'sub' });
  }
  if (r.medical) row('Chi phí khám chữa bệnh', minus(r.medical), { cls: 'sub' });
  if (r.education) row('Chi phí học tập', minus(r.education), { cls: 'sub' });
  if (r.charity) row('Đóng góp từ thiện', minus(r.charity), { cls: 'sub' });
  row('Thu nhập tính thuế', formatVnd(r.taxableIncome));
  row('Thuế phải nộp cả năm', formatVnd(r.tax), { swatch: '--tax' });
  row('Thuế đã khấu trừ', formatVnd(r.withheld));
  const label = r.difference > 0 ? 'Nộp thừa' : r.difference < 0 ? 'Còn thiếu' : 'Chênh lệch';
  row(label, formatVnd(Math.abs(r.difference)), { cls: 'total' });

  $('bracket-body').replaceChildren(
    ...(r.brackets.length
      ? r.brackets.map((b, n) => {
          const tr = document.createElement('tr');
          for (const text of [`${n + 1} (${formatBp(b.rateBp)})`, formatVnd(b.taxableInBracket), formatVnd(b.tax)])
            tr.insertCell().textContent = text;
          return tr;
        })
      : [Object.assign(document.createElement('tr'), { innerHTML: '<td colspan="3">Chưa đến mức phải nộp thuế.</td>' })]),
  );
}

const INSURANCE_NOTICE =
  'Số bảo hiểm có vẻ cao so với thu nhập. Phần người lao động đóng bắt buộc thường không quá 10,5% lương. Hãy kiểm tra xem bạn có cộng nhầm phần công ty đóng không. Nếu đã gồm BHXH hoặc BHYT tự nguyện, số này có thể vẫn đúng.';

function notes(r: SettlementResult, i: AnnualInput): string[] {
  const list: string[] = [];
  if (estimated.size) list.push('Kết quả đang dùng số ước tính, chưa phải số trên chứng từ khấu trừ thuế.');
  if (insuranceLooksTooHigh(i)) list.push(INSURANCE_NOTICE);
  if ((i.pension ?? 0) > r.pension)
    list.push(
      `Hưu trí, bảo hiểm nhân thọ chỉ được trừ ${formatVnd(r.pension)}, theo mức tối đa ${formatMillions(PENSION_MONTHLY_CAP)} mỗi tháng trong ${i.pensionMonths} tháng.`,
    );
  if ((i.medical ?? 0) > r.medical) list.push(`Chi phí khám chữa bệnh chỉ được trừ tối đa ${formatVnd(MEDICAL_CAP)} một năm.`);
  if ((i.education ?? 0) > r.education) list.push(`Chi phí học tập chỉ được trừ tối đa ${formatVnd(EDUCATION_CAP)} một năm.`);
  return list;
}

/** Fields left blank although the result depends on them. They count as 0; a typed 0 is an answer. */
function missingFields(i: AnnualInput): AmountName[] {
  const needed: AmountName[] = [];
  if (i.taxableGross) needed.push('insurance', 'withheld');
  if (i.sideIncome) needed.push('sideWithheld');
  return needed.filter((name) => !amounts[name].value);
}

const MISSING_TEXT: Partial<Record<AmountName, string>> = {
  insurance: 'bảo hiểm bắt buộc',
  withheld: 'thuế đã khấu trừ',
  sideWithheld: 'thuế đã khấu trừ trên thu nhập phụ',
};

function missingWarning(missing: AmountName[]): string {
  if (!missing.length) return '';
  const names = missing.map((name) => MISSING_TEXT[name]!);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} và ${names.at(-1)}` : names[0];
  return `Bạn chưa nhập ${list}, đang tính là 0 đ. Nhập đủ rồi mới biết bạn được hoàn hay phải nộp thêm.`;
}

/**
 * The estimated tax withheld assumes the dependents chosen in the estimate. If the main form
 * says otherwise, part of the refund or debt comes only from that assumption.
 * A link says that figures were estimated, but not what the estimate assumed.
 */
function estimateWarning(i: AnnualInput): string {
  if (estimated.size && !lastEstimate)
    return 'Liên kết này có số liệu ước tính, nên kết quả có thể khác thực tế. Hãy thay bằng số trên chứng từ khấu trừ thuế.';
  if (!lastEstimate || !estimated.has('withheld')) return '';
  const { dependents: assumed, months } = lastEstimate;
  const declared = i.dependentMonths;
  const sameCount = declared.length === assumed;
  if (sameCount && declared.every((m) => m === months)) return '';

  const company = assumed ? `trừ ${assumed} người phụ thuộc, mỗi người ${months} tháng` : 'không trừ người phụ thuộc nào';
  const total = declared.reduce((a, b) => a + b, 0);
  const own = declared.length ? `khai ${declared.length} người, tổng ${total} tháng` : 'không khai người nào';
  // With the same count, choosing the count again would change nothing.
  const fix = sameCount
    ? 'Hãy xem lại số tháng của từng người, hoặc nhập số trên chứng từ.'
    : 'Hãy chọn lại số người phụ thuộc ở phần ước tính rồi bấm điền lại, hoặc nhập số trên chứng từ.';
  return `Số thuế ước tính giả định công ty ${company}, còn bạn ${own}. Nếu thực tế công ty đã trừ khác, số tiền trên sẽ không đúng. ${fix}`;
}

const sideOverLimit = (i: AnnualInput) => (i.sideIncome ?? 0) > 12 * SIDE_INCOME_MONTHLY_LIMIT;

function sideVerdict({ mergeGain: gain, sideCanBeExcluded }: AnnualResult, i: AnnualInput, sideUnknown: boolean): string {
  if (sideUnknown)
    return 'Bạn chưa nhập thuế đã khấu trừ trên thu nhập phụ, nên chưa biết khoản này có được để riêng hay không. Kết quả ở trên đang tạm gộp.';
  if (!sideCanBeExcluded) {
    const why = sideOverLimit(i)
      ? `bình quân vượt ${formatMillions(SIDE_INCOME_MONTHLY_LIMIT)} mỗi tháng (tổng cả năm chia 12)`
      : 'thuế đã khấu trừ chưa đủ 10%';
    return `Khoản này phải gộp vào quyết toán vì ${why}. Kết quả ở trên đã gộp.`;
  }
  if (i.taxableGross === 0)
    return 'Bạn chỉ nhập thu nhập phụ, nên kết quả ở trên tính khi bạn quyết toán chính khoản này. Bạn không bắt buộc phải quyết toán nó.';
  if (gain === undefined)
    return 'Bạn thuộc diện tự quyết toán. Văn bản chưa nói rõ trường hợp này còn được để riêng khoản thu nhập phụ hay không, hãy hỏi cơ quan thuế.';
  if (gain === 0) return 'Hai cách không chênh nhau về số tiền bạn nhận lại hoặc phải nộp.';
  if (gain > 0) return `Gộp có lợi hơn ${formatVnd(gain)}, nhưng khi đó bạn phải tự quyết toán, không ủy quyền được.`;
  return `Để riêng có lợi hơn ${formatVnd(-gain)}.`;
}

/** Fills the result panel and returns a one-sentence summary for screen readers. */
function render(result: AnnualResult, i: AnnualInput): string {
  const { merged, mergeGain, sideCanBeExcluded } = result;
  // With side income only, leaving it out would settle nothing and hide the refund.
  const isMerged = merged !== undefined && (!sideCanBeExcluded || i.taxableGross === 0);
  const main = isMerged ? merged : result.main;

  const missing = missingFields(i);
  const provisional = missing.length > 0;
  // Over the limit the side income must be merged whatever tax was withheld on it.
  const sideUnknown = missing.includes('sideWithheld') && !sideOverLimit(i);

  let sideNote = '';
  if (merged && !isMerged)
    sideNote =
      mergeGain !== undefined
        ? ' Tính khi để riêng thu nhập phụ.'
        : ' Đây là số khi để riêng thu nhập phụ. Nếu phải gộp, kết quả sẽ khác, xem bên dưới.';
  else if (isMerged && i.taxableGross) sideNote = ' Đã gộp thu nhập phụ.';
  const tone = provisional ? 'flat' : main.status === 'owe' ? 'owe' : main.difference > 0 ? 'good' : 'flat';
  const warning = [missingWarning(missing), estimateWarning(i)].filter(Boolean).join(' ');
  const marks = [estimated.size ? 'ước tính' : '', provisional ? 'chưa đủ số liệu' : ''].filter(Boolean).join(', ');
  const statusNote = main.tax === 0 && main.withheld === 0 ? NO_TAX_NOTE : STATUS_NOTE[main.status];
  showHeadline(
    STATUS_LABEL[main.status] + (marks && ` (${marks})`),
    formatVnd(Math.abs(main.difference)),
    (provisional ? 'Đây mới là số tạm tính.' : statusNote) + sideNote,
    tone,
    warning,
  );

  renderBreakdown(main, i, isMerged);
  $('notes').replaceChildren(...listItems(notes(main, i)));

  $('side-block').hidden = !merged;
  if (merged) {
    $('side-options').hidden = isMerged;
    $('side-apart').textContent = outcome(main);
    $('side-merged').textContent = outcome(merged);
    $('side-verdict').textContent = sideVerdict(result, i, sideUnknown);
  }

  // A blank field can turn a refund into a debt, so nobody is told to settle because of it.
  const owes = main.status === 'owe' && !provisional;
  const mustSettle = owes ? 'Theo kết quả trên, bạn còn thiếu thuế nên cần quyết toán. ' : '';
  let filing = `${owes ? `${mustSettle}Bạn` : 'Khi quyết toán, bạn'} phải tự làm, không ủy quyền được, vì:`;
  let reasons = result.selfFileReasons
    .filter((r) => !(sideUnknown && r === 'sideIncomeMustMerge'))
    .map((r) => REASON_TEXT[r]);
  if (i.taxableGross === 0) {
    // The two employer questions do not apply without such a contract.
    filing = `${mustSettle}Chỉ người có thu nhập từ hợp đồng từ 3 tháng trở lên mới ủy quyền được. Bạn chưa nhập khoản này, nên ${owes ? '' : 'khi quyết toán thì '}phải tự làm.`;
    reasons = [];
  } else if (reasons.length === 0 && sideUnknown) {
    filing = 'Hãy nhập thuế đã khấu trừ trên thu nhập phụ để biết bạn có ủy quyền được hay phải tự quyết toán.';
  } else if (reasons.length === 0) {
    filing = `${mustSettle}Theo hai câu trả lời của bạn trong phần nhập số liệu, cả năm bạn chỉ có một nơi ký hợp đồng từ 3 tháng trở lên và còn làm ở đó lúc quyết toán, nên bạn có thể tự làm hoặc ủy quyền cho nơi trả lương làm thay.`;
    if (merged) filing += ' Ủy quyền chỉ dùng được khi để riêng thu nhập phụ.';
  }
  $('filing-verdict').textContent = filing;
  $('filing-reasons').replaceChildren(...listItems(reasons));
  $('filing-optional').hidden = main.difference <= 0;

  $('result-body').hidden = false;
  const apart = merged && !isMerged ? ' khi để riêng thu nhập phụ' : '';
  return [
    `${provisional ? 'Chưa đủ số liệu, tạm tính: ' : ''}${outcome(main)}${apart}.`,
    `Thuế phải nộp cả năm ${formatVnd(main.tax)}.`,
    estimated.size ? 'Đây là số ước tính.' : '',
    warning,
    insuranceLooksTooHigh(i) ? INSURANCE_NOTICE : '',
  ]
    .filter(Boolean)
    .join(' ');
}

function update(speak = true) {
  renderDependents();
  renderEstimateNote();
  toast.textContent = '';
  linkFallback.hidden = true;

  const i = readInput();
  const errors = findErrors(i);
  for (const name of ['taxableGross', 'insurance', 'withheld', 'sideIncome', 'sideWithheld'] as const)
    setError(amounts[name], errors[name]);
  // An error on the same field already says what to check.
  $('insurance-notice').textContent = !errors.insurance && insuranceLooksTooHigh(i) ? INSURANCE_NOTICE : '';

  const dependentsError =
    typedDependents() === undefined ? `Số người phụ thuộc phải là số nguyên từ 0 đến ${MAX_DEPENDENTS}.` : '';
  setError(dependents, dependentsError);

  const messages = Object.values(errors);
  if (dependentsError) messages.push(dependentsError);
  if (messages.length === 0 && !i.taxableGross && !i.sideIncome) {
    showMessage('Chưa có số liệu', 'Nhập thu nhập, bảo hiểm và thuế đã khấu trừ cả năm để xem kết quả.');
    clearTimeout(announceTimer);
    srSummary.textContent = '';
    return;
  }

  let result: AnnualResult | undefined;
  if (messages.length === 0) {
    try {
      result = settleYear(i);
    } catch {
      messages.push('Có số liệu không hợp lệ, hãy xem lại các ô đã nhập.');
    }
  }
  if (!result) {
    showMessage('Kiểm tra lại số liệu', messages.join(' '));
    if (speak) announce(`Kiểm tra lại số liệu. ${messages.join(' ')}`);
    return;
  }
  const summary = render(result, i);
  if (speak) announce(summary);
}

// --- Share link ---

/** Other fragments are plain anchors on the page. */
const hasShareData = () => location.hash.includes('=');

function loadLink() {
  if (!hasShareData()) return;
  const data = decodeSettlement(location.hash);
  if (Object.keys(data).length === 0) return;

  form.reset();
  estimated.clear();
  lastEstimate = undefined;
  setUndo(undefined);
  setError(estGross);
  setError(estTo);
  for (const name of amountNames) {
    const value = data[name];
    // A typed 0 stays a figure; only a field missing from the link is blank.
    amounts[name].value = value === undefined ? '' : formatNumber(value);
  }
  if (linkHasEstimates(location.hash)) {
    for (const name of estimatedNames) if (data[name] !== undefined) estimated.add(name);
  }
  dependentMonths = data.dependentMonths ?? [];
  dependents.value = String(dependentMonths.length);
  pensionMonths.value = String(data.pensionMonths ?? 12);
  singleEmployer.value = data.singleEmployer === false ? '0' : '1';
  stillEmployed.value = data.stillEmployed === false ? '0' : '1';
  const open = (id: string, names: AmountName[]) =>
    ($<HTMLDetailsElement>(id).open = names.some((name) => data[name] !== undefined));
  open('side-details', ['sideIncome', 'sideWithheld']);
  open('expense-details', ['medical', 'education', 'charity']);
  open('pension-details', ['pension']);
}

/** Every change made by the user goes through here. Amounts are never written to the URL. */
function edited() {
  if (hasShareData()) history.replaceState(null, '', location.pathname + location.search);
  update();
}

/** Like readInput, but keeps a blank field apart from a typed 0. */
function linkData(): SettlementLinkData {
  const data: SettlementLinkData = readInput();
  for (const name of amountNames) data[name] = parseAmount(amounts[name].value) ?? undefined;
  return data;
}

$('copy-link').addEventListener('click', async () => {
  const link = `${location.origin}${location.pathname}#${encodeSettlement(linkData(), estimated.size > 0)}`;
  try {
    await navigator.clipboard.writeText(link);
    linkFallback.hidden = true;
    toast.textContent = 'Đã sao chép liên kết';
    setTimeout(() => (toast.textContent = ''), 2500);
  } catch {
    toast.textContent = 'Không tự sao chép được. Hãy sao chép liên kết bên dưới.';
    linkFallback.value = link;
    linkFallback.hidden = false;
    linkFallback.focus();
    linkFallback.select();
  }
});

// --- Estimate from a monthly salary ---

/** Main fields still holding an estimated figure. */
const estimated = new Set<AmountName>();
const estimatedNames = ['taxableGross', 'insurance', 'withheld'] as const;

/** The estimate inputs as one string, to notice changes made after filling. */
const estimateInputs = () =>
  [estGross, estBonus, select('est-from'), estTo, select('est-dependents'), select('est-region')]
    .map((el) => el.value)
    .join('|');

/** What the last estimate used. Unknown when the figures came from a link. */
let lastEstimate: { dependents: number; months: number; inputs: string } | undefined;

/** State before an estimate replaced figures typed by hand. */
let undo: { values: string[]; estimated: AmountName[]; lastEstimate: typeof lastEstimate } | undefined;
function setUndo(state: typeof undo) {
  undo = state;
  $('est-undo').hidden = !state;
}

function renderEstimateNote() {
  $('est-note').hidden = estimated.size === 0;
  const stale = estimated.size > 0 && lastEstimate && lastEstimate.inputs !== estimateInputs();
  $('est-stale').textContent = stale ? 'Bạn đã đổi số liệu ước tính, bấm điền lại để cập nhật.' : '';
}

$('est-fill').addEventListener('click', () => {
  const gross = parseAmount(estGross.value) ?? 0;
  const fromMonth = Number(select('est-from').value);
  const toMonth = Number(estTo.value);
  setError(estGross, gross ? '' : 'Nhập lương gross mỗi tháng để ước tính.');
  setError(estTo, fromMonth > toMonth ? 'Tháng kết thúc phải từ tháng bắt đầu trở đi.' : '');
  if (!gross) return estGross.focus();
  if (fromMonth > toMonth) return estTo.focus();

  const assumed = Number(select('est-dependents').value);
  const total = estimateYear({
    gross,
    fromMonth,
    toMonth,
    bonus: parseAmount(estBonus.value) ?? 0,
    dependents: assumed,
    region: Number(select('est-region').value) as Region,
  });
  // Estimating again keeps the earlier undo: it still leads back to the typed figures.
  if (estimatedNames.some((name) => amounts[name].value && !estimated.has(name)))
    setUndo({ values: estimatedNames.map((name) => amounts[name].value), estimated: [...estimated], lastEstimate });
  lastEstimate = { dependents: assumed, months: toMonth - fromMonth + 1, inputs: estimateInputs() };
  for (const name of estimatedNames) {
    amounts[name].value = formatNumber(total[name]);
    estimated.add(name);
  }
  edited();
});

$('est-undo').addEventListener('click', () => {
  if (!undo) return;
  const { values } = undo;
  estimatedNames.forEach((name, n) => (amounts[name].value = values[n]));
  estimated.clear();
  for (const name of undo.estimated) estimated.add(name);
  lastEstimate = undo.lastEstimate;
  setUndo(undefined);
  edited();
  // The button is gone, so give the keyboard a sensible place to continue.
  amounts.taxableGross.focus();
});

// --- Events ---

for (const el of [...Object.values(amounts), estGross, estBonus]) {
  el.addEventListener('input', () => formatMoneyInput(el));
}
for (const name of amountNames) {
  amounts[name].addEventListener('input', () => {
    estimated.delete(name);
    // Undoing now would also throw away this edit.
    if ((estimatedNames as readonly AmountName[]).includes(name)) setUndo(undefined);
  });
}
estGross.addEventListener('input', () => setError(estGross));
for (const id of ['est-from', 'est-to']) select(id).addEventListener('input', () => setError(estTo));
dependents.addEventListener('change', () => {
  // Leave an invalid entry in place next to its error message.
  if (typedDependents() !== undefined) dependents.value = String(dependentCount());
});
for (const btn of form.querySelectorAll<HTMLButtonElement>('[data-step]')) {
  btn.addEventListener('click', () => {
    dependents.value = String(Math.max(0, Math.min(MAX_DEPENDENTS, dependentCount() + Number(btn.dataset.step))));
    edited();
  });
}
form.addEventListener('input', edited);
form.addEventListener('submit', (e) => e.preventDefault());
window.addEventListener('hashchange', () => {
  if (!hasShareData()) return;
  loadLink();
  update();
});

loadLink();
update(false);
// The page grows once there is a result, so do not rely on its height at load.
setupPeek(100_000);
