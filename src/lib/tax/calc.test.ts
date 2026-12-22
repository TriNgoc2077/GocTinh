import { describe, expect, it } from 'vitest';
import { compareWithOldLaw, grossToNet, netToGross, progressiveTax, quickTaxTable, taxFreeGrossLimit } from './calc';
import { employerTotalBp } from './rules';

const H1_2026 = { year: 2026, month: 3 };
const H2_2026 = { year: 2026, month: 9 };
const DEC_2026 = { year: 2026, month: 12 };
const JAN_2027 = { year: 2027, month: 1 };

describe('progressiveTax (5 brackets, Law 109/2025/QH15)', () => {
  it.each([
    [0, 0],
    [10_000_000, 500_000],
    [30_000_000, 2_500_000], // 0.5 + 2.0
    [60_000_000, 8_500_000], // + 6.0
    [100_000_000, 20_500_000], // + 12.0
    [150_000_000, 38_000_000], // + 17.5
  ])('taxable %i -> tax %i', (taxable, tax) => {
    expect(progressiveTax(taxable).total).toBe(tax);
  });
});

describe('grossToNet — spec test cases (docs/tax-rules-2026.md §6)', () => {
  it('TC1: 15M, no dependents -> no tax', () => {
    const r = grossToNet({ gross: 15_000_000, dependents: 0, region: 1, period: H1_2026 });
    expect(r.employeeInsurance.total).toBe(1_575_000);
    expect(r.taxableIncome).toBe(0);
    expect(r.incomeTax).toBe(0);
    expect(r.net).toBe(13_425_000);
  });

  it('TC2: 30M, no dependents', () => {
    const r = grossToNet({ gross: 30_000_000, dependents: 0, region: 1, period: H1_2026 });
    expect(r.employeeInsurance.total).toBe(3_150_000);
    expect(r.taxableIncome).toBe(11_350_000);
    expect(r.incomeTax).toBe(635_000);
    expect(r.net).toBe(26_215_000);
  });

  it('TC3: 100M, 1 dependent, after 01/07/2026 -> insurance caps apply', () => {
    const r = grossToNet({ gross: 100_000_000, dependents: 1, region: 1, period: H2_2026 });
    expect(r.employeeInsurance.socialInsurance).toBe(4_048_000); // 50.6M * 8%
    expect(r.employeeInsurance.healthInsurance).toBe(759_000); // 50.6M * 1.5%
    expect(r.employeeInsurance.unemploymentInsurance).toBe(1_000_000); // under 106.2M cap
    expect(r.employeeInsurance.total).toBe(5_807_000);
    expect(r.taxableIncome).toBe(72_493_000);
    expect(r.incomeTax).toBe(12_247_900);
    expect(r.net).toBe(81_945_100);
  });
});

describe('grossToNet — 2027 regional minimum wage (NĐ 399/2026/NĐ-CP)', () => {
  it('TC4: 120M, no dependents, January 2027 -> new unemployment insurance cap', () => {
    const r = grossToNet({ gross: 120_000_000, dependents: 0, region: 1, period: JAN_2027 });
    expect(r.employeeInsurance.socialInsurance).toBe(4_048_000); // 50.6M * 8%
    expect(r.employeeInsurance.healthInsurance).toBe(759_000); // 50.6M * 1.5%
    expect(r.employeeInsurance.unemploymentInsurance).toBe(1_140_000); // 114M * 1%
    expect(r.employeeInsurance.total).toBe(5_947_000);
    expect(r.taxableIncome).toBe(98_553_000);
    expect(r.incomeTax).toBe(20_065_900);
    expect(r.net).toBe(93_987_100);
  });

  it('keeps the old cap in December 2026', () => {
    const r = grossToNet({ gross: 120_000_000, dependents: 0, region: 1, period: DEC_2026 });
    expect(r.employeeInsurance.unemploymentInsurance).toBe(1_062_000); // 106.2M * 1%
  });

  it.each([
    [1, 1_140_000],
    [2, 1_016_000],
    [3, 890_000],
    [4, 808_000],
  ] as const)('region %i: unemployment insurance at the 2027 cap is %i', (region, expected) => {
    const r = grossToNet({ gross: 200_000_000, dependents: 0, region, period: JAN_2027 });
    expect(r.employeeInsurance.unemploymentInsurance).toBe(expected);
  });
});

