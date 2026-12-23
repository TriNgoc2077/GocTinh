import { describe, expect, it } from 'vitest';
import {
  decodeSalary,
  encodeSalary,
  hasSalaryData,
  stripSalaryParams,
  type SalaryLinkData,
} from './salary-link';

const NOW = new Date(Date.UTC(2026, 11, 23));
const decode = (text: string) => decodeSalary(text, NOW);

const FULL: SalaryLinkData = {
  reverse: true,
  amount: 30_000_000,
  dependents: 2,
  region: 3,
  period: '2026-01',
  insurance: 10_000_000,
  exempt: 2_000_000,
  noInsurance: true,
};

const PLAIN: SalaryLinkData = { amount: 30_000_000, period: '2027-01' };

describe('encodeSalary', () => {
  it('writes every key', () => {
    expect(encodeSalary(FULL)).toBe(
      'chieu=net&luong=30000000&npt=2&vung=3&ky=2026-01&bh=10000000&ot=2000000&khongbh=1',
    );
  });

  it('leaves out default values but always writes the period', () => {
    const defaults = { reverse: false, dependents: 0, region: 1, exempt: 0, noInsurance: false } as const;
    expect(encodeSalary({ ...PLAIN, ...defaults })).toBe('luong=30000000&ky=2027-01');
  });

  it('keeps an insurance salary of 0, which differs from a blank field', () => {
    expect(encodeSalary({ ...PLAIN, insurance: 0 })).toBe('luong=30000000&ky=2027-01&bh=0');
  });

  it('marks a blank amount so the form default does not replace it', () => {
    expect(encodeSalary({ amount: null, period: '2027-01' })).toBe('luong=&ky=2027-01');
    expect(decode('#luong=&ky=2027-01')).toEqual({ amount: null, period: '2027-01' });
  });
});

describe('decodeSalary', () => {
  it('reads back every key, with or without the leading "#"', () => {
    expect(decode(encodeSalary(FULL))).toEqual(FULL);
    expect(decode(`#${encodeSalary(FULL)}`)).toEqual(FULL);
  });

  it('reads back a link with defaults only', () => {
    expect(decode(`#${encodeSalary(PLAIN)}`)).toEqual(PLAIN);
  });

  it('reads an old query link without a period as July 2026', () => {
    expect(decode('?luong=30000000')).toEqual({ amount: 30_000_000, period: '2026-07' });
    expect(decode('?luong=30000000&ky=2030-01').period).toBe('2026-07');
  });

  it('falls back to the period of the day when there is no amount either', () => {
    expect(decode('#npt=1').period).toBe('2026-07');
    expect(decodeSalary('#npt=1', new Date(Date.UTC(2027, 0, 2))).period).toBe('2027-01');
  });

  it('accepts amounts typed with separators', () => {
    expect(decode('#luong=30.000.000&ky=2027-01&bh=5,000,000').amount).toBe(30_000_000);
    expect(decode('#bh=5,000,000').insurance).toBe(5_000_000);
  });

  it('leaves out damaged values', () => {
    expect(decode('#chieu=x&luong=abc&npt=abc&vung=9&ky=x&bh=&ot=zz&khongbh=yes')).toEqual({
      amount: null,
      period: '2026-07',
    });
    expect(decode('#luong=99999999999999999999&%E0%A4%A').amount).toBeNull();
  });

  it.each([
    ['99', 20],
    ['2.9', 2],
  ])('clamps npt=%s to %d', (text, dependents) => {
    expect(decode(`#npt=${text}`).dependents).toBe(dependents);
  });

  it('drops a negative number of dependents to none', () => {
    expect(decode('#npt=-3').dependents).toBeUndefined();
  });
});

describe('hasSalaryData', () => {
  it.each(['#luong=1', '#ky=2027-01', '?utm_source=zalo&npt=1'])('sees data in %s', (text) => {
    expect(hasSalaryData(text)).toBe(true);
  });

  it.each(['', '#', '#calculator', '#result-heading', '#foo=bar', '?utm_source=zalo'])(
    'treats "%s" as something else',
    (text) => {
      expect(hasSalaryData(text)).toBe(false);
    },
  );
});

describe('stripSalaryParams', () => {
  it('removes calculator keys and keeps the others', () => {
    expect(stripSalaryParams('?utm_source=zalo&luong=1&ky=2027-01&khongbh=1&fbclid=a')).toBe(
      '?utm_source=zalo&fbclid=a',
    );
  });

  it('returns nothing, without "?", when only calculator keys were there', () => {
    expect(stripSalaryParams('?chieu=net&luong=1&npt=1&vung=2&ky=2027-01&bh=1&ot=1&khongbh=1')).toBe('');
  });
});
