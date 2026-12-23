/**
 * How the salary calculator is wired to the real page HTML: fields, result and address bar.
 * Expected amounts are worked out by hand from docs/tax-rules-2026.md §1, §2 and §4.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import IndexPage from '../pages/index.astro';
import { closePage, openPage, ORIGIN, renderBody } from './test-page';

const BUILT = '2026-12-23T03:00:00Z';
const VISIT_2027 = '2027-03-10T03:00:00Z';

let body: string;
beforeAll(async () => {
  body = await renderBody(IndexPage, '/', BUILT);
});
afterEach(closePage);

/** The static HTML already shows an example result: blank it so only the script can fill it. */
const open = (url = '/', now = VISIT_2027) =>
  openPage({
    body: body.replace(/(<(p|span) [^>]*id="(?:headline|peek-value)"[^>]*>)[^<]*(<\/\2>)/g, '$1$3'),
    url,
    now,
    script: () => import('./calculator'),
  });
type Tool = Awaited<ReturnType<typeof open>>;

const step = (page: Tool, by: 1 | -1) =>
  page.click(page.$('calc-form').querySelector<HTMLElement>(`[data-step="${by}"]`)!);

describe('on arrival', () => {
  it('computes 30 million gross for January 2027', async () => {
    // 30,000,000 - 3,150,000 insurance - 635,000 tax = 26,215,000.
    const page = await open();
    expect(page.$('period').value).toBe('2027-01');
    expect(page.$('amount').value).toBe('30.000.000');
    expect(page.text('headline')).toBe('26.215.000 đ');
    expect(page.text('peek-value')).toBe('26.215.000 đ');
    expect(page.text('region')).toContain('Vùng I (lương tối thiểu 5.700.000 đ)');
    // Employer: 21.5% of 30 million, then 21.3% from February.
    expect(page.text('employer')).toContain('6.450.000 đ bảo hiểm (21,5%)');
    expect(page.text('employer')).toContain('6.390.000 đ (21,3%)');
    expect(page.href()).toBe(`${ORIGIN}/`);
  });

  it('keeps the earlier period for a visitor still in 2026', async () => {
    const page = await open('/', BUILT);
    expect(page.$('period').value).toBe('2026-07');
    expect(page.text('region')).toContain('Vùng I (lương tối thiểu 5.310.000 đ)');
  });
});

describe('typing', () => {
  it('updates the result without touching the address', async () => {
    const page = await open('/?utm_source=zalo');
    // Test case 4: 120,000,000 - 5,947,000 insurance - 20,065,900 tax.
    page.type('amount', '120000000');
    expect(page.$('amount').value).toBe('120.000.000');
    expect(page.text('headline')).toBe('93.987.100 đ');
    expect(page.href()).toBe(`${ORIGIN}/?utm_source=zalo`);
  });

  it('moves the caret past a dot that Delete removed, so the next Delete takes a digit', async () => {
    const page = await open();
    const amount = page.$('amount');
    const view = amount.ownerDocument.defaultView!;
    amount.focus();
    // The browser has just removed the dot of "30.000.000" at position 2.
    amount.value = '30000.000';
    amount.setSelectionRange(2, 2);
    amount.dispatchEvent(new view.InputEvent('input', { bubbles: true, inputType: 'deleteContentForward' }));
    expect([amount.value, amount.selectionStart]).toEqual(['30.000.000', 3]);
  });

  it('leaves the caret before a dot when Delete removed a digit', async () => {
    const page = await open();
    const amount = page.$('amount');
    const view = amount.ownerDocument.defaultView!;
    amount.focus();
    // Delete took the second "0" of "30.000.000", just before the dot.
    amount.value = '3.000.000';
    amount.setSelectionRange(1, 1);
    amount.dispatchEvent(new view.InputEvent('input', { bubbles: true, inputType: 'deleteContentForward' }));
    expect([amount.value, amount.selectionStart]).toEqual(['3.000.000', 1]);
  });

  it('asks the browser not to restore fields, which would leave the result out of date', async () => {
    const page = await open();
    expect(page.$('calc-form').getAttribute('autocomplete')).toBe('off');
  });

  it('stops dependents at 20', async () => {
    const page = await open();
    page.type('dependents', '25');
    // 20 x 6,200,000. No tax is left, so net = 30,000,000 - 3,150,000.
    expect(page.text('breakdown')).toContain('Giảm trừ 20 người phụ thuộc124.000.000 đ');
    expect(page.text('headline')).toBe('26.850.000 đ');
    step(page, 1);
    expect(page.$('dependents').value).toBe('20');
    step(page, -1);
    expect(page.$('dependents').value).toBe('19');
  });
});

/** Test case 3: 100 million gross, one dependent, after 01/07/2026. */
const HASH = '#luong=100000000&npt=1&ky=2026-07';

describe('links', () => {
  it('opens the figures after "#"', async () => {
    const page = await open(`/${HASH}`);
    expect([page.$('amount').value, page.$('dependents').value, page.$('period').value]).toEqual([
      '100.000.000',
      '1',
      '2026-07',
    ]);
    expect(page.text('headline')).toBe('81.945.100 đ');
    expect(page.href()).toBe(`${ORIGIN}/${HASH}`);
  });

  it('moves an old query link after "#" and keeps other parameters', async () => {
    const page = await open('/?luong=30000000&utm_source=zalo');
    // A link without "ky" meant July 2026 when it was shared, whatever today is.
    expect(page.href()).toBe(`${ORIGIN}/?utm_source=zalo#luong=30000000&ky=2026-07`);
    expect(page.$('period').value).toBe('2026-07');
    expect(page.text('headline')).toBe('26.215.000 đ');
  });

  it('drops the fragment once a field is edited, keeping the query', async () => {
    const page = await open(`/?utm_source=zalo${HASH}`);
    page.type('amount', '30000000');
    expect(page.href()).toBe(`${ORIGIN}/?utm_source=zalo`);
  });

  it('drops the fragment when the stepper is used', async () => {
    const page = await open(`/${HASH}`);
    step(page, 1);
    expect(page.href()).toBe(`${ORIGIN}/`);
  });

  it('loads a link followed while the page is open', async () => {
    const page = await open();
    page.goTo(HASH);
    await vi.runAllTimersAsync();
    expect(page.text('headline')).toBe('81.945.100 đ');
  });

  it('copies a link that reopens with the same result', async () => {
    const first = await open('/?utm_source=zalo');
    first.type('amount', '100000000');
    step(first, 1);
    first.type('period', '2026-07');
    first.click('copy-link');
    expect(first.writeText).toHaveBeenCalledTimes(1);
    const [link] = first.writeText.mock.calls[0];
    expect(link).toBe(`${ORIGIN}/${HASH}`);
    await Promise.resolve();
    expect(first.text('toast')).toBe('Đã sao chép liên kết');

    const second = await open(link.slice(ORIGIN.length));
    expect(second.text('headline')).toBe('81.945.100 đ');
  });

  it('offers the link to copy by hand when the clipboard fails', async () => {
    const page = await open(`/${HASH}`);
    page.writeText.mockRejectedValue(new Error('denied'));
    page.click('copy-link');
    await Promise.resolve();
    await Promise.resolve();
    expect(page.$('link-fallback').hidden).toBe(false);
    expect(page.$('link-fallback').value).toBe(`${ORIGIN}/${HASH}`);
  });
});