describe('grossToNet — rules', () => {
  it('uses the lower base-salary cap before 01/07/2026 (46.8M)', () => {
    const r = grossToNet({ gross: 100_000_000, dependents: 0, region: 1, period: H1_2026 });
    expect(r.employeeInsurance.socialInsurance).toBe(3_744_000); // 46.8M * 8%
  });

  it('caps unemployment insurance at 20x regional minimum wage', () => {
    const r = grossToNet({ gross: 200_000_000, dependents: 0, region: 4, period: H2_2026 });
    expect(r.employeeInsurance.unemploymentInsurance).toBe(740_000); // 74M * 1%
  });

  it('excludes overtime from taxable income and default insurance salary', () => {
    const base = grossToNet({ gross: 30_000_000, dependents: 0, region: 1, period: H1_2026 });
    const withOt = grossToNet({
      gross: 35_000_000,
      taxExemptIncome: 5_000_000,
      dependents: 0,
      region: 1,
      period: H1_2026,
    });
    expect(withOt.insuranceSalary).toBe(30_000_000);
    expect(withOt.taxableIncome).toBe(base.taxableIncome);
    expect(withOt.net).toBe(base.net + 5_000_000);
  });

  it('supports a separate insurance salary', () => {
    const r = grossToNet({
      gross: 30_000_000,
      insuranceSalary: 10_000_000,
      dependents: 0,
      region: 1,
      period: H1_2026,
    });
    expect(r.employeeInsurance.total).toBe(1_050_000);
  });

  it('supports no compulsory insurance', () => {
    const r = grossToNet({ gross: 20_000_000, dependents: 0, region: 1, period: H1_2026, noInsurance: true });
    expect(r.employeeInsurance.total).toBe(0);
    expect(r.taxableIncome).toBe(4_500_000);
  });

  it('computes employer cost at 21.5%', () => {
    const r = grossToNet({ gross: 20_000_000, dependents: 0, region: 1, period: H1_2026 });
    expect(r.employerInsurance.total).toBe(4_300_000);
    expect(r.employerCost).toBe(24_300_000);
  });

  // NĐ 424/2026/NĐ-CP: TNLĐ-BNN is 0.3% from 01/02/2027 to 31/12/2027.
  it.each([
    [2027, 1, 2150, 4_300_000],
    [2027, 2, 2130, 4_260_000],
    [2027, 12, 2130, 4_260_000],
    [2028, 1, 2150, 4_300_000],
  ])('employer insurance in %i-%i is %i bp = %i', (year, month, bp, total) => {
    const period = { year, month };
    const r = grossToNet({ gross: 20_000_000, dependents: 0, region: 1, period });
    expect(employerTotalBp(period)).toBe(bp);
    expect(r.employerInsurance.total).toBe(total);
    expect(r.employerCost).toBe(20_000_000 + total);
    expect(r.employeeInsurance.total).toBe(2_100_000);
  });

  it('rejects invalid input', () => {
    const p = { region: 1 as const, period: H1_2026 };
    expect(() => grossToNet({ gross: -1, dependents: 0, ...p })).toThrow(RangeError);
    expect(() => grossToNet({ gross: 1, dependents: 1.5, ...p })).toThrow(RangeError);
    expect(() => grossToNet({ gross: 1, taxExemptIncome: 2, dependents: 0, ...p })).toThrow(RangeError);
  });
});

describe('netToGross', () => {
  it.each([13_425_000, 26_215_000, 81_945_100])('round-trips net %i', (net) => {
    const period = net > 50_000_000 ? H2_2026 : H1_2026;
    const dependents = net > 50_000_000 ? 1 : 0;
    const r = netToGross({ net, dependents, region: 1, period });
    expect(r.net).toBeGreaterThanOrEqual(net);
    // Smallest such gross: 1 VND less must fall short.
    expect(grossToNet({ gross: r.gross - 1, dependents, region: 1, period }).net).toBeLessThan(net);
  });

  it('recovers spec gross values', () => {
    expect(netToGross({ net: 26_215_000, dependents: 0, region: 1, period: H1_2026 }).gross).toBe(30_000_000);
    expect(netToGross({ net: 81_945_100, dependents: 1, region: 1, period: H2_2026 }).gross).toBe(100_000_000);
  });

  it('handles zero', () => {
    expect(netToGross({ net: 0, dependents: 0, region: 1, period: H1_2026 }).gross).toBe(0);
  });
});

describe('compareWithOldLaw (cross-checked with Aniday, 14/12/2026)', () => {
  it('30M, no dependents', () => {
    const r = grossToNet({ gross: 30_000_000, dependents: 0, region: 1, period: H1_2026 });
    const old = compareWithOldLaw(r, 0);
    expect(old.taxableIncome).toBe(15_850_000);
    expect(old.incomeTax).toBe(1_627_500);
    expect(old.monthlySaving).toBe(992_500);
  });

  it('100M, 1 dependent', () => {
    const r = grossToNet({ gross: 100_000_000, dependents: 1, region: 1, period: H2_2026 });
    const old = compareWithOldLaw(r, 1);
    expect(old.taxableIncome).toBe(78_793_000);
    expect(old.incomeTax).toBe(17_787_900);
  });
});

describe('taxFreeGrossLimit', () => {
  it.each([0, 1, 2, 3])('%i dependents: taxable income starts one đồng above the limit', (dependents) => {
    const base = { dependents, region: 1 as const, period: H2_2026 };
    const limit = taxFreeGrossLimit(base);
    expect(grossToNet({ ...base, gross: limit }).taxableIncome).toBe(0);
    expect(grossToNet({ ...base, gross: limit + 1 }).taxableIncome).toBeGreaterThan(0);
  });

  it('no dependents: about 17.3 million (15.5M / 0.895)', () => {
    expect(taxFreeGrossLimit({ dependents: 0, region: 1, period: H2_2026 })).toBe(17_318_436);
  });

  it('old law, no dependents: about 12.3 million (11M / 0.895)', () => {
    const base = { dependents: 0, region: 1 as const, period: H2_2026 };
    const limit = taxFreeGrossLimit(base, true);
    expect(limit).toBeGreaterThan(12_290_000);
    expect(limit).toBeLessThan(12_291_000);
    expect(compareWithOldLaw(grossToNet({ ...base, gross: limit + 1 }), 0).taxableIncome).toBeGreaterThan(0);
  });

  it('no insurance: exactly the personal deduction', () => {
    expect(taxFreeGrossLimit({ dependents: 0, region: 1, period: H2_2026, noInsurance: true })).toBe(15_500_000);
  });
});

describe('quickTaxTable', () => {
  it('constants for the 5-bracket table', () => {
    expect(quickTaxTable().map((r) => r.subtract)).toEqual([0, 500_000, 3_500_000, 9_500_000, 14_500_000]);
  });

  it.each([7_000_000, 25_000_000, 45_000_000, 80_000_000, 140_000_000])('matches progressiveTax at %i', (t) => {
    const row = quickTaxTable().findLast((r) => t > r.from)!;
    expect((t * row.rateBp) / 10_000 - row.subtract).toBe(progressiveTax(t).total);
  });
});
