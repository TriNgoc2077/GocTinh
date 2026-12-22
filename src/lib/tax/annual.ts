/**
 * Annual PIT settlement (quyết toán) for tax period 2026. See docs/tax-rules-2026.md §7.
 * All money values are VND per year.
 */
import { grossToNet, progressiveTax, type BracketTax } from './calc';
import {
  ANNUAL_PERSONAL_DEDUCTION,
  ANNUAL_TAX_BRACKETS_2026,
  DEPENDENT_DEDUCTION,
  EDUCATION_CAP,
  MEDICAL_CAP,
  PENSION_MONTHLY_CAP,
  SETTLEMENT_WAIVER,
  SIDE_INCOME_MONTHLY_LIMIT,
  SIDE_WITHHOLDING_BP,
  type Region,
} from './rules';

export interface AnnualInput {
  /** Taxable income of the whole year from employers with a contract of 3 months or more. */
  taxableGross: number;
  /** Compulsory insurance paid by the employee, plus voluntary social and health insurance. */
  insurance: number;
  /** PIT already withheld on taxableGross. */
  withheld: number;
  /** One entry per dependent: number of months claimed (1-12). */
  dependentMonths: number[];
  /**
   * Voluntary pension and life insurance paid by the user only. The monthly cap also covers
   * what the employer paid, which is not asked for, so the deduction may be too high then.
   */
  pension?: number;
  /** Months the pension cap applies to (1-12, default 12). */
  pensionMonths?: number;
  medical?: number;
  education?: number;
  charity?: number;
  /** Other salary income that had 10% withheld. */
  sideIncome?: number;
  sideWithheld?: number;
  singleEmployer: boolean;
  stillEmployed: boolean;
}

export type SettlementStatus = 'refund' | 'offset' | 'even' | 'waived' | 'owe';

export interface SettlementResult {
  income: number;
  insurance: number;
  pension: number;
  personalDeduction: number;
  dependentDeduction: number;
  /** medical, education and charity are the amounts after caps. */
  medical: number;
  education: number;
  charity: number;
  taxableIncome: number;
  brackets: BracketTax[];
  tax: number;
  withheld: number;
  /** withheld - tax; positive = overpaid. */
  difference: number;
  status: SettlementStatus;
}

export type SelfFileReason = 'multipleEmployers' | 'leftJob' | 'otherDeductions' | 'sideIncomeMustMerge';

export interface AnnualResult {
  /** Without side income when it may be left out, otherwise the merged result. */
  main: SettlementResult;
  /** Present only when side income > 0. */
  merged?: SettlementResult;
  sideCanBeExcluded: boolean;
  /** undefined when there is no choice to make, or when there are selfFileReasons. */
  better?: 'main' | 'merged' | 'same';
  /** What the taxpayer gains by merging, negative when it costs more. Set whenever `better` is. */
  mergeGain?: number;
  /** Empty = may authorize the employer to settle (if not merging). */
  selfFileReasons: SelfFileReason[];
}

/** Side tax may fall this far short of 10% because of payroll rounding. */
const WITHHOLDING_TOLERANCE = 1_000;

const isMonthCount = (n: number) => Number.isInteger(n) && n >= 1 && n <= 12;

function assertValid(input: AnnualInput) {
  const amounts = {
    taxableGross: input.taxableGross,
    insurance: input.insurance,
    withheld: input.withheld,
    pension: input.pension ?? 0,
    medical: input.medical ?? 0,
    education: input.education ?? 0,
    charity: input.charity ?? 0,
    sideIncome: input.sideIncome ?? 0,
    sideWithheld: input.sideWithheld ?? 0,
  };
  for (const [name, value] of Object.entries(amounts)) {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`${name} must be >= 0`);
  }
  if (!input.dependentMonths.every(isMonthCount)) throw new RangeError('dependentMonths must be integers 1-12');
  if (!isMonthCount(input.pensionMonths ?? 12)) throw new RangeError('pensionMonths must be an integer 1-12');
  // Voluntary insurance may be paid by someone whose only income is side income.
  if (amounts.insurance > amounts.taxableGross + amounts.sideIncome)
    throw new RangeError('insurance must not exceed taxableGross + sideIncome');
  if (amounts.withheld > amounts.taxableGross) throw new RangeError('withheld must not exceed taxableGross');
  if (amounts.sideWithheld > amounts.sideIncome) throw new RangeError('sideWithheld must not exceed sideIncome');
}

function statusOf(difference: number): SettlementStatus {
  if (difference === 0) return 'even';
  if (difference > 0) return difference > SETTLEMENT_WAIVER ? 'refund' : 'offset';
  return -difference > SETTLEMENT_WAIVER ? 'owe' : 'waived';
}

/** What the taxpayer gets back (positive) or pays (negative). A waived shortfall costs nothing. */
const balanceOf = (r: SettlementResult) => (r.status === 'waived' ? 0 : r.difference);

