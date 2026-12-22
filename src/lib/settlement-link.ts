import type { AnnualInput } from './tax/annual';

/** Most dependents the form offers, also the limit for a link. */
export const MAX_DEPENDENTS = 20;

const AMOUNT_KEYS = {
  taxableGross: 'tn',
  insurance: 'bh',
  withheld: 'thue',
  pension: 'ht',
  medical: 'yt',
  education: 'gd',
  charity: 'tt',
  sideIncome: 'tnp',
  sideWithheld: 'thuep',
} as const satisfies Partial<Record<keyof AnnualInput, string>>;

const FLAG_KEYS = {
  singleEmployer: 'motnoi',
  stillEmployed: 'conlam',
} as const satisfies Partial<Record<keyof AnnualInput, string>>;

const DEPENDENT_MONTHS = 'npt';
const PENSION_MONTHS = 'htt';
const HAS_ESTIMATES = 'uoctinh';

const entries = <K extends string>(o: Record<K, string>) => Object.entries(o) as [K, string][];

/** The three main amounts are left out when their field is blank, which is not the same as 0. */
export type SettlementLinkData = Omit<AnnualInput, MainAmount> & Partial<Pick<AnnualInput, MainAmount>>;
type MainAmount = 'taxableGross' | 'insurance' | 'withheld';

/**
 * Data for the part after "#", without the "#".
 * @param hasEstimates Some main figures come from an estimate, see linkHasEstimates.
 */
export function encodeSettlement(i: SettlementLinkData, hasEstimates = false): string {
  const p = new URLSearchParams();
  for (const [name, key] of entries(AMOUNT_KEYS)) {
    const value = i[name];
    if (value !== undefined) p.set(key, String(value));
  }
  p.set(DEPENDENT_MONTHS, i.dependentMonths.join('_'));
  if (i.pensionMonths !== undefined) p.set(PENSION_MONTHS, String(i.pensionMonths));
  for (const [name, key] of entries(FLAG_KEYS)) p.set(key, i[name] ? '1' : '0');
  if (hasEstimates) p.set(HAS_ESTIMATES, '1');
  return p.toString();
}

/** Whole numbers only. Not parseAmount: that would read "-5" as 5. */
export function wholeNumber(text: string | null): number | undefined {
  if (text === null || !/^\d+$/.test(text)) return undefined;
  const n = Number(text);
  return Number.isSafeInteger(n) ? n : undefined;
}

function monthCount(text: string | null): number | undefined {
  const n = wholeNumber(text);
  return n !== undefined && n >= 1 && n <= 12 ? n : undefined;
}

const linkParams = (hash: string) => new URLSearchParams(hash.replace(/^#/, ''));

/** Whether the sender's figures came from an estimate. Any value other than "1" is ignored. */
export const linkHasEstimates = (hash: string): boolean => linkParams(hash).get(HAS_ESTIMATES) === '1';

/** Reads a link that may be damaged or edited by hand: invalid values are left out. */
export function decodeSettlement(hash: string): Partial<AnnualInput> {
  const p = linkParams(hash);
  const result: Partial<AnnualInput> = {};

  for (const [name, key] of entries(AMOUNT_KEYS)) {
    const value = wholeNumber(p.get(key));
    if (value !== undefined) result[name] = value;
  }

  const months = p.get(DEPENDENT_MONTHS);
  if (months !== null) {
    const valid = months
      .split('_')
      .map(monthCount)
      .filter((n) => n !== undefined)
      .slice(0, MAX_DEPENDENTS);
    if (valid.length > 0 || months === '') result.dependentMonths = valid;
  }
  const pensionMonths = monthCount(p.get(PENSION_MONTHS));
  if (pensionMonths !== undefined) result.pensionMonths = pensionMonths;

  for (const [name, key] of entries(FLAG_KEYS)) {
    const value = p.get(key);
    if (value === '1' || value === '0') result[name] = value === '1';
  }
  return result;
}
