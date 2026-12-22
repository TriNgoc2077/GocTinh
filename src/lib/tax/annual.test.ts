import { describe, expect, it } from 'vitest';
import { estimateYear, insuranceLooksTooHigh, settleYear, type AnnualInput } from './annual';
import {
  ANNUAL_PERSONAL_DEDUCTION,
  ANNUAL_TAX_BRACKETS_2026,
  EDUCATION_CAP,
  MEDICAL_CAP,
  PENSION_MONTHLY_CAP,
  PERSONAL_DEDUCTION,
  SETTLEMENT_WAIVER,
  SIDE_INCOME_MONTHLY_LIMIT,
  SIDE_WITHHOLDING_BP,
  TAX_BRACKETS_2026,
} from './rules';

describe('annual rules (tax period 2026)', () => {
  it('uses the yearly column of the schedule (Law 109/2025 Art. 9)', () => {
    expect(ANNUAL_TAX_BRACKETS_2026.map((b) => b.upTo)).toEqual([
      120_000_000, 360_000_000, 720_000_000, 1_200_000_000, null,
    ]);
  });

  it('keeps the monthly rates', () => {
    expect(ANNUAL_TAX_BRACKETS_2026.map((b) => b.rateBp)).toEqual(TAX_BRACKETS_2026.map((b) => b.rateBp));
  });

  it('every yearly bound is 12 times the monthly bound', () => {
    expect(ANNUAL_TAX_BRACKETS_2026.map((b) => b.upTo)).toEqual(
      TAX_BRACKETS_2026.map((b) => (b.upTo === null ? null : 12 * b.upTo)),
    );
  });

  it('personal deduction is 12 months', () => {
    expect(ANNUAL_PERSONAL_DEDUCTION).toBe(12 * PERSONAL_DEDUCTION);
  });

  it('caps and settlement thresholds', () => {
    expect(ANNUAL_PERSONAL_DEDUCTION).toBe(186_000_000);
    expect(MEDICAL_CAP).toBe(23_000_000);
    expect(EDUCATION_CAP).toBe(24_000_000);
    expect(PENSION_MONTHLY_CAP).toBe(3_000_000);
    expect(SIDE_INCOME_MONTHLY_LIMIT).toBe(15_000_000);
    expect(SIDE_WITHHOLDING_BP).toBe(1000);
    expect(SETTLEMENT_WAIVER).toBe(50_000);
  });
});

const M = 1_000_000;

/** Defaults: one employer, still employed, everything else zero. */
const settle = (over: Partial<AnnualInput> = {}) =>
  settleYear({
    taxableGross: 0,
    insurance: 0,
    withheld: 0,
    dependentMonths: [],
    singleEmployer: true,
    stillEmployed: true,
    ...over,
  });

/** 360M income, 37.8M insurance, no dependents: tax is exactly 7,620,000. */
const PLAIN = { taxableGross: 360 * M, insurance: 37_800_000 };

