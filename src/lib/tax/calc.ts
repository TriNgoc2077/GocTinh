import {
  DEPENDENT_DEDUCTION,
  EMPLOYEE_RATES_BP,
  INSURANCE_CAP_MULTIPLE,
  DEPENDENT_DEDUCTION_2025,
  PERSONAL_DEDUCTION,
  PERSONAL_DEDUCTION_2025,
  TAX_BRACKETS_2025,
  TAX_BRACKETS_2026,
  baseSalary,
  employerRates,
  regionalMinimumWage,
  type Period,
  type Region,
  type TaxBracket,
} from './rules';

export interface SalaryInput {
  /** Total monthly gross income, including tax-exempt parts such as overtime. */
  gross: number;
  /** Salary used for compulsory insurance. Defaults to gross minus tax-exempt income. */
  insuranceSalary?: number;
  /** Part of gross that is PIT-exempt (overtime, night shift, unused leave pay). */
  taxExemptIncome?: number;
  dependents: number;
  region: Region;
  period: Period;
  /** True if the person does not pay compulsory insurance (e.g. short contract). */
  noInsurance?: boolean;
}

export interface InsuranceBreakdown {
  socialInsurance: number;
  healthInsurance: number;
  unemploymentInsurance: number;
  total: number;
}

export interface BracketTax {
  rateBp: number;
  taxableInBracket: number;
  tax: number;
}

export interface SalaryResult {
  gross: number;
  insuranceSalary: number;
  employeeInsurance: InsuranceBreakdown;
  employerInsurance: InsuranceBreakdown;
  taxExemptIncome: number;
  personalDeduction: number;
  dependentDeduction: number;
  /** Thu nhập tính thuế. */
  taxableIncome: number;
  brackets: BracketTax[];
  incomeTax: number;
  net: number;
  /** Total cost to the employer: gross + employer insurance. */
  employerCost: number;
}

const applyBp = (amount: number, bp: number) => (amount * bp) / 10_000;

function insurance(
  insuranceSalary: number,
  region: Region,
  period: Period,
  rates: { socialInsurance: number; healthInsurance: number; unemploymentInsurance: number },
): InsuranceBreakdown {
  const capBase = INSURANCE_CAP_MULTIPLE * baseSalary(period);
  const capUnemployment = INSURANCE_CAP_MULTIPLE * regionalMinimumWage(region, period);
  const siBase = Math.min(insuranceSalary, capBase);
  const uiBase = Math.min(insuranceSalary, capUnemployment);

  const socialInsurance = Math.round(applyBp(siBase, rates.socialInsurance));
  const healthInsurance = Math.round(applyBp(siBase, rates.healthInsurance));
  const unemploymentInsurance = Math.round(applyBp(uiBase, rates.unemploymentInsurance));
  return {
    socialInsurance,
    healthInsurance,
    unemploymentInsurance,
    total: socialInsurance + healthInsurance + unemploymentInsurance,
  };
}

const ZERO_INSURANCE: InsuranceBreakdown = {
  socialInsurance: 0,
  healthInsurance: 0,
  unemploymentInsurance: 0,
  total: 0,
};

/** Progressive tax on monthly taxable income. */
export function progressiveTax(
  taxableIncome: number,
  brackets: readonly TaxBracket[] = TAX_BRACKETS_2026,
): { total: number; brackets: BracketTax[] } {
  const result: BracketTax[] = [];
  let lower = 0;
  let total = 0;
  for (const b of brackets) {
    if (taxableIncome <= lower) break;
    const upper = b.upTo ?? Infinity;
    const taxableInBracket = Math.min(taxableIncome, upper) - lower;
    const tax = applyBp(taxableInBracket, b.rateBp);
    result.push({ rateBp: b.rateBp, taxableInBracket, tax: Math.round(tax) });
    total += tax;
    lower = upper;
  }
  return { total: Math.round(total), brackets: result };
}

function assertValid(input: SalaryInput) {
  const { gross, dependents, taxExemptIncome = 0, insuranceSalary } = input;
  if (!Number.isFinite(gross) || gross < 0) throw new RangeError('gross must be >= 0');
  if (!Number.isInteger(dependents) || dependents < 0)
    throw new RangeError('dependents must be a non-negative integer');
  if (taxExemptIncome < 0 || taxExemptIncome > gross)
    throw new RangeError('taxExemptIncome must be between 0 and gross');
  if (insuranceSalary !== undefined && (!Number.isFinite(insuranceSalary) || insuranceSalary < 0))
    throw new RangeError('insuranceSalary must be >= 0');
}

