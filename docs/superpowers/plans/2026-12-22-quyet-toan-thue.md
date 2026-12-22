# Công cụ quyết toán thuế TNCN 2026 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang `/quyet-toan-thue-tncn-2026/` cho biết được hoàn hay phải nộp thêm bao nhiêu thuế TNCN năm 2026.

**Architecture:** Phần tính thuần, có test, ở `src/lib/tax/annual.ts`, dùng lại `progressiveTax` và `grossToNet`. Script trang chỉ đọc ô nhập, gọi hàm và hiển thị. Phần dùng chung với máy tính trang chủ được tách ra trước.

**Tech Stack:** Astro 7, TypeScript strict, Vitest 5. Không thêm thư viện.

**Spec:** `docs/superpowers/specs/2026-12-22-quyet-toan-thue-design.md`

## Global Constraints

- Nội dung hiển thị bằng tiếng Việt; link nội bộ kết thúc bằng `/`.
- Con số luật nằm ở cả `docs/tax-rules-2026.md` và `src/lib/tax/rules.ts`.
- **Không commit, không push** khi chủ dự án chưa yêu cầu (ROADMAP). Vì vậy kế hoạch không có bước commit.
- Trang chủ không đổi hình hay hành vi sau khi tách phần dùng chung.
- Số tiền không tự ghi vào URL; liên kết chia sẻ đặt dữ liệu sau `#`.
- Mỗi task xong: `npm test` và `npm run check` đạt.

## Review Focus

1. Chưa nhập gì, hoặc xóa trắng một ô: coi là 0, không hiện `NaN` (Task 4).
2. Thuế đã khấu trừ lớn hơn thu nhập: báo kiểm tra lại số liệu, không báo hoàn (Task 2).
3. Người phụ thuộc có số tháng ngoài 1–12: bị kẹp về khoảng hợp lệ ở giao diện, hàm tính ném `RangeError` (Task 2, 4).
4. Thu nhập phụ khấu trừ lệch vài đồng do làm tròn: vẫn coi là đủ 10% (Task 2).
5. Liên kết `#` hỏng hoặc bị sửa tay: bỏ qua giá trị sai, trang vẫn chạy (Task 4).

---

### Task 1: Quy định theo năm

**Files:** Modify `docs/tax-rules-2026.md`, `src/lib/tax/rules.ts`; Test `src/lib/tax/annual.test.ts` (tạo mới)

**Interfaces — Produces** (trong `rules.ts`):
`ANNUAL_TAX_BRACKETS_2026: readonly TaxBracket[]`, `ANNUAL_PERSONAL_DEDUCTION = 186_000_000`, `MEDICAL_CAP = 23_000_000`,
`EDUCATION_CAP = 24_000_000`, `PENSION_MONTHLY_CAP = 3_000_000`, `SIDE_INCOME_MONTHLY_LIMIT = 15_000_000`,
`SIDE_WITHHOLDING_BP = 1000`, `SETTLEMENT_WAIVER = 50_000`

- [x] **Step 1:** Test: các mốc `upTo` là 120/360/720/1.200 triệu và `null`; thuế suất trùng `TAX_BRACKETS_2026`; mỗi mốc bằng 12 lần mốc tháng; `ANNUAL_PERSONAL_DEDUCTION === 12 * PERSONAL_DEDUCTION`.
- [x] **Step 2:** `npm test` → FAIL vì chưa có export.
- [x] **Step 3:** Thêm hằng số, ghi mốc năm bằng số (luật có cột năm riêng), chú thích điều khoản.
- [x] **Step 4:** Thêm mục "Quyết toán năm" vào `tax-rules-2026.md`: Luật 109 Điều 9, 10; NĐ 253 Điều 46, 48, 49, 50, 51, 70; NĐ 252 Điều 3 khoản 7, Điều 10 khoản 5, mức 50.000 đ (hoàn và miễn). Ghi đã đọc nguyên văn Công báo, kèm link PDF; ghi điểm chưa rõ về thu nhập phụ khi tự quyết toán.
- [x] **Step 5:** `npm test` → PASS.

### Task 2: Tính quyết toán

**Files:** Create `src/lib/tax/annual.ts`; Test `src/lib/tax/annual.test.ts`

**Interfaces — Produces:**