describe('settleYear: main result', () => {
  it('refunds an overpayment with one dependent', () => {
    const r = settle({ taxableGross: 420 * M, insurance: 40 * M, withheld: 12 * M, dependentMonths: [12] });
    expect(r.main.personalDeduction).toBe(186 * M);
    expect(r.main.dependentDeduction).toBe(74_400_000);
    expect(r.main.taxableIncome).toBe(119_600_000);
    expect(r.main.tax).toBe(5_980_000);
    expect(r.main.difference).toBe(6_020_000);
    expect(r.main.status).toBe('refund');
  });

  it('adds up the months of every dependent', () => {
    const r = settle({ taxableGross: 420 * M, insurance: 40 * M, dependentMonths: [12, 5] });
    // 17 months x 6.2M.
    expect(r.main.dependentDeduction).toBe(105_400_000);
    expect(r.main.taxableIncome).toBe(88_600_000);
  });

  it('is even when exactly the right tax was withheld', () => {
    const r = settle({ ...PLAIN, withheld: 7_620_000 });
    expect(r.main.tax).toBe(7_620_000);
    expect(r.main.brackets.map((b) => b.tax)).toEqual([6_000_000, 1_620_000]);
    expect(r.main.status).toBe('even');
  });

  it('gives the full 12 months of personal deduction after 6 months of work', () => {
    const r = settle({ taxableGross: 180 * M, insurance: 18_900_000, withheld: 3_810_000 });
    expect(r.main.taxableIncome).toBe(0);
    expect(r.main.difference).toBe(3_810_000);
    expect(r.main.status).toBe('refund');
  });

  it.each([
    [7_670_000, 'offset'],
    [7_670_001, 'refund'],
    [7_570_000, 'waived'],
    [7_569_999, 'owe'],
  ])('withheld %i is %s', (withheld, status) => {
    expect(settle({ ...PLAIN, withheld }).main.status).toBe(status);
  });

  it('returns even for an empty year', () => {
    const r = settle();
    expect(r.main.tax).toBe(0);
    expect(r.main.status).toBe('even');
    expect(r.selfFileReasons).toEqual([]);
    expect(r.merged).toBeUndefined();
    expect(r.better).toBeUndefined();
  });

  it('caps medical and education', () => {
    const r = settle({ ...PLAIN, medical: 30 * M, education: 30 * M, charity: 30 * M });
    expect(r.main.medical).toBe(23 * M);
    expect(r.main.education).toBe(24 * M);
    expect(r.main.charity).toBe(30 * M);
    // 360 - 37.8 - 186 - 23 - 24 - 30 = 59.2M, all in the 5% bracket.
    expect(r.main.taxableIncome).toBe(59_200_000);
    expect(r.main.tax).toBe(2_960_000);
  });

  it('caps pension by the number of months, 12 by default', () => {
    const year = settle({ ...PLAIN, pension: 50 * M }).main;
    expect(year.pension).toBe(36 * M);
    // 136.2 - 36 = 100.2M at 5%.
    expect(year.taxableIncome).toBe(100_200_000);
    expect(year.tax).toBe(5_010_000);
    const fiveMonths = settle({ ...PLAIN, pension: 50 * M, pensionMonths: 5 }).main;
    expect(fiveMonths.pension).toBe(15 * M);
    // 136.2 - 15 = 121.2M: 120M at 5% and 1.2M at 10%.
    expect(fiveMonths.taxableIncome).toBe(121_200_000);
    expect(fiveMonths.tax).toBe(6_120_000);
  });
});

describe('settleYear: side income', () => {
  it.each([
    [180 * M, 18 * M, true],
    [180_000_001, 18_000_001, false],
    [100 * M, 5 * M, false],
    [100_000_005, 10 * M, true],
    [100 * M, 9_999_000, true],
    [100 * M, 9_998_999, false],
  ])('side income %i with %i withheld can be excluded: %s', (sideIncome, sideWithheld, expected) => {
    const r = settle({ sideIncome, sideWithheld });
    expect(r.sideCanBeExcluded).toBe(expected);
  });

  it('prefers merging when it refunds side tax', () => {
    const r = settle({ taxableGross: 200 * M, insurance: 21 * M, sideIncome: 60 * M, sideWithheld: 6 * M });
    expect(r.main.status).toBe('even');
    expect(r.merged?.taxableIncome).toBe(53 * M);
    expect(r.merged?.tax).toBe(2_650_000);
    expect(r.merged?.difference).toBe(3_350_000);
    expect(r.better).toBe('merged');
  });

  it('prefers leaving side income out when merging raises the bracket', () => {
    const r = settle({
      taxableGross: 960 * M,
      insurance: 60 * M,
      withheld: 106_800_000,
      sideIncome: 60 * M,
      sideWithheld: 6 * M,
    });
    expect(r.main.tax).toBe(100_800_000);
    expect(r.main.difference).toBe(6_000_000);
    expect(r.merged?.tax).toBe(118_200_000);
    expect(r.merged?.difference).toBe(-5_400_000);
    expect(r.better).toBe('main');
  });

  it('reports same when both give the same difference', () => {
    expect(settle({ sideIncome: 1, sideWithheld: 0 }).better).toBe('same');
  });

  it('forces the merge when side income does not qualify', () => {
    const r = settle({ ...PLAIN, withheld: 7_620_000, sideIncome: 100 * M, sideWithheld: 5 * M });
    expect(r.selfFileReasons).toEqual(['sideIncomeMustMerge']);
    expect(r.main).toEqual(r.merged);
    expect(r.main.income).toBe(460 * M);
    expect(r.main.withheld).toBe(12_620_000);
    expect(r.better).toBeUndefined();
  });
});

