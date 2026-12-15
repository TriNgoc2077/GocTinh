# Lộ trình & nhật ký dự án

> Đọc file này đầu tiên mỗi khi quay lại. Cập nhật mục "Nhật ký" và tick checklist sau mỗi buổi làm.

## Mục tiêu

Website tính **lương Gross ↔ Net và thuế TNCN 2026** cho người Việt, kiếm tiền bằng quảng cáo (AdSense).
Thành công đầu tiên = có trang lên top Google cho các từ khóa về thuế TNCN 2026.

- **Ra mắt khi dự án hoàn thiện** (xong các giai đoạn bên dưới), không chạy theo hạn ngày cụ thể.
- **Chủ dự án** đi làm cả ngày → ưu tiên thứ ít phải bảo trì: site tĩnh, không backend, không đăng nhập.

## Vì sao chọn hướng này (đã quyết, không cần bàn lại)

Theo Google Trends Việt Nam, 12 tháng tính đến 13/12/2026:
- "tính thuế tncn" (11) lớn gấp ~5 lần "cách tính lương hưu" (2). Từ khóa "lương hưu" lớn nhưng chủ yếu là người tìm tin tức.
- Luật mới 109/2025/QH15 tạo làn sóng tìm kiếm: "công thức tính thuế tncn mới nhất 2026" +3.400%,
  "biểu tính thuế tncn 2026" +3.000%, "tiền tăng ca có tính thuế tncn không 2026".
- Đã loại: trang giá vàng (lượng tìm lớn gấp ~40 lần nhưng cạnh tranh quá khốc liệt, tên miền mới khó lên top), công cụ tính lương hưu làm đầu tiên (để sau).
- Đối thủ đáng chú ý: Aniday (aniday.com/vi/vietnam/pit-calculator), có bảng so sánh luật cũ và luật mới.

## Kiến trúc

- Astro + TypeScript strict, Vitest. Site tĩnh, mọi phép tính chạy trên trình duyệt.
- `docs/tax-rules-2026.md`: **nguồn sự thật** về quy định. Sửa con số nào thì sửa cả file này và `src/lib/tax/rules.ts`.
- `src/lib/tax/`: phần tính toán thuần (`grossToNet`, `netToGross`, `compareWithOldLaw`), có test.
- `src/scripts/calculator.ts`: xử lý tương tác trên trang. `src/pages/index.astro`: trang chính kèm nội dung SEO.
- Trang hướng dẫn: mỗi trang là một file trong `src/pages/`, dùng `src/layouts/Article.astro` (breadcrumb, FAQ, xem thêm, JSON-LD).
  Danh sách trang ở `src/lib/guides.ts` (thêm trang mới thì thêm vào đây để có trong footer và mục "Xem thêm").
  Ví dụ, bảng, ngưỡng và các mức giảm trừ, tỷ lệ bảo hiểm được tính từ `src/lib/tax/` lúc build. Một số câu chữ vẫn gõ tay
  (thuế suất 5%–35% trong lời văn, "bỏ mức 15% và 25%", các ví dụ 20 triệu, 150%), nên đổi luật thì phải tìm lại trong `src/pages/`.
  Ngày cập nhật: `UPDATED_TEXT` trong `guides.ts`.
- `site` lấy từ biến môi trường `SITE_URL` (mặc định `https://example.com`; build trên Cloudflare Pages sẽ báo lỗi nếu thiếu). `trailingSlash: 'always'`: link nội bộ phải có `/` cuối.
- Thiết kế: font Be Vietnam Pro, màu lấy từ tiền polymer (xanh lá 100k = net, xanh dương 500k = bảo hiểm, đỏ thẫm = thuế).
  Điểm nhấn duy nhất là con số net và thanh chia lương. Tránh các mẫu thiết kế "trông như AI làm" (xem skill frontend-design).
- Ảnh: nguồn ảnh OG ở `design/og-image.svg`, favicon ở `public/favicon.svg`. Sửa xong chạy `scripts/render-images.sh`
  để xuất lại PNG/ICO (cần `rsvg-convert` và ImageMagick). Ảnh OG ghi cứng số liệu ví dụ gross 30tr, đổi luật thì vẽ lại.
