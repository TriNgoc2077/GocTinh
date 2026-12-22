import { describe, expect, it } from 'vitest';
import { calcLink, EXAMPLE_PERIOD } from './guides';
import { resolveSalaryPeriod } from './salary-period';

describe('calcLink', () => {
  it('pins the period the guide examples are computed with', () => {
    expect(EXAMPLE_PERIOD).toBe('2027-01');
    const url = new URL(calcLink({ luong: 120_000_000, npt: 2 }), 'https://example.com');
    expect(url.searchParams.get('ky')).toBe('2027-01');
    expect(resolveSalaryPeriod(url.searchParams, new Date(Date.UTC(2026, 11, 22)))).toBe('2027-01');
  });
});