describe('settleYear: insurance and side income', () => {
  it('deducts insurance paid by someone with side income only', () => {
    const r = settle({ insurance: 10 * M, sideIncome: 300 * M, sideWithheld: 30 * M });
    expect(r.main).toEqual(r.merged);
    expect(r.main.taxableIncome).toBe(104 * M);
    expect(r.main.tax).toBe(5_200_000);
    expect(r.main.difference).toBe(24_800_000);
    expect(r.main.status).toBe('refund');
  });

  it('allows insurance above the main income alone', () => {
    // Apart: nothing left to tax. Merged: 10M + 180M - 12M is still below the personal deduction.
    const r = settle({ taxableGross: 10 * M, insurance: 12 * M, withheld: M, sideIncome: 180 * M, sideWithheld: 18 * M });
    expect([r.main.taxableIncome, r.main.difference]).toEqual([0, M]);
    expect([r.merged?.taxableIncome, r.merged?.difference]).toEqual([0, 19 * M]);
    expect([r.mergeGain, r.better]).toEqual([18 * M, 'merged']);
  });

  it('rejects insurance above both incomes together', () => {
    const side = { sideIncome: 20 * M, sideWithheld: 2 * M };
    expect(() => settle({ ...side, insurance: 20 * M })).not.toThrow();
    expect(() => settle({ ...side, insurance: 20 * M + 1 })).toThrow(RangeError);
    expect(() => settle({ ...side, taxableGross: 10 * M, insurance: 30 * M })).not.toThrow();
    expect(() => settle({ ...side, taxableGross: 10 * M, insurance: 30 * M + 1 })).toThrow(RangeError);
  });
});

describe('settleYear: gain from merging', () => {
  const gain = (over: Partial<AnnualInput>) => {
    const { mergeGain, better } = settle(over);
    return { mergeGain, better };
  };

  it('is the extra refund', () => {
    expect(gain({ taxableGross: 200 * M, insurance: 21 * M, sideIncome: 60 * M, sideWithheld: 6 * M })).toEqual({
      mergeGain: 3_350_000,
      better: 'merged',
    });
  });

  it('is negative when merging costs more', () => {
    // From a refund of 6,000,000 to a debt of 5,400,000.
    expect(
      gain({ taxableGross: 960 * M, insurance: 60 * M, withheld: 106_800_000, sideIncome: 60 * M, sideWithheld: 6 * M }),
    ).toEqual({ mergeGain: -11_400_000, better: 'main' });
  });

  it('counts a waived shortfall as nothing to pay', () => {
    // 7,620,000 due. Alone: 30,000 short. Merged: 1M more income at 10%, 99,000 withheld, 31,000 short.
    const both = settle({ ...PLAIN, withheld: 7_590_000, sideIncome: M, sideWithheld: 99_000 });
    expect([both.main.status, both.merged?.status]).toEqual(['waived', 'waived']);
    expect([both.mergeGain, both.better]).toEqual([0, 'same']);
    // Exactly paid alone, 1,000 short when merged: still nothing to pay either way.
    expect(gain({ ...PLAIN, withheld: 7_620_000, sideIncome: M, sideWithheld: 99_000 })).toEqual({
      mergeGain: 0,
      better: 'same',
    });
  });

  it('counts only the part of a shortfall that is not waived away', () => {
    // 50,000 short is waived; 51,000 short is owed in full.
    expect(gain({ ...PLAIN, withheld: 7_570_000, sideIncome: M, sideWithheld: 99_000 })).toEqual({
      mergeGain: -51_000,
      better: 'main',
    });
  });

  it('is absent when there is nothing to choose', () => {
    const side = { ...PLAIN, sideIncome: 60 * M, sideWithheld: 6 * M };
    expect(settle(PLAIN).mergeGain).toBeUndefined();
    expect(settle({ ...side, medical: 1 }).mergeGain).toBeUndefined();
    expect(settle({ ...side, sideWithheld: 0 }).mergeGain).toBeUndefined();
  });
});

