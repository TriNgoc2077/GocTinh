/**
 * Legal parameters for Vietnamese PIT and compulsory insurance.
 * Source of truth: docs/tax-rules-2026.md. Update both together.
 * All money values are VND per month. Rates are in basis points (1% = 100).
 */

export type Region = 1 | 2 | 3 | 4;

/** A calendar month, e.g. { year: 2026, month: 7 }. */
export interface Period {
  year: number;
  month: number; // 1-12
}

export interface TaxBracket {
  /** Upper bound of taxable income for this bracket (inclusive). null = no upper bound. */
  upTo: number | null;
  rateBp: number;
}

/** Luật Thuế TNCN 109/2025/QH15 — applies to salary income from tax period 2026. */
export const TAX_BRACKETS_2026: readonly TaxBracket[] = [
  { upTo: 10_000_000, rateBp: 500 },
  { upTo: 30_000_000, rateBp: 1000 },
  { upTo: 60_000_000, rateBp: 2000 },
  { upTo: 100_000_000, rateBp: 3000 },
  { upTo: null, rateBp: 3500 },
];

export const PERSONAL_DEDUCTION = 15_500_000;
export const DEPENDENT_DEDUCTION = 6_200_000;

/** Employee contribution rates. */
export const EMPLOYEE_RATES_BP = {
  socialInsurance: 800, // BHXH
  healthInsurance: 150, // BHYT
  unemploymentInsurance: 100, // BHTN
} as const;

/** Employer contribution rates (BHXH incl. 0.5% TNLĐ-BNN). Total 21.5%. */
export const EMPLOYER_RATES_BP = {
  socialInsurance: 1750,
  healthInsurance: 300,
  unemploymentInsurance: 100,
} as const;

/** Insurance base salary is capped at this multiple of the reference wage. */
export const INSURANCE_CAP_MULTIPLE = 20;

/** Lương tối thiểu vùng from 01/01/2026 (NĐ 293/2025/NĐ-CP). */
export const REGIONAL_MINIMUM_WAGE_2026: Record<Region, number> = {
  1: 5_310_000,
  2: 4_730_000,
  3: 4_140_000,
  4: 3_700_000,
};

/** Lương cơ sở: 2.340.000 before 01/07/2026, 2.530.000 from 01/07/2026 (NĐ 161/2026/NĐ-CP). */
export function baseSalary(period: Period): number {
  const ym = period.year * 100 + period.month;
  return ym >= 202607 ? 2_530_000 : 2_340_000;
}

export function regionalMinimumWage(region: Region, _period: Period): number {
  return REGIONAL_MINIMUM_WAGE_2026[region];
}

/** Earliest period these rules are valid for. */
export const RULES_VALID_FROM: Period = { year: 2026, month: 1 };
