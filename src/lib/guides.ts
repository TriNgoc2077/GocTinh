import type { SalaryPeriod } from './salary-period';

/** Guide pages, used for the footer, related links and breadcrumbs. Paths end with "/" (trailingSlash: 'always'). */
export interface Guide {
  path: string;
  /** Short label for navigation. */
  label: string;
}

export const SETTLEMENT_PATH = '/quyet-toan-thue-tncn-2026/';

/** Interactive tools, listed before the guides in the footer and under "Xem thêm". */
export const TOOLS: readonly Guide[] = [
  { path: '/', label: 'Máy tính lương Gross ↔ Net' },
  { path: SETTLEMENT_PATH, label: 'Quyết toán thuế TNCN 2026' },
];

export const GUIDES: readonly Guide[] = [
  { path: '/thue-tncn-2026-tinh-nhu-the-nao/', label: 'Thuế TNCN 2027 tính như thế nào' },
  { path: '/bieu-thue-tncn-2026/', label: 'Biểu thuế TNCN 5 bậc 2027' },
  { path: '/giam-tru-gia-canh-2026/', label: 'Giảm trừ gia cảnh 2027' },
  { path: '/luong-bao-nhieu-phai-dong-thue-tncn/', label: 'Lương bao nhiêu thì phải đóng thuế' },
  { path: '/tien-tang-ca-co-tinh-thue-tncn/', label: 'Tiền tăng ca có tính thuế không' },
];

export const SITE_NAME = 'Góc Tính';

/** Links for "Xem thêm" on the page at `path`. */
export const relatedLinks = (path: string): Guide[] => [...TOOLS, ...GUIDES].filter((g) => g.path !== path);

/** Site info pages (About, Privacy), listed in the footer but not under "Xem thêm". */
export const INFO_PAGES: readonly Guide[] = [
  { path: '/gioi-thieu/', label: 'Giới thiệu' },
  { path: '/chinh-sach-bao-mat/', label: 'Chính sách bảo mật' },
];

/** Public contact address. Pages hide the contact line while empty. */
export const CONTACT_EMAIL = 'lienhe@goctinh.io.vn';

/** Last content review, shown on pages and used as dateModified. */
export const UPDATED_ISO = '2026-12-22';
export const UPDATED_TEXT = '22/12/2026';

/** Salary period of every worked example and table in the guides and on the home page. */
export const EXAMPLE_PERIOD: SalaryPeriod = '2027-01';

/** Link into the calculator with the given inputs, using the calculator's own URL params. Pins EXAMPLE_PERIOD. */
export function calcLink(params: { luong: number; npt?: number; ot?: number; bh?: number }): string {
  const p = new URLSearchParams({ luong: String(params.luong) });
  if (params.npt) p.set('npt', String(params.npt));
  if (params.ot) p.set('ot', String(params.ot));
  if (params.bh) p.set('bh', String(params.bh));
  p.set('ky', EXAMPLE_PERIOD);
  return `/?${p}#calculator`;
}
