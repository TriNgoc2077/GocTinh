import { parseAmount } from './format';
import { resolveSalaryPeriod, type SalaryPeriod } from './salary-period';
import type { Region } from './tax/rules';

/** Calculator inputs as carried by a link. An absent field means the form's default. */
export interface SalaryLinkData {
  /** The amount is the net wanted, not the gross. */
  reverse?: boolean;
  /** null: the field is blank, so the default figure must not replace it. */
  amount?: number | null;
  dependents?: number;
  region?: Region;
  period: SalaryPeriod;
  insurance?: number;
  exempt?: number;
  noInsurance?: boolean;
}

const KEYS = ['chieu', 'luong', 'npt', 'vung', 'ky', 'bh', 'ot', 'khongbh'];
/** Most dependents the calculator accepts, typed or from a link. */
export const MAX_DEPENDENTS = 20;

/** Takes a fragment or a query string, with or without its "#" or "?". */
const linkParams = (text: string) => new URLSearchParams(text.replace(/^#/, ''));

/** Whether a fragment or query holds calculator inputs. Plain anchors such as "#calculator" do not. */
export function hasSalaryData(text: string): boolean {
  const p = linkParams(text);
  return KEYS.some((key) => p.has(key));
}

/** Data for the part after "#", without the "#". */
export function encodeSalary(data: SalaryLinkData): string {
  const p = new URLSearchParams();
  if (data.reverse) p.set('chieu', 'net');
  p.set('luong', String(data.amount ?? ''));
  if (data.dependents) p.set('npt', String(data.dependents));
  if (data.region && data.region !== 1) p.set('vung', String(data.region));
  p.set('ky', data.period);
  if (data.insurance !== undefined) p.set('bh', String(data.insurance));
  if (data.exempt) p.set('ot', String(data.exempt));
  if (data.noInsurance) p.set('khongbh', '1');
  return p.toString();
}

/**
 * Reads a link that may be damaged or edited by hand: invalid values are left out.
 * `text` is a fragment or, for links shared before the move to "#", a query string.
 */
export function decodeSalary(text: string, now: Date): SalaryLinkData {
  const p = linkParams(text);
  const data: SalaryLinkData = { period: resolveSalaryPeriod(p, now) };
  const amount = (key: string) => parseAmount(p.get(key) ?? '');

  if (p.get('chieu') === 'net') data.reverse = true;
  if (p.has('luong')) data.amount = amount('luong');
  const dependents = Math.min(MAX_DEPENDENTS, Math.floor(Number(p.get('npt'))));
  if (dependents > 0) data.dependents = dependents;
  const region = ([1, 2, 3, 4] as const).find((r) => String(r) === p.get('vung'));
  if (region) data.region = region;
  const insurance = amount('bh');
  if (insurance !== null) data.insurance = insurance;
  const exempt = amount('ot');
  if (exempt !== null) data.exempt = exempt;
  if (p.get('khongbh') === '1') data.noInsurance = true;
  return data;
}

/** The query string without the calculator's keys, with its "?" when anything is left. */
export function stripSalaryParams(search: string): string {
  const p = new URLSearchParams(search);
  for (const key of KEYS) p.delete(key);
  const rest = p.toString();
  return rest && `?${rest}`;
}
