import { describe, expect, it } from 'vitest';
import { defaultSalaryPeriod, regionLabel, resolveSalaryPeriod, SALARY_PERIODS, toPeriod } from './salary-period';

/** 01/01/2027 00:00 in Vietnam (UTC+7). */
const BOUNDARY = Date.UTC(2026, 11, 31, 17);
const BEFORE = new Date(BOUNDARY - 1);
const AFTER = new Date(BOUNDARY);

const resolve = (query: string, now: Date) => resolveSalaryPeriod(new URLSearchParams(query), now);

describe('SALARY_PERIODS', () => {
  it('lists the options newest first', () => {
    expect(SALARY_PERIODS).toEqual([
      { value: '2027-01', label: 'Từ tháng 1/2027' },
      { value: '2026-07', label: 'Tháng 7 đến 12/2026' },
      { value: '2026-01', label: 'Tháng 1 đến 6/2026' },
    ]);
  });

  it('converts a value to a calendar month', () => {
    expect(toPeriod('2027-01')).toEqual({ year: 2027, month: 1 });
    expect(toPeriod('2026-07')).toEqual({ year: 2026, month: 7 });
  });
});

describe('defaultSalaryPeriod', () => {
  it('switches at 00:00 on 01/01/2027, Vietnam time', () => {
    expect(defaultSalaryPeriod(BEFORE)).toBe('2026-07');
    expect(defaultSalaryPeriod(AFTER)).toBe('2027-01');
  });

  it('keeps the newest period in later years', () => {
    expect(defaultSalaryPeriod(new Date(Date.UTC(2028, 5, 1)))).toBe('2027-01');
  });
});

describe('resolveSalaryPeriod', () => {
  it.each(['2027-01', '2026-07', '2026-01'])('a known ky=%s wins over the date', (ky) => {
    for (const now of [BEFORE, AFTER]) {
      expect(resolve(`ky=${ky}`, now)).toBe(ky);
      expect(resolve(`luong=30000000&ky=${ky}`, now)).toBe(ky);
    }
  });

  it.each(['luong=30000000', 'luong=30000000&ky=2030-01', 'luong=30000000&ky=', 'luong='])(
    'a link with a salary but no known ky (%s) keeps 2026-07',
    (query) => {
      expect(resolve(query, AFTER)).toBe('2026-07');
    },
  );

  it.each(['', 'utm_source=zalo', 'ky=2030-01', 'vung=2'])('without luong (%s) follows the date', (query) => {
    expect(resolve(query, BEFORE)).toBe('2026-07');
    expect(resolve(query, AFTER)).toBe('2027-01');
  });
});

describe('regionLabel', () => {
  it('shows the minimum wage of the period', () => {
    expect(regionLabel(1, '2026-07')).toBe('Vùng I (lương tối thiểu 5.310.000 đ)');
    expect(regionLabel(4, '2026-01')).toBe('Vùng IV (lương tối thiểu 3.700.000 đ)');
    expect(regionLabel(1, '2027-01')).toBe('Vùng I (lương tối thiểu 5.700.000 đ)');
    expect(regionLabel(3, '2027-01')).toBe('Vùng III (lương tối thiểu 4.450.000 đ)');
  });
});
