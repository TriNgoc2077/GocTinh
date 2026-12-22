import { formatNumber } from './format';
import { regionalMinimumWage, type Period, type Region } from './tax/rules';

/** Salary periods the calculator offers, newest first. `value` is also the `ky` URL parameter. */
export const SALARY_PERIODS = [
  { value: '2027-01', label: 'Từ tháng 1/2027' },
  { value: '2026-07', label: 'Tháng 7 đến 12/2026' },
  { value: '2026-01', label: 'Tháng 1 đến 6/2026' },
] as const;

export type SalaryPeriod = (typeof SALARY_PERIODS)[number]['value'];

/** What a link with a salary but no `ky` meant when it was made. Must not move with the date. */
const UNMARKED_LINK_PERIOD: SalaryPeriod = '2026-07';

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

export function defaultSalaryPeriod(now: Date): SalaryPeriod {
  const vietnamYear = new Date(now.getTime() + VIETNAM_OFFSET_MS).getUTCFullYear();
  return vietnamYear >= 2027 ? '2027-01' : '2026-07';
}

export function resolveSalaryPeriod(params: URLSearchParams, now: Date): SalaryPeriod {
  const known = SALARY_PERIODS.find((p) => p.value === params.get('ky'));
  if (known) return known.value;
  return params.has('luong') ? UNMARKED_LINK_PERIOD : defaultSalaryPeriod(now);
}

export function toPeriod(value: string): Period {
  const [year, month] = value.split('-').map(Number);
  return { year, month };
}

const ROMAN: Record<Region, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };

/** Text of a region option, with the minimum wage in force in that period. */
export function regionLabel(region: Region, period: SalaryPeriod): string {
  return `Vùng ${ROMAN[region]} (lương tối thiểu ${formatNumber(regionalMinimumWage(region, toPeriod(period)))} đ)`;
}