describe('insuranceLooksTooHigh', () => {
  const check = (taxableGross: number, insurance: number) => insuranceLooksTooHigh({ taxableGross, insurance });

  it.each([1, 2, 3, 4] as const)('accepts a correct year in region %i, at any salary', (region) => {
    for (const gross of [5 * M, 30 * M, 47 * M, 100 * M, 300 * M]) {
      const year = estimateYear({ gross, fromMonth: 1, toMonth: 12, dependents: 0, region });
      expect(insuranceLooksTooHigh(year)).toBe(false);
    }
  });

  it('accepts a full contribution in a month that was partly unpaid', () => {
    // 2 months at 30M, one of them half paid: 6.3M of 45M = 14%.
    expect(check(45 * M, 6_300_000)).toBe(false);
  });

  it('flags a total that includes the employer part (32%), or the employer part alone (21.5%)', () => {
    expect(check(360 * M, 115_200_000)).toBe(true);
    expect(check(360 * M, 77_400_000)).toBe(true);
  });

  it('starts above 15%', () => {
    expect(check(100 * M, 15 * M)).toBe(false);
    expect(check(100 * M, 15 * M + 1)).toBe(true);
  });

  it('has nothing to say without income or insurance', () => {
    expect(check(0, 0)).toBe(false);
    expect(check(100 * M, 0)).toBe(false);
  });

  it('has nothing to compare with when there is no main income', () => {
    expect(check(0, 10 * M)).toBe(false);
  });
});

describe('settleYear: self-filing reasons', () => {
  const side = { ...PLAIN, sideIncome: 60 * M, sideWithheld: 6 * M };

  it.each(['medical', 'education', 'charity'] as const)('%s forces self-filing', (key) => {
    const r = settle({ ...side, [key]: 1 });
    expect(r.selfFileReasons).toEqual(['otherDeductions']);
    expect(r.better).toBeUndefined();
  });

  it('pension does not', () => {
    const r = settle({ ...side, pension: 1 });
    expect(r.selfFileReasons).toEqual([]);
    expect(r.better).toBeDefined();
  });

  it('flags several employers and a left job, keeping excludable side income out', () => {
    const r = settle({ ...side, singleEmployer: false, stillEmployed: false });
    expect(r.selfFileReasons).toEqual(['multipleEmployers', 'leftJob']);
    expect(r.main.income).toBe(360 * M);
    expect(r.merged?.income).toBe(420 * M);
    expect(r.better).toBeUndefined();
  });
});