```ts
export interface AnnualInput {
  taxableGross: number; insurance: number; withheld: number;
  dependentMonths: number[];               // mỗi người 1-12
  pension?: number; pensionMonths?: number; // mặc định 0 và 12
  medical?: number; education?: number; charity?: number;
  sideIncome?: number; sideWithheld?: number;
  singleEmployer: boolean; stillEmployed: boolean;
}
export type SettlementStatus = 'refund' | 'offset' | 'even' | 'waived' | 'owe';
export interface SettlementResult {
  income: number; insurance: number; pension: number;
  personalDeduction: number; dependentDeduction: number;
  medical: number; education: number; charity: number; // sau khi áp trần
  taxableIncome: number; brackets: BracketTax[]; tax: number; withheld: number;
  difference: number; // withheld - tax; dương = nộp thừa
  status: SettlementStatus;
}
export type SelfFileReason = 'multipleEmployers' | 'leftJob' | 'otherDeductions' | 'sideIncomeMustMerge';
export interface AnnualResult {
  main: SettlementResult;                 // không gộp nếu được phép, ngược lại là kết quả gộp
  merged?: SettlementResult;              // chỉ có khi thu nhập phụ > 0
  sideCanBeExcluded: boolean;
  better?: 'main' | 'merged' | 'same';    // undefined khi không được để ngoài, hoặc khi có selfFileReasons
  selfFileReasons: SelfFileReason[];      // rỗng = được ủy quyền (nếu không gộp)
}
export function settleYear(input: AnnualInput): AnnualResult;
```

- [x] **Step 1:** Viết test (mặc định: một nơi làm, còn làm, các khoản khác 0):
  - 420tr / 40tr / khấu trừ 12tr / `[12]` → tính thuế 119.600.000, thuế 5.980.000, chênh 6.020.000, `refund`.
  - 360tr / 37,8tr / khấu trừ 7.620.000 / `[]` → thuế 7.620.000, `even`.
  - Làm 6 tháng, 180tr / 18,9tr / khấu trừ 3.810.000 → tính thuế 0, hoàn 3.810.000 (đủ 12 tháng giảm trừ).
  - Cùng ca 7.620.000: khấu trừ 7.670.000 → `offset`; 7.670.001 → `refund`; 7.570.000 → `waived`; 7.569.999 → `owe`.
  - Trần: y tế 30tr → 23tr; giáo dục 30tr → 24tr; hưu trí 50tr với 12 tháng → 36tr, với 5 tháng → 15tr.
  - Thu nhập phụ 180tr, khấu trừ 18tr → `sideCanBeExcluded` true; 180.000.001 → false; 100tr khấu trừ 5tr → false; 100.000.005 khấu trừ 10.000.000 → true (dung sai 1.000 đ).
  - 200tr / 21tr / khấu trừ 0, phụ 60tr đã khấu trừ 6tr → gộp: tính thuế 53tr, thuế 2.650.000, chênh 3.350.000; `better` là `merged`.
  - 960tr / 60tr / khấu trừ 106,8tr, phụ 60tr đã khấu trừ 6tr → để ngoài: thuế 100.800.000, chênh +6.000.000; gộp: thuế 118.200.000, chênh −5.400.000; `better` là `main`.
  - `medical: 1` → lý do `otherDeductions` và `better` undefined khi có thu nhập phụ; `pension` > 0 **không** sinh lý do.
  - `singleEmployer: false` → `multipleEmployers`; `stillEmployed: false` → `leftJob`; phụ không đủ điều kiện → `sideIncomeMustMerge`.
  - `RangeError` khi: số âm, `NaN`, tháng phụ thuộc 0 hoặc 13, bảo hiểm > thu nhập, khấu trừ > thu nhập (áp dụng riêng cho phần chính và phần phụ).
- [x] **Step 2:** `npm test` → FAIL.
- [x] **Step 3:** Cài `settleYear`. `better` so `difference` của hai phương án.
- [x] **Step 4:** `npm test` → PASS.

### Task 3: Ước tính từ lương tháng

**Files:** Modify `src/lib/tax/annual.ts`, `src/lib/tax/annual.test.ts`

**Interfaces — Produces:**
`estimateYear(i: { gross: number; fromMonth: number; toMonth: number; bonus?: number; dependents: number; region: Region }): { taxableGross: number; insurance: number; withheld: number }`

- [x] **Step 1:** Test: 30tr, tháng 1–12, không thưởng → 360tr / 37.800.000 / 7.620.000. 100tr, 1 người phụ thuộc, tháng 6–7 → bảo hiểm 5.446.000 + 5.807.000 (trần đổi tháng 7). Thưởng 30tr: thu nhập tăng 30tr, bảo hiểm không đổi, thuế khấu trừ bằng tổng từng tháng với thưởng cộng vào `toMonth`. `fromMonth > toMonth` → `RangeError`.
- [x] **Step 2:** `npm test` → FAIL. **Step 3:** Cộng `grossToNet` từng tháng; tháng có thưởng truyền `insuranceSalary: gross`. **Step 4:** `npm test` → PASS.

### Task 4: Trang và giao diện