export function grossToNet(input: SalaryInput): SalaryResult {
  assertValid(input);
  const { gross, dependents, region, period, noInsurance = false } = input;
  const taxExemptIncome = input.taxExemptIncome ?? 0;
  const insuranceSalary = noInsurance ? 0 : (input.insuranceSalary ?? gross - taxExemptIncome);

  const employeeInsurance = noInsurance
    ? ZERO_INSURANCE
    : insurance(insuranceSalary, region, period, EMPLOYEE_RATES_BP);
  const employerInsurance = noInsurance
    ? ZERO_INSURANCE
    : insurance(insuranceSalary, region, period, employerRates(period));

  const dependentDeduction = dependents * DEPENDENT_DEDUCTION;
  const taxableIncome = Math.max(
    0,
    gross - taxExemptIncome - employeeInsurance.total - PERSONAL_DEDUCTION - dependentDeduction,
  );
  const tax = progressiveTax(taxableIncome);

  return {
    gross,
    insuranceSalary,
    employeeInsurance,
    employerInsurance,
    taxExemptIncome,
    personalDeduction: PERSONAL_DEDUCTION,
    dependentDeduction,
    taxableIncome,
    brackets: tax.brackets,
    incomeTax: tax.total,
    net: gross - employeeInsurance.total - tax.total,
    employerCost: gross + employerInsurance.total,
  };
}

export type NetInput = Omit<SalaryInput, 'gross' | 'insuranceSalary'> & {
  net: number;
  /**
   * Fixed insurance salary. If omitted, the insurance salary follows gross
   * (gross minus tax-exempt income), which is the common case.
   */
  insuranceSalary?: number;
};

/**
 * Smallest whole-VND gross whose net is >= the requested net.
 * Net is strictly increasing in gross (marginal deductions < 100%), so binary search works.
 */
export function netToGross(input: NetInput): SalaryResult {
  const { net, ...rest } = input;
  if (!Number.isFinite(net) || net < 0) throw new RangeError('net must be >= 0');
  const exempt = rest.taxExemptIncome ?? 0;
  const calc = (gross: number) => grossToNet({ ...rest, gross: Math.max(gross, exempt) });

  let lo = Math.max(net, exempt);
  // Max combined marginal deduction is 35% tax + 10.5% insurance, so gross <= net / 0.5 is safe.
  let hi = Math.max(lo, Math.ceil(net * 2) + PERSONAL_DEDUCTION);
  if (calc(lo).net >= net) return calc(lo);
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (calc(mid).net >= net) hi = mid;
    else lo = mid;
  }
  return calc(hi);
}

export interface OldLawComparison {
  /** Taxable income under the previous law (11M / 4.4M deductions). */
  taxableIncome: number;
  incomeTax: number;
  net: number;
  /** Monthly tax saved under the new law (>= 0 in practice). */
  monthlySaving: number;
}

/**
 * Same salary under the previous PIT law (7 brackets, 11M / 4.4M deductions),
 * keeping insurance identical so the difference reflects the tax law only.
 * Overtime is treated as exempt in both cases, matching the new law's input.
 */
export function compareWithOldLaw(result: SalaryResult, dependents: number): OldLawComparison {
  const taxableIncome = Math.max(
    0,
    result.gross -
      result.taxExemptIncome -
      result.employeeInsurance.total -
      PERSONAL_DEDUCTION_2025 -
      dependents * DEPENDENT_DEDUCTION_2025,
  );
  const incomeTax = progressiveTax(taxableIncome, TAX_BRACKETS_2025).total;
  return {
    taxableIncome,
    incomeTax,
    net: result.gross - result.employeeInsurance.total - incomeTax,
    monthlySaving: incomeTax - result.incomeTax,
  };
}

export type ThresholdInput = Omit<SalaryInput, 'gross' | 'insuranceSalary' | 'taxExemptIncome'>;

/**
 * Highest monthly gross with no taxable income, assuming insurance is paid on the
 * full salary and there is no tax-exempt income. One đồng more makes income taxable.
 * With `oldLaw`, uses the previous deductions (11M / 4.4M) for comparison.
 */
export function taxFreeGrossLimit(input: ThresholdInput, oldLaw = false): number {
  const taxable = (gross: number) => {
    const r = grossToNet({ ...input, gross });
    return oldLaw ? compareWithOldLaw(r, input.dependents).taxableIncome : r.taxableIncome;
  };
  let lo = 0; // taxable(lo) === 0
  let hi = PERSONAL_DEDUCTION * 2 + input.dependents * DEPENDENT_DEDUCTION * 2; // taxable(hi) > 0
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (taxable(mid) > 0) hi = mid;
    else lo = mid;
  }
  return lo;
}

export interface QuickTaxRow {
  /** Lower bound of taxable income (exclusive) for this bracket. */
  from: number;
  upTo: number | null;
  rateBp: number;
  /** tax = taxableIncome × rate − subtract, for taxable income inside this bracket. */
  subtract: number;
}

/** Shortcut form of the progressive table ("cách tính rút gọn"). */
export function quickTaxTable(brackets: readonly TaxBracket[] = TAX_BRACKETS_2026): QuickTaxRow[] {
  let from = 0;
  return brackets.map((b) => {
    // Full progressive tax at `from` minus a flat rate on `from` gives the constant.
    const subtract = applyBp(from, b.rateBp) - progressiveTax(from, brackets).total;
    const row = { from, upTo: b.upTo, rateBp: b.rateBp, subtract: Math.round(subtract) };
    from = b.upTo ?? from;
    return row;
  });
}
