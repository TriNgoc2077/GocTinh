import { describe, expect, it } from 'vitest';
import { calcLink, EXAMPLE_PERIOD } from './guides';
import { decodeSalary } from './salary-link';

describe('calcLink', () => {
  it('pins the period the guide examples are computed with', () => {
    expect(EXAMPLE_PERIOD).toBe('2027-01');
    const url = new URL(calcLink({ luong: 120_000_000, npt: 2 }), 'https://example.com');
    expect(url.search).toBe('');
    expect(decodeSalary(url.hash, new Date(Date.UTC(2026, 11, 22))).period).toBe('2027-01');
  });

  it('puts every figure after "#", where it is not sent to the server', () => {
    expect(calcLink({ luong: 30_000_000, npt: 2, ot: 1_000_000, bh: 5_000_000 })).toBe(
      '/#luong=30000000&npt=2&ky=2027-01&bh=5000000&ot=1000000',
    );
  });
});