**Files:**
- Create: `src/scripts/money-input.ts`, `src/styles/tool.css`, `src/scripts/settlement.ts`, `src/lib/settlement-link.ts`, `src/lib/settlement-link.test.ts`, `src/pages/quyet-toan-thue-tncn-2026.astro`
- Modify: `src/scripts/calculator.ts`, `src/pages/index.astro`

**Interfaces — Produces:** `formatMoneyInput(input: HTMLInputElement): void` (chuyển nguyên từ `calculator.ts`);
`encodeSettlement(i: AnnualInput): string` và `decodeSettlement(hash: string): Partial<AnnualInput>`.

- [x] **Step 1:** Chụp trang chủ ở 390 px và 1280 px, cả sáng và tối, làm mốc so sánh.
- [x] **Step 2:** Tách `formatMoneyInput` và CSS khung công cụ (`.tool`, `.inputs`, `.result`, `.field`, `.money`, `.stepper`, `.breakdown`, `details`) sang file chung. Chụp lại và so: không khác biệt.
- [x] **Step 3:** Test liên kết: mã hóa rồi giải mã ra đúng dữ liệu, kể cả nhiều người phụ thuộc; chuỗi rỗng → `{}`; giá trị âm, chữ, tháng 13 → bị bỏ. FAIL, cài đặt, PASS.
- [x] **Step 4:** Dựng form theo spec. Ô trống = 0. Mỗi người phụ thuộc một ô chọn tháng 1–12. Khối "Ước tính từ lương tháng" điền vào ba ô chính và hiện dòng: "Đây là số ước tính. Nửa đầu năm 2026 công ty có thể đã khấu trừ theo luật cũ, hãy thay bằng số trên chứng từ khấu trừ thuế."
- [x] **Step 5:** Kết quả theo trạng thái: `refund` "Bạn được hoàn", `offset` "Nộp thừa, bù trừ sang kỳ sau", `even` "Không phải nộp thêm", `waived` "Còn thiếu nhưng được miễn", `owe` "Bạn phải nộp thêm". Kèm các bước tính, thuế theo bậc, ghi chú khi bị cắt theo trần, kết luận tự quyết toán/ủy quyền và lý do.
- [x] **Step 6:** Khối so sánh thu nhập phụ. Khi `better` undefined mà vẫn được để ngoài: "Bạn thuộc diện tự quyết toán. Văn bản chưa nói rõ trường hợp này còn được để riêng khoản thu nhập phụ hay không, hãy hỏi cơ quan thuế."
- [x] **Step 7:** Accessibility như máy tính hiện có: tóm tắt `aria-live` sau 0,7 giây, `aria-describedby`, `aria-invalid`, vùng chạm ≥ 44 px.
- [x] **Step 8:** Kiểm tra trên trình duyệt ở 390 px và 1280 px: ca 420tr ra hoàn 6.020.000 đ; xóa trắng mọi ô không ra `NaN`; mở liên kết chia sẻ ra cùng kết quả; `#` hỏng không gây lỗi console; gõ số không làm URL thay đổi.

### Task 5: Nội dung, liên kết, chính sách bảo mật

**Files:** Modify `src/pages/quyet-toan-thue-tncn-2026.astro`, `src/lib/guides.ts`, `src/components/SiteFooter.astro`, `src/pages/index.astro`, `src/pages/thue-tncn-2026-tinh-nhu-the-nao.astro`, `src/pages/giam-tru-gia-canh-2026.astro`, `src/pages/chinh-sach-bao-mat.astro`, `docs/ROADMAP.md`

- [x] **Step 1:** Bài viết: ai phải quyết toán, ai được ủy quyền, hạn nộp, ví dụ tính từ `settleYear` lúc build, FAQ kèm JSON-LD (`WebApplication`, `FAQPage`, `BreadcrumbList`). Hạn nộp ghi: "Hạn là ngày 30/4/2027. Ngày này trùng nghỉ lễ nên được chuyển sang ngày làm việc liền kề, dự kiến 4/5/2027. Bạn nên nộp trước 30/4."
- [x] **Step 2:** Thêm trang vào điều hướng, footer, "Xem thêm"; liên kết từ trang chủ và hai bài có nhắc quyết toán. Ngày cập nhật riêng cho trang này.
- [x] **Step 3:** Chính sách bảo mật: ghi trang dùng Cloudflare Web Analytics, không cookie (đối chiếu tài liệu Cloudflare về dữ liệu thu thập trước khi viết); phân biệt cách hai công cụ dùng URL; cập nhật ngày.
- [x] **Step 4:** `npm test`, `npm run check`, `npm run build`; sitemap có trang mới; Lighthouse trang mới và trang chủ, mục tiêu 100 cả bốn mục như các trang hiện có.
- [x] **Step 5:** ROADMAP: tick công cụ quyết toán, bổ sung mục Kiến trúc và Nhật ký.
