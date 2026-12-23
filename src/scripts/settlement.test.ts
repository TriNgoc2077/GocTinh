/**
 * The settlement tool as the user sees it, on the real page HTML.
 * Expected amounts are worked out by hand from docs/tax-rules-2026.md §2 and §7.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import SettlementPage from '../pages/quyet-toan-thue-tncn-2026.astro';
import { closePage, openPage, ORIGIN, renderBody } from './test-page';

const PATH = '/quyet-toan-thue-tncn-2026/';
const NOW = '2027-03-10T03:00:00Z';

let body: string;
beforeAll(async () => {
  body = await renderBody(SettlementPage, PATH, NOW);
});
afterEach(closePage);

const open = (url = PATH) => openPage({ body, url, now: NOW, script: () => import('./settlement') });
type Tool = Awaited<ReturnType<typeof open>>;

function enter(page: Tool, gross: string, insurance: string, withheld: string) {
  page.type('gross', gross);
  page.type('insurance', insurance);
  page.type('withheld', withheld);
}

const result = (page: Tool) => [page.text('headline-label'), page.text('headline')];
const figures = (page: Tool) => ['gross', 'insurance', 'withheld'].map((id) => page.$(id).value);

describe('before anything is entered', () => {
  it('asks for the figures and shows no result', async () => {
    const page = await open();
    expect(result(page)).toEqual(['Kết quả quyết toán', 'Chưa có số liệu']);
    expect(page.$('result-body').hidden).toBe(true);
  });

  it('returns to that state when the figures are erased', async () => {
    const page = await open();
    enter(page, '420000000', '40000000', '12000000');
    enter(page, '', '', '');
    expect(page.text('headline')).toBe('Chưa có số liệu');
    expect(page.$('result-body').hidden).toBe(true);
  });
});

describe('result', () => {
  it('shows the refund for 420 / 40 / 12 million with one dependent', async () => {
    // 420 - 40 - 186 - 12 x 6.2 = 119.6 million taxable, 5% = 5,980,000, refund 6,020,000.
    const page = await open();
    enter(page, '420000000', '40000000', '12000000');
    page.click(page.$('settle-form').querySelector<HTMLElement>('[data-step="1"]')!);
    expect(figures(page)).toEqual(['420.000.000', '40.000.000', '12.000.000']);
    expect(result(page)).toEqual(['Bạn được hoàn', '6.020.000 đ']);
    expect(page.$('result-body').hidden).toBe(false);
    expect(page.text('breakdown')).toContain('Thu nhập tính thuế119.600.000 đ');
    expect(page.text('breakdown')).toContain('Thuế phải nộp cả năm5.980.000 đ');
  });

  it('shows the amount still to pay across three brackets', async () => {
    // 600 - 50 - 186 = 364 million taxable: 120 x 5% + 240 x 10% + 4 x 20% = 30.8 million, owe 20.8 million.
    const page = await open();
    enter(page, '600000000', '50000000', '10000000');
    expect(result(page)).toEqual(['Bạn phải nộp thêm', '20.800.000 đ']);
    expect(page.$('headline').dataset.tone).toBe('owe');
    expect(page.$('bracket-body').querySelectorAll('tr')).toHaveLength(3);
  });
});

describe('invalid figures', () => {
  it.each(['abc', '-1', '1.5'])('rejects %s dependents', async (value) => {
    const page = await open();
    enter(page, '420000000', '40000000', '12000000');
    page.type('dependents', value);
    expect(page.text('dependents-error')).toBe('Số người phụ thuộc phải là số nguyên từ 0 đến 20.');
    expect(page.$('dependents').getAttribute('aria-invalid')).toBe('true');
    expect(page.$('dependents').value).toBe(value);
    expect(page.text('headline')).toBe('Kiểm tra lại số liệu');
    expect(page.$('result-body').hidden).toBe(true);
  });

  it('rejects insurance above the income, until it is corrected', async () => {
    const page = await open();
    enter(page, '100000000', '200000000', '0');
    expect(page.text('insurance-error')).toBe('Bảo hiểm đang lớn hơn thu nhập chịu thuế cả năm.');
    expect(page.$('insurance').getAttribute('aria-invalid')).toBe('true');
    expect(page.text('headline')).toBe('Kiểm tra lại số liệu');
    expect(page.$('result-body').hidden).toBe(true);

    page.type('insurance', '10000000');
    expect(page.text('insurance-error')).toBe('');
    expect(page.$('insurance').hasAttribute('aria-invalid')).toBe(false);
    expect(page.$('result-body').hidden).toBe(false);
  });
});

describe('estimate from a monthly salary', () => {
  it('fills the three figures, then restores what was typed before', async () => {
    const page = await open();
    enter(page, '420000000', '40000000', '12000000');
    page.type('est-gross', '30000000');
    page.type('est-to', '6');
    page.click('est-fill');

    // Per month: insurance 10.5% = 3,150,000; taxable 11,350,000; tax 500,000 + 135,000 = 635,000. Six months.
    expect(figures(page)).toEqual(['180.000.000', '18.900.000', '3.810.000']);
    // The year: 180 - 18.9 - 186 < 0, no tax, so all of the withholding comes back.
    expect(result(page)).toEqual(['Bạn được hoàn (ước tính)', '3.810.000 đ']);
    expect(page.$('est-note').hidden).toBe(false);
    expect(page.$('est-undo').hidden).toBe(false);

    page.click('est-undo');
    expect(figures(page)).toEqual(['420.000.000', '40.000.000', '12.000.000']);
    // Without a dependent: 420 - 40 - 186 = 194 million, 6,000,000 + 7,400,000 = 13,400,000, owe 1,400,000.
    expect(result(page)).toEqual(['Bạn phải nộp thêm', '1.400.000 đ']);
    expect(page.$('est-note').hidden).toBe(true);
    expect(page.$('est-undo').hidden).toBe(true);
  });
});

/**
 * 600 / 50 / 10 million, dependents for 12 and 5 months, more than one employer:
 * 600 - 50 - 186 - 17 x 6.2 = 258.6 million, 6,000,000 + 13,860,000 = 19,860,000, owe 9,860,000.
 */