function settle(input: AnnualInput, income: number, withheld: number): SettlementResult {
  const { insurance } = input;
  const pension = Math.min(input.pension ?? 0, PENSION_MONTHLY_CAP * (input.pensionMonths ?? 12));
  const personalDeduction = ANNUAL_PERSONAL_DEDUCTION;
  const dependentDeduction = input.dependentMonths.reduce((sum, months) => sum + months * DEPENDENT_DEDUCTION, 0);
  const medical = Math.min(input.medical ?? 0, MEDICAL_CAP);
  const education = Math.min(input.education ?? 0, EDUCATION_CAP);
  const charity = input.charity ?? 0;
  const taxableIncome = Math.max(
    0,
    income - insurance - pension - personalDeduction - dependentDeduction - medical - education - charity,
  );
  const { total: tax, brackets } = progressiveTax(taxableIncome, ANNUAL_TAX_BRACKETS_2026);
  const difference = withheld - tax;

  return {
    income,
    insurance,
    pension,
    personalDeduction,
    dependentDeduction,
    medical,
    education,
    charity,
    taxableIncome,
    brackets,
    tax,
    withheld,
    difference,
    status: statusOf(difference),
  };
}

export function settleYear(input: AnnualInput): AnnualResult {
  assertValid(input);
  const { taxableGross, withheld, sideIncome = 0, sideWithheld = 0 } = input;
  const hasSide = sideIncome > 0;

  // NĐ 253/2026 Điều 51 khoản 1b: may be left out if 10% was withheld and the monthly average is within the limit.
  const sideCanBeExcluded =
    sideIncome <= 12 * SIDE_INCOME_MONTHLY_LIMIT &&
    sideWithheld + WITHHOLDING_TOLERANCE >= (sideIncome * SIDE_WITHHOLDING_BP) / 10_000;

  const merged = hasSide ? settle(input, taxableGross + sideIncome, withheld + sideWithheld) : undefined;
  const main = merged && !sideCanBeExcluded ? merged : settle(input, taxableGross, withheld);

  const selfFileReasons: SelfFileReason[] = [];
  if (!input.singleEmployer) selfFileReasons.push('multipleEmployers');
  if (!input.stillEmployed) selfFileReasons.push('leftJob');
  if (input.medical || input.education || input.charity) selfFileReasons.push('otherDeductions');
  if (!sideCanBeExcluded) selfFileReasons.push('sideIncomeMustMerge');

  let better: AnnualResult['better'];
  let mergeGain: number | undefined;
  if (merged && selfFileReasons.length === 0) {
    mergeGain = balanceOf(merged) - balanceOf(main);
    better = mergeGain > 0 ? 'merged' : mergeGain < 0 ? 'main' : 'same';
  }

  return { main, merged, sideCanBeExcluded, better, mergeGain, selfFileReasons };
}

/**
 * A hint for the form, not a tax rule. Employees pay at most 10.5% of the insured salary, which
 * months without full pay push up a little. With the employer's 21.5% the total is 32%.
 */
const INSURANCE_NOTICE_BP = 1_500;

/**
 * Whether the insurance probably includes the employer's part, which is not deductible.
 * Without main income there is nothing to compare with: such insurance is voluntary.
 */
export function insuranceLooksTooHigh({ taxableGross, insurance }: Pick<AnnualInput, 'taxableGross' | 'insurance'>): boolean {
  return taxableGross > 0 && insurance > (taxableGross * INSURANCE_NOTICE_BP) / 10_000;
}

export interface EstimateInput {
  /** Monthly gross salary, also the salary used for insurance. */
  gross: number;
  /** First and last month worked in 2026 (1-12). */
  fromMonth: number;
  toMonth: number;
  /** Paid in toMonth: taxable, no insurance. */
  bonus?: number;
  dependents: number;
  region: Region;
}

/** Yearly totals from a monthly salary, for people without a withholding certificate yet. */
export function estimateYear(input: EstimateInput): Pick<AnnualInput, 'taxableGross' | 'insurance' | 'withheld'> {
  const { gross, fromMonth, toMonth, bonus = 0, dependents, region } = input;
  if (!isMonthCount(fromMonth) || !isMonthCount(toMonth) || fromMonth > toMonth)
    throw new RangeError('fromMonth and toMonth must be integers 1-12 with fromMonth <= toMonth');
  if (!Number.isFinite(bonus) || bonus < 0) throw new RangeError('bonus must be >= 0');

  const total = { taxableGross: 0, insurance: 0, withheld: 0 };
  // Month by month: the insurance cap changes during the year.
  for (let month = fromMonth; month <= toMonth; month++) {
    const result = grossToNet({
      gross: month === toMonth ? gross + bonus : gross,
      insuranceSalary: gross,
      dependents,
      region,
      period: { year: 2026, month },
    });
    total.taxableGross += result.gross;
    total.insurance += result.employeeInsurance.total;
    total.withheld += result.incomeTax;
  }
  return total;
}