- Chạy: `npm run dev` · `npm test` · `npm run check` · `npm run build`.
- Lighthouse: chạy `npm run build` và `npm run preview`, rồi `CHROME_PATH=/usr/bin/google-chrome-stable npx lighthouse <url>`.

## Checklist

### Giai đoạn 1 — Phần tính toán ✅
- [x] Dựng project Astro + TypeScript + Vitest
- [x] Quy định 2026 kèm nguồn: biểu thuế 5 bậc, giảm trừ 15,5tr/6,2tr, bảo hiểm, trần đóng, lương cơ sở theo kỳ
- [x] `grossToNet`, `netToGross`, `compareWithOldLaw`, 23 test (đã đối chiếu khớp từng đồng với Aniday)

### Giai đoạn 2 — Giao diện ✅
- [x] Máy tính Gross↔Net, tính ngay khi gõ, link chia sẻ qua URL
- [x] Tùy chỉnh: lương đóng bảo hiểm, tiền làm thêm giờ (miễn thuế), không đóng bảo hiểm
- [x] So sánh với luật cũ, thuế theo từng bậc, chi phí doanh nghiệp
- [x] Nội dung SEO cơ bản + FAQ có dữ liệu cấu trúc (FAQPage)
- [x] Thanh ghim cuối màn hình trên điện thoại hiện số net, tự ẩn khi đã cuộn tới phần kết quả
- [x] Ảnh chia sẻ (Open Graph image), favicon riêng
- [x] Rà soát accessibility (bàn phím, trình đọc màn hình)

### Giai đoạn 3 — Trang SEO ✅
- [x] Mỗi trang trả lời một câu hỏi đang được tìm nhiều: "thuế TNCN 2026 tính như thế nào",
      "biểu thuế TNCN 5 bậc 2026", "tiền tăng ca có tính thuế TNCN không", "giảm trừ gia cảnh 2026",
      "lương bao nhiêu thì phải đóng thuế TNCN"
- [x] Sitemap, robots.txt, `site` trong astro.config (cần để `og:image` thành URL tuyệt đối), liên kết nội bộ giữa các trang
- [x] Kiểm tra Lighthouse (tốc độ, SEO)

### Giai đoạn 4 — Ra mắt
- [ ] **Chủ dự án:** chọn và mua tên miền (tên ngắn có từ khóa, kiểu "tinhthue…" hay "luongnet…")
- [ ] Đưa lên Cloudflare Pages, gắn tên miền. **Đặt biến môi trường `SITE_URL`** (vd: `https://tenmien.vn`) trong cài đặt build,
      nếu không canonical, sitemap, robots.txt và `og:image` sẽ trỏ về `https://example.com`
- [ ] Đối chiếu văn bản gốc các nội dung chưa kiểm chứng trên trang hướng dẫn: miễn thuế làm thêm giờ (đang dựa trên tóm tắt của EY),
      quy định cũ chỉ miễn phần chênh lệch (Thông tư 111/2013), danh sách người phụ thuộc ở trang giảm trừ gia cảnh (theo quy định trước Luật 109),
      và câu "tiền làm thêm giờ không tính vào lương đóng BHXH" ở FAQ trang tiền tăng ca
- [ ] Google Search Console (gửi sitemap), Analytics không dùng cookie (vd: Cloudflare Web Analytics)
- [ ] Trang Giới thiệu, Chính sách bảo mật (cần cho AdSense)

### Sau khi ra mắt
- [ ] Đăng ký AdSense khi đã có nội dung và một ít traffic
- [ ] Công cụ quyết toán thuế cả năm
- [ ] Công cụ tính lương hưu (dùng lại phần tính bảo hiểm), trang lịch trả và mức tăng lương hưu
- [ ] Theo dõi văn bản mới: nghị định hướng dẫn Luật 109 (giảm trừ y tế, giáo dục, bảo hiểm hưu trí bổ sung), lương tối thiểu vùng 2027, lương cơ sở mới

## Ghi chú cách làm việc

