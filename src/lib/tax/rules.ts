/**
 * Legal parameters for Vietnamese PIT and compulsory insurance.
 * Source of truth: docs/tax-rules-2026.md. Update both together.
 * Money values are VND per month unless noted (annual values say "per year"). Rates are in basis points (1% = 100).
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

/* Annual settlement (quyết toán), tax period 2026. See docs/tax-rules-2026.md §7. */

/** Yearly column of the schedule, Luật 109/2025 Điều 9 khoản 2. `upTo` is VND per year. */
export const ANNUAL_TAX_BRACKETS_2026: readonly TaxBracket[] = [
  { upTo: 120_000_000, rateBp: 500 },
  { upTo: 360_000_000, rateBp: 1000 },
  { upTo: 720_000_000, rateBp: 2000 },
  { upTo: 1_200_000_000, rateBp: 3000 },
  { upTo: null, rateBp: 3500 },
];

/** VND per year. Luật 109 Điều 10 khoản 1a; full 12 months at settlement (NĐ 253/2026 Điều 48 khoản 1b). */
export const ANNUAL_PERSONAL_DEDUCTION = 186_000_000;

/** VND per year, taxpayer and dependents combined. NĐ 253/2026 Điều 49 khoản 2a. */
export const MEDICAL_CAP = 23_000_000;
/** VND per year, taxpayer and dependents combined. NĐ 253/2026 Điều 49 khoản 2b. */
export const EDUCATION_CAP = 24_000_000;

/**
 * VND per month. NĐ 253/2026 Điều 46 khoản 2a: one combined cap for supplementary pension, voluntary pension
 * and life insurance, counting both employer and employee contributions.
 */
export const PENSION_MONTHLY_CAP = 3_000_000;

/** VND per month, yearly average, inclusive ("không quá"). NĐ 253/2026 Điều 51 khoản 1b. */
export const SIDE_INCOME_MONTHLY_LIMIT = 15_000_000;
/** Flat withholding on side income. NĐ 253/2026 Điều 50 khoản 2. */
export const SIDE_WITHHOLDING_BP = 1000;

/**
 * VND per year, inclusive ("từ 50.000 đồng trở xuống"). NĐ 252/2026: an overpayment up to this is not refunded but
 * offset against the next period (Điều 29 khoản 4a); an amount still payable up to this is exempt (Điều 32 khoản 2a).
 */
export const SETTLEMENT_WAIVER = 50_000;

/** Previous law (Luật Thuế TNCN 2007, sửa đổi) — 7 brackets, used for the "old vs new" comparison. */
export const TAX_BRACKETS_2025: readonly TaxBracket[] = [
  { upTo: 5_000_000, rateBp: 500 },
  { upTo: 10_000_000, rateBp: 1000 },
  { upTo: 18_000_000, rateBp: 1500 },
  { upTo: 32_000_000, rateBp: 2000 },
  { upTo: 52_000_000, rateBp: 2500 },
  { upTo: 80_000_000, rateBp: 3000 },
  { upTo: null, rateBp: 3500 },
];
/** Nghị quyết 954/2020/UBTVQH14. */
export const PERSONAL_DEDUCTION_2025 = 11_000_000;
export const DEPENDENT_DEDUCTION_2025 = 4_400_000;

/** Employee contribution rates. */
export const EMPLOYEE_RATES_BP = {
  socialInsurance: 800, // BHXH
  healthInsurance: 150, // BHYT
  unemploymentInsurance: 100, // BHTN
} as const;

/** Total employee rate (10.5%), derived from the rates above. */
export const EMPLOYEE_TOTAL_BP =
  EMPLOYEE_RATES_BP.socialInsurance + EMPLOYEE_RATES_BP.healthInsurance + EMPLOYEE_RATES_BP.unemploymentInsurance;

/**
 * Employer contribution rates; BHXH includes TNLĐ-BNN (occupational accident and disease fund).
 * NĐ 424/2026/NĐ-CP lowers TNLĐ-BNN from 0.5% to 0.3% from 01/02/2027 to 31/12/2027. Total 21.5%, or 21.3% then.
 * Special cases (0% or an earlier 0.3% approval) are not modelled.
 */
export function employerRates(period: Period) {
  const ym = period.year * 100 + period.month;
  const reduced = ym >= 202702 && ym <= 202712;
  return {
    socialInsurance: reduced ? 1730 : 1750,
    healthInsurance: 300,
    unemploymentInsurance: 100,
  };
}

/** Total employer rate in that period. */
export function employerTotalBp(period: Period): number {
  const rates = employerRates(period);
  return rates.socialInsurance + rates.healthInsurance + rates.unemploymentInsurance;
}

/** Insurance base salary is capped at this multiple of the reference wage. */
export const INSURANCE_CAP_MULTIPLE = 20;

/** Lương tối thiểu vùng from 01/01/2026 (NĐ 293/2025/NĐ-CP). */
export const REGIONAL_MINIMUM_WAGE_2026: Record<Region, number> = {
  1: 5_310_000,
  2: 4_730_000,
  3: 4_140_000,
  4: 3_700_000,
};

/** Lương tối thiểu vùng from 01/01/2027 (NĐ 399/2026/NĐ-CP). */
export const REGIONAL_MINIMUM_WAGE_2027: Record<Region, number> = {
  1: 5_700_000,
  2: 5_080_000,
  3: 4_450_000,
  4: 4_040_000,
};

/** Lương cơ sở: 2.340.000 before 01/07/2026, 2.530.000 from 01/07/2026 (NĐ 161/2026/NĐ-CP). */
export function baseSalary(period: Period): number {
  const ym = period.year * 100 + period.month;
  return ym >= 202607 ? 2_530_000 : 2_340_000;
}

export function regionalMinimumWage(region: Region, period: Period): number {
  const ym = period.year * 100 + period.month;
  return (ym >= 202701 ? REGIONAL_MINIMUM_WAGE_2027 : REGIONAL_MINIMUM_WAGE_2026)[region];
}

/** Earliest period these rules are valid for. */
export const RULES_VALID_FROM: Period = { year: 2026, month: 1 };