describe('settleYear: invalid input', () => {
  const money = [
    'taxableGross',
    'insurance',
    'withheld',
    'pension',
    'medical',
    'education',
    'charity',
    'sideIncome',
    'sideWithheld',
  ] as const;

  it.each(money)('rejects a negative or NaN %s', (key) => {
    const base = { taxableGross: 100 * M, sideIncome: 100 * M };
    expect(() => settle({ ...base, [key]: -1 })).toThrow(RangeError);
    expect(() => settle({ ...base, [key]: NaN })).toThrow(RangeError);
  });

  it.each([0, 13, 1.5, NaN])('rejects %s dependent months or pension months', (months) => {
    expect(() => settle({ dependentMonths: [12, months] })).toThrow(RangeError);
    expect(() => settle({ pensionMonths: months })).toThrow(RangeError);
  });

  it('rejects amounts larger than the income they come from', () => {
    expect(() => settle({ taxableGross: M, insurance: M + 1 })).toThrow(RangeError);
    expect(() => settle({ taxableGross: M, withheld: M + 1 })).toThrow(RangeError);
    // Each part is checked on its own, not on the merged totals.
    expect(() => settle({ taxableGross: 100 * M, sideIncome: M, sideWithheld: M + 1 })).toThrow(RangeError);
    expect(() => settle({ taxableGross: M, withheld: M + 1, sideIncome: 100 * M })).toThrow(RangeError);
    expect(() => settle({ sideWithheld: 1 })).toThrow(RangeError);
  });
});

describe('estimateYear', () => {
  const estimate = (over: Partial<Parameters<typeof estimateYear>[0]> = {}) =>
    estimateYear({ gross: 30 * M, fromMonth: 1, toMonth: 12, dependents: 0, region: 1, ...over });

  /** 100M, one dependent: the social and health insurance cap rises in July. */
  const high = { gross: 100 * M, dependents: 1 };

  it('sums a full year of a constant salary', () => {
    expect(estimate()).toEqual({ taxableGross: 360 * M, insurance: 37_800_000, withheld: 7_620_000 });
  });

  it('applies the insurance cap of each month', () => {
    expect(estimate({ ...high, fromMonth: 6, toMonth: 6 }).insurance).toBe(5_446_000);
    expect(estimate({ ...high, fromMonth: 7, toMonth: 7 }).insurance).toBe(5_807_000);
    expect(estimate({ ...high, fromMonth: 6, toMonth: 7 })).toEqual({
      taxableGross: 200 * M,
      insurance: 11_253_000,
      withheld: 24_604_100,
    });
  });

  it('taxes the bonus without charging insurance on it', () => {
    // 11 months at 635,000 and December at 4,770,000 (41.35M taxable).
    expect(estimate({ bonus: 30 * M })).toEqual({
      taxableGross: 390 * M,
      insurance: 37_800_000,
      withheld: 11_755_000,
    });
  });

  it('pays the bonus in toMonth', () => {
    // June 12,356,200 + July with bonus 21,372,550. A June bonus would give 33,746,800.
    expect(estimate({ ...high, fromMonth: 6, toMonth: 7, bonus: 30 * M })).toEqual({
      taxableGross: 230 * M,
      insurance: 11_253_000,
      withheld: 33_728_750,
    });
  });

  it('settles as even for a full year of a constant salary', () => {
    const r = settle({ ...estimate(), dependentMonths: [] });
    expect(r.main.difference).toBe(0);
    expect(r.main.status).toBe('even');
  });

  it('rejects a reversed month range', () => {
    expect(() => estimate({ fromMonth: 7, toMonth: 6 })).toThrow(RangeError);
  });

  it.each([0, 13, 1.5, NaN])('rejects month %s', (month) => {
    expect(() => estimate({ fromMonth: month })).toThrow(RangeError);
    expect(() => estimate({ toMonth: month })).toThrow(RangeError);
  });

  it.each([-1, NaN, Infinity])('rejects bonus %s', (bonus) => {
    expect(() => estimate({ bonus })).toThrow(RangeError);
  });

  it('rejects a negative gross even when the bonus outweighs it', () => {
    expect(() => estimate({ gross: -1, bonus: M, fromMonth: 1, toMonth: 1 })).toThrow(RangeError);
  });

  it('uses the minimum wage of the region for the unemployment insurance cap', () => {
    // 50.6M x 9.5% = 4,807,000 plus the region 4 cap 74M x 1% = 740,000.
    expect(estimate({ ...high, region: 4, fromMonth: 7, toMonth: 7 }).insurance).toBe(5_547_000);
  });
});