- Khi trình duyệt tích hợp hoặc web fetch bị chặn (Thư viện Pháp luật, Google Trends), dùng Claude in Chrome của chủ dự án để tra.
  Thư viện Pháp luật chặn cả Chrome bằng bước xác minh không phải bot, nên dùng nguồn khác (EY, LuatVietnam, Tuổi Trẻ, báo chính thống).
- Google Ads Keyword Planner: tài khoản bắt tạo chiến dịch mới vào được. **Không** tự tạo chiến dịch hoặc nhập thông tin thanh toán; để chủ dự án tự làm nếu cần.
- Không commit hoặc push nếu chưa được yêu cầu.

## Nhật ký

- **14/12/2026:** Chọn hướng (thuế TNCN thay vì lương hưu và giá vàng) dựa trên Google Trends. Dựng project,
  viết phần tính toán và test, đối chiếu với Aniday. Làm giao diện máy tính và nội dung SEO cơ bản. Đã commit.
  Buổi sau: bắt đầu từ thanh ghim trên điện thoại, rồi sang giai đoạn 3 (các trang SEO).
- **15/12/2026:** Thêm thanh ghim số net/gross ở cuối màn hình trên điện thoại (dưới 52rem), có nút "Xem chi tiết"
  cuộn tới kết quả, tự ẩn khi kết quả hiện ra hoặc đã cuộn qua. Đã commit. Buổi sau: ảnh OG, favicon, rồi giai đoạn 3 (các trang SEO).
- **15/12/2026 (buổi 2):** Favicon mới (ba sọc xanh lá/xanh dương/đỏ thẫm như thanh chia lương), xuất ICO, apple-touch-icon,
  icon 192/512 và web manifest. Ảnh OG 1200×630 vẽ ví dụ gross 30tr ra net 26.215.000 đ kèm thanh chia lương. Đã gắn meta OG và Twitter.
  Đã commit. Buổi sau: rà soát accessibility, rồi giai đoạn 3 (các trang SEO).
- **15/12/2026 (buổi 3):** Bỏ mốc thời gian khỏi lộ trình: đổi "Tuần 1–4" thành "Giai đoạn 1–4", bỏ hạn ra mắt giữa tháng 1/2027. Ra mắt khi dự án hoàn thiện.
- **15/12/2026 (buổi 4):** Rà soát accessibility. Bỏ `aria-live` trên cả khung kết quả (trước đây đọc lại toàn bộ sau mỗi phím),
  thay bằng một câu tóm tắt ẩn, đọc sau khi ngừng gõ 0,7 giây và không đọc lúc tải trang. Gắn gợi ý vào ô nhập bằng `aria-describedby`,
  ẩn thanh chia lương với trình đọc màn hình (số liệu đã có trong bảng), thêm caption cho bảng bậc thuế, `aria-invalid` khi số liệu lỗi.
  Trên điện thoại, ô nhận tiêu điểm không bị thanh ghim che (`scroll-padding-bottom`). Nút "Xem chi tiết" đưa tiêu điểm tới cả nhãn lẫn con số.
  Ô chọn chiều tính vẫn thấy được ở chế độ tương phản cao. Thứ tự Tab đã kiểm tra trên trình duyệt. Đã commit. Buổi sau: giai đoạn 3 (các trang SEO).
- **15/12/2026 (buổi 5):** Xong giai đoạn 3. Năm trang hướng dẫn: cách tính thuế 2026, biểu thuế 5 bậc (bảng tính nhanh, so với biểu 7 bậc),
  giảm trừ gia cảnh, lương bao nhiêu phải đóng thuế (bảng ngưỡng theo số người phụ thuộc), tiền tăng ca. Số liệu tính từ code lúc build.
  Thêm `taxFreeGrossLimit` và `quickTaxTable` kèm test (36 test). FAQ trang chủ dẫn sang từng trang, footer liệt kê mọi trang.
  Thêm `@astrojs/sitemap`, robots.txt, `site` lấy từ `SITE_URL`. Lighthouse 100/100/100/100 trên 3 trang, cả điện thoại lẫn máy tính.
  Miễn thuế làm thêm giờ mới đối chiếu được với tóm tắt của EY, chưa đọc được nguyên văn Luật. Đã commit. Buổi sau: giai đoạn 4 (ra mắt).