const LINK = `${PATH}#tn=600000000&bh=50000000&thue=10000000&npt=12_5&motnoi=0&conlam=1`;

async function enterLinkedCase(page: Tool) {
  enter(page, '600000000', '50000000', '10000000');
  page.type('dependents', '2');
  page.type('dependent-1', '5');
  page.type('single-employer', '0');
}

describe('share link', () => {
  it('leaves the address alone while typing', async () => {
    const page = await open();
    await enterLinkedCase(page);
    expect(page.href()).toBe(ORIGIN + PATH);
  });

  it('copies a link that reopens with the same figures and result', async () => {
    const first = await open();
    await enterLinkedCase(first);
    expect(result(first)).toEqual(['Bạn phải nộp thêm', '9.860.000 đ']);
    first.click('copy-link');
    expect(first.writeText).toHaveBeenCalledTimes(1);
    const [link] = first.writeText.mock.calls[0];
    expect(link).toBe(ORIGIN + LINK);
    await Promise.resolve();
    expect(first.text('toast')).toBe('Đã sao chép liên kết');
    expect(first.$('link-fallback').hidden).toBe(true);

    const second = await open(link.slice(ORIGIN.length));
    expect(figures(second)).toEqual(['600.000.000', '50.000.000', '10.000.000']);
    expect(['dependents', 'dependent-0', 'dependent-1', 'single-employer'].map((id) => second.$(id).value)).toEqual([
      '2',
      '12',
      '5',
      '0',
    ]);
    expect(result(second)).toEqual(['Bạn phải nộp thêm', '9.860.000 đ']);
  });

  it('offers the link to copy by hand when the clipboard fails', async () => {
    const page = await open();
    await enterLinkedCase(page);
    page.writeText.mockRejectedValue(new Error('denied'));
    page.click('copy-link');
    await Promise.resolve();
    await Promise.resolve();
    expect(page.$('link-fallback').hidden).toBe(false);
    expect(page.$('link-fallback').value).toBe(ORIGIN + LINK);
    expect(page.text('toast')).toBe('Không tự sao chép được, hãy chép liên kết bên dưới.');
  });

  it('drops the fragment once a figure from a link is edited', async () => {
    const page = await open(`${PATH}?utm_source=zalo#tn=600000000&bh=50000000&thue=10000000`);
    expect(page.text('headline')).toBe('20.800.000 đ');
    page.type('withheld', '40000000');
    expect(page.href()).toBe(`${ORIGIN}${PATH}?utm_source=zalo`);
    // 40,000,000 withheld against 30,800,000 due.
    expect(result(page)).toEqual(['Bạn được hoàn', '9.200.000 đ']);
  });

  it('loads a link followed while the page is open', async () => {
    const page = await open();
    page.goTo('#tn=600000000&bh=50000000&thue=10000000');
    await vi.runAllTimersAsync();
    expect(result(page)).toEqual(['Bạn phải nộp thêm', '20.800.000 đ']);
  });
});
