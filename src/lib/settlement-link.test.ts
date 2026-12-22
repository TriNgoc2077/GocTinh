import { describe, expect, it } from 'vitest';
import { decodeSettlement, encodeSettlement, linkHasEstimates } from './settlement-link';
import type { AnnualInput } from './tax/annual';

const M = 1_000_000;

const minimal: AnnualInput = {
  taxableGross: 420 * M,
  insurance: 40 * M,
  withheld: 12 * M,
  dependentMonths: [],
  singleEmployer: true,
  stillEmployed: true,
};

const full: AnnualInput = {
  taxableGross: 420_000_001,
  insurance: 40 * M,
  withheld: 12 * M,
  dependentMonths: [12, 6, 1],
  pension: 30 * M,
  pensionMonths: 10,
  medical: 23 * M,
  education: 24 * M,
  charity: 5 * M,
  sideIncome: 180 * M,
  sideWithheld: 18 * M,
  singleEmployer: false,
  stillEmployed: false,
};

describe('settlement link', () => {
  it.each([
    ['minimal', minimal],
    ['full', full],
    ['zero amounts', { ...full, taxableGross: 0, insurance: 0, withheld: 0, pension: 0, sideWithheld: 0 }],
    ['one answer of each kind', { ...minimal, stillEmployed: false }],
  ])('round-trips %s input', (_, input) => {
    expect(decodeSettlement(encodeSettlement(input))).toEqual(input);
    expect(decodeSettlement(`#${encodeSettlement(input)}`)).toEqual(input);
  });

  it('is safe to paste: no escapes or separators that chat apps cut', () => {
    expect(encodeSettlement(full)).toMatch(/^[a-z0-9=&_]+$/);
  });

  it.each(['', '#', '#han-nop', '#%E0%A4%A', '#&&==', '#la=1'])('ignores %j', (hash) => {
    expect(decodeSettlement(hash)).toEqual({});
  });

  it.each(['-5', '1.5', '1e9', 'abc', '', ' 5', 'NaN', 'Infinity', '99999999999999999999'])(
    'drops the amount %j but keeps the valid ones',
    (bad) => {
      expect(decodeSettlement(`#tn=${bad}&bh=7&tnp=${bad}`)).toEqual({ insurance: 7 });
    },
  );

  it('drops months outside 1-12', () => {
    expect(decodeSettlement('#npt=12_13_0_-1_x_1.5_6')).toEqual({ dependentMonths: [12, 6] });
    expect(decodeSettlement('#npt=13')).toEqual({});
    expect(decodeSettlement('#htt=13')).toEqual({});
    expect(decodeSettlement('#htt=0')).toEqual({});
  });

  it('keeps at most 20 dependents', () => {
    expect(decodeSettlement(`#npt=${Array(500).fill(12).join('_')}`).dependentMonths).toHaveLength(20);
  });

  it('accepts only 0 and 1 for the yes/no answers', () => {
    expect(decodeSettlement('#motnoi=2&conlam=true')).toEqual({});
    expect(decodeSettlement('#motnoi=0&conlam=1')).toEqual({ singleEmployer: false, stillEmployed: true });
  });
});

describe('estimate flag', () => {
  it('is carried beside the input data', () => {
    const link = encodeSettlement(full, true);
    expect(linkHasEstimates(link)).toBe(true);
    expect(linkHasEstimates(`#${link}`)).toBe(true);
    expect(decodeSettlement(link)).toEqual(full);
    expect(link).toMatch(/^[a-z0-9=&_]+$/);
  });

  it('is left out when nothing is estimated', () => {
    expect(encodeSettlement(full, false)).toBe(encodeSettlement(full));
    expect(linkHasEstimates(encodeSettlement(full))).toBe(false);
  });

  it.each(['', '#', '#uoctinh', '#uoctinh=', '#uoctinh=0', '#uoctinh=2', '#uoctinh=true', '#uoctinh=11', '#uoctinh=%201'])(
    'ignores %j',
    (hash) => {
      expect(linkHasEstimates(hash)).toBe(false);
    },
  );
});

describe('blank fields', () => {
  it('keeps a blank field apart from a typed 0', () => {
    const { withheld: _, ...blankWithheld } = minimal;
    expect(decodeSettlement(encodeSettlement(blankWithheld))).toEqual(blankWithheld);
    expect(decodeSettlement(encodeSettlement({ ...minimal, withheld: 0 })).withheld).toBe(0);
  });

  it('keeps a typed 0 in the optional fields', () => {
    const zeros = { ...full, sideWithheld: 0, medical: 0 };
    expect(decodeSettlement(encodeSettlement(zeros))).toEqual(zeros);
  });
});
