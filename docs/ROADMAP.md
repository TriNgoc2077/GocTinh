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
- `src/lib/salary-period.ts`: các kỳ lương của máy tính, kỳ mặc định theo ngày giờ Việt Nam, đọc kỳ từ liên kết (`ky`,
  liên kết cũ có `luong` mà không có `ky` luôn là 2026-07) và nhãn vùng theo kỳ, có test.
- `src/lib/salary-link.ts`: đọc và ghi số liệu của máy tính trong liên kết chia sẻ, đặt sau dấu `#`, có test. Liên kết `?`
  cũ vẫn đọc được, khi mở trang đổi địa chỉ sang dạng `#`. Sửa số thì phần `#` được bỏ đi.
- Tỷ lệ doanh nghiệp đóng đổi theo kỳ (`employerRates` trong `rules.ts`, NĐ 424/2026). Ở kỳ 2027-01, máy tính ghi thêm số
  từ 01/02/2027.
- `src/scripts/calculator.ts`: xử lý tương tác trên trang. `src/pages/index.astro`: trang chính kèm nội dung SEO.
- Công cụ quyết toán năm ở `src/pages/quyet-toan-thue-tncn-2026.astro`:
  - `src/lib/tax/annual.ts`: phần tính thuần (`settleYear` tính quyết toán, `estimateYear` ước tính cả năm từ lương tháng), có test.
  - `src/lib/settlement-link.ts`: đọc và ghi số liệu trong liên kết chia sẻ, đặt sau dấu `#`, có test. Trang không tự ghi số tiền vào URL.
  - `src/scripts/settlement.ts`: đọc ô nhập, báo lỗi, hiển thị kết quả.
  - Ngày cập nhật là `updatedIso` ngay trong trang, không dùng `UPDATED_TEXT`.
- Dùng chung cho hai công cụ: `src/styles/tool.css` (khung ô nhập và kết quả), `src/scripts/money-input.ts` (định dạng ô tiền),
  `src/scripts/peek.ts` (thanh ghim trên điện thoại). Sửa ba file này thì kiểm tra lại cả hai trang.
- Test giao diện: `src/scripts/calculator.test.ts` và `settlement.test.ts` dựng trang `.astro` thật bằng Container API vào
  happy-dom rồi chạy script của trang (`src/scripts/test-page.ts`).
- Trang hướng dẫn: mỗi trang là một file trong `src/pages/`, dùng `src/layouts/Article.astro` (breadcrumb, FAQ, xem thêm, JSON-LD).
  Danh sách trang ở `src/lib/guides.ts` (thêm trang mới thì thêm vào đây để có trong footer và mục "Xem thêm"):
  bài viết ở `GUIDES`, công cụ ở `TOOLS`.
  Ví dụ, bảng, ngưỡng và các mức giảm trừ, tỷ lệ bảo hiểm được tính từ `src/lib/tax/` lúc build. Một số câu chữ vẫn gõ tay
  (thuế suất 5%–35% trong lời văn, "bỏ mức 15% và 25%", các ví dụ 20 triệu, 150%), nên đổi luật thì phải tìm lại trong `src/pages/`.
  Ngày cập nhật: `UPDATED_ISO`/`UPDATED_TEXT` trong `guides.ts` (các bài hướng dẫn, trang Giới thiệu và trang chủ).
- Ví dụ và bảng của các bài hướng dẫn và trang chủ dùng chung `EXAMPLE_PERIOD` trong `guides.ts` (2027-01); `calcLink` ghi
  `ky` theo đó. Caption "từ tháng 1/2027" và các năm trong tiêu đề còn gõ tay.
- URL và tên file vẫn giữ `2026` là cố ý (đang được lập chỉ mục), không chuyển hướng. Nội dung về quyết toán năm 2026 cũng
  giữ 2026.
- `site` lấy từ biến môi trường `SITE_URL` (mặc định `https://example.com`; build trên Cloudflare Pages sẽ báo lỗi nếu thiếu). `trailingSlash: 'always'`: link nội bộ phải có `/` cuối.
- CSS được nhúng vào HTML (`build.inlineStylesheets: 'always'` trong `astro.config.mjs`),
  nên cache `/_astro/*` trong `public/_headers` chỉ còn áp dụng cho font và JS.
- Thiết kế dùng font Be Vietnam Pro, nền tối mặc định, chuyển sang nền sáng theo hệ điều hành hoặc nút ở đầu trang.
  Nút lưu lựa chọn vào khóa `theme` trong `localStorage`. Script chặn trong `Base.astro` đặt `data-theme` trên `<html>`
  trước khi hiển thị để tránh nháy màu. Token dùng chung ở `src/styles/global.css`, CSS bài viết ở `src/styles/article.css`.
  Ba màu lấy từ tiền polymer vẫn chỉ lương net (xanh lá), bảo hiểm (xanh dương) và thuế (đỏ thẫm), dùng sắc sáng hơn trên nền tối.
  Hướng thiết kế ở `design/ui-direction.md`.
- Thương hiệu "Góc Tính" ở `SITE_NAME` (`src/lib/guides.ts`). Logo B "Ví lương" (ba ngăn tiền và khóa ví)
  vẽ giống nhau ở `public/favicon.svg`, `src/components/SiteBrand.astro` và `design/og-image.svg`. Đổi logo thì sửa cả ba.
  Các phương án cũ ở `design/logo-options/`.
- Ảnh: nguồn ảnh OG ở `design/og-image.svg`, favicon ở `public/favicon.svg`. Sửa xong chạy `scripts/render-images.sh`
  để xuất lại PNG/ICO (cần `rsvg-convert` và ImageMagick). Ảnh OG ghi cứng số liệu ví dụ gross 30tr, đổi luật thì vẽ lại.
- Triển khai: Cloudflare Pages build từ nhánh `main`, các bước ở `docs/deploy-cloudflare.md`. `src/pages/404.astro` là bắt buộc
  (thiếu nó Pages trả trang chủ cho mọi URL sai). Trang có `noindex` thì truyền `noindex` vào `Base.astro`.
- Chạy: `npm run dev` · `npm test` · `npm run check` · `npm run build`. `build` chạy test trước, test hỏng thì không deploy
  được. Có biến `CF_PAGES` mà thiếu `SITE_URL` thì `npm test` cũng báo lỗi.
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

### Giai đoạn 4 — Ra mắt ✅
- [x] **Chủ dự án:** chọn và mua tên miền: **goctinh.io.vn**, thương hiệu **Góc Tính** (đăng ký 16/12/2026, hết hạn 16/12/2027 tại iNET;
      lúc đăng ký đang chờ VNNIC duyệt). Chọn tên rộng thay vì tên có từ khóa để sau này mở rộng sang quyết toán, lương hưu…
- [x] Đổi tên hiển thị trên site thành "Góc Tính" (header có logo, ảnh OG, manifest, og:site_name, JSON-LD WebSite)
- [x] Chuẩn bị cấu hình Cloudflare Pages: `.node-version`, `public/_headers`, trang 404, hướng dẫn từng bước ở `docs/deploy-cloudflare.md`
- [x] Repo GitHub `TriNgoc2077/GocTinh` (public), project Pages `goctinh` build từ `main`, `SITE_URL` đặt cho Production và Preview.
      Đang chạy ở `https://goctinh.pages.dev`
- [x] Gắn tên miền: nameserver đã chuyển sang Cloudflare (`ian`/`love.ns.cloudflare.com`), `goctinh.io.vn` và `www` đã gắn vào Pages,
      Redirect Rule chuyển `www` về tên miền gốc (301, giữ query string)
- [x] HTTPS chạy trên `https://goctinh.io.vn` (chứng chỉ Let's Encrypt mất khoảng 1,5 giờ sau khi gắn tên miền)
- [x] Email Routing: `lienhe@goctinh.io.vn` chuyển tiếp về Gmail của chủ dự án. Đã bỏ MX/SPF/`mail` của OxMail (iNET), giữ DMARC
- [x] Gửi thử một thư tới `lienhe@goctinh.io.vn` (22/12/2026: đã gửi và nhận được)
- [x] Đối chiếu văn bản gốc các nội dung chưa kiểm chứng trên trang hướng dẫn: miễn thuế làm thêm giờ, quy định cũ chỉ miễn phần chênh lệch,
      danh sách người phụ thuộc, câu "tiền làm thêm giờ không tính vào lương đóng BHXH" (chi tiết và mức độ kiểm chứng ở `docs/tax-rules-2026.md`)
- [x] Google Search Console (sitemap gửi 18/12/2026, trạng thái Thành công, 8 trang), Cloudflare Web Analytics (đã có beacon trên site)
- [x] Trang Giới thiệu, Chính sách bảo mật (cần cho AdSense)
- [x] Email liên hệ công khai `lienhe@goctinh.io.vn` (`CONTACT_EMAIL` trong `src/lib/guides.ts`), nhận thư qua Cloudflare Email Routing

### Làm mới giao diện (21/12/2026) ✅
- [x] Chốt hướng thiết kế và chọn logo B "Ví lương" trong ba phương án
- [x] Làm lại đầu trang, nhóm liên kết ở chân trang, thêm nút chuyển sáng/tối và ghi cách lưu lựa chọn trong chính sách bảo mật
- [x] Làm lại máy tính, bảng kết quả, FAQ và thanh ghim trên điện thoại
- [x] Cập nhật giao diện năm bài hướng dẫn, trang Giới thiệu, Chính sách bảo mật và 404
- [x] Thay logo trên site, xuất lại favicon, biểu tượng ứng dụng và ảnh chia sẻ
- [x] Kiểm tra bản build ở 390 px và đo Lighthouse trên trang chủ, Biểu thuế TNCN 2026 và Giới thiệu

### Sau khi ra mắt
- [ ] Đăng ký AdSense khi đã có nội dung và một ít traffic. Trước khi bật: thêm mục Quảng cáo vào chính sách bảo mật (có sẵn ghi chú TODO trong `chinh-sach-bao-mat.astro`)
- [x] Công cụ quyết toán thuế cả năm (`/quyet-toan-thue-tncn-2026/`, xong 22/12/2026)
- [x] Trang hướng dẫn hoàn thuế TNCN (`/hoan-thue-tncn/`, viết xong 24/12/2026)
- [ ] Bổ sung các bước nộp quyết toán, hoàn thuế online cho kỳ 2026 vào trang hoàn thuế khi cổng mở; đọc NĐ 102/2021 và bản Công báo
      của Luật 108/2025 Điều 15 (mốc 10 năm)
- [ ] Công cụ tính lương hưu (dùng lại phần tính bảo hiểm), trang lịch trả và mức tăng lương hưu
- [x] Máy tính lương có kỳ "Từ tháng 1/2027" với lương tối thiểu vùng theo NĐ 399/2026 (22/12/2026)
- [ ] Theo dõi lương cơ sở 2027 (tra 23/12/2026: chưa có văn bản đổi mức; theo Tuổi Trẻ, đề án cải cách tiền lương dự kiến
      trình Trung ương tháng 3/2027)
- [x] Nghị định 253/2026 và Thông tư 87/2026 hướng dẫn Luật 109 đã ra; giảm trừ y tế 23tr/năm, giáo dục 24tr/năm, bảo hiểm
      hưu trí bổ sung đã có trong công cụ quyết toán năm
- [x] Chuyển tiêu đề và nội dung sang 2027, ví dụ tính theo kỳ 1/2027, sửa gợi ý "Vùng I" theo phụ lục NĐ 399/2026 (22/12/2026)
- [x] Tỷ lệ doanh nghiệp đóng 21,3% từ 01/02/2027 đến hết 2027 theo NĐ 424/2026 (22/12/2026)
- [ ] Theo dõi dự thảo nâng BHYT 4,5% lên 5,1% (chưa áp dụng): theo dự thảo, một số nhóm từ 01/7/2027, người làm theo hợp
      đồng lao động từ 01/7/2028. Ban hành đúng như vậy thì máy tính phải phân biệt hai nhóm
- [ ] Theo dõi thông báo chính thức về lịch nghỉ lễ 30/4/2027 để sửa hạn quyết toán "dự kiến 4/5/2027" (bài trên cổng
      Chính phủ khớp mốc này, chưa thấy thông báo của Bộ Nội vụ)
- [x] Máy tính lương: `?luong=` từng bị gửi kèm trong header `Referer` khi trình duyệt tải lại favicon hoặc khi bấm sang
      trang khác. Đã đổi `Referrer-Policy` sang `strict-origin` trong `public/_headers`
- [x] Sau khi deploy: kiểm tra trên site thật là `Referer` không còn chứa `luong=` (22/12/2026, Chrome: 0/30 yêu cầu)
- [x] Rút gọn chữ trên toàn site, giữ nguyên phần SEO (22/12/2026, quy tắc ở `docs/superpowers/plans/2026-12-22-rut-gon-chu.md`)
- [x] Chuyển số liệu của máy tính lương ra sau dấu `#` (23/12/2026): liên kết mới và tải lại trang
      không gửi số lên máy chủ. Liên kết `?luong=` cũ vẫn đọc được, nhưng mỗi lần mở liên kết cũ vẫn gửi số lên máy chủ
- [x] Test chạy trước mỗi lần build, test giao diện cho hai công cụ, Astro 7.5.3, README (23/12/2026)
- [x] Đối chiếu nguyên văn NĐ 424/2026, TT 87/2026, NĐ 158/2025 Điều 7, TT 111/2013 Điều 3 khoản 1 điểm i và căn cứ mức giảm trừ, lương,
      tỷ lệ bảo hiểm (23/12/2026)
- [ ] Đọc Luật số 33/2026/QH16 khi văn bản được đăng (hiệu lực 01/01/2027; theo giới thiệu của Bộ Tài chính, phần thuế TNCN
      liên quan thu nhập từ kinh doanh)
- [x] Sau khi deploy: kiểm tra trên site thật với liên kết `#` và liên kết `?luong=` cũ (23/12/2026, Chrome): `Referer` và 14 báo
      cáo của beacon Cloudflare không chứa số lương. Chỉ yêu cầu mở trang của liên kết cũ có số
- [ ] Sau 01/01/2027: xem trang đã mặc định chọn kỳ 2027 chưa
- [ ] Thử trên điện thoại thật và Safari thật
- [ ] `npm audit` còn 5 cảnh báo trong chuỗi `svgo` của Astro (chỉ dùng lúc build): chờ Astro cập nhật, không dùng `--force`
- [x] Câu FAQ làm thêm giờ "nên không thuộc các khoản này" chắc hơn nội dung NĐ 158/2025 Điều 7 (điều này không nhắc tên tiền
      làm thêm giờ): chủ dự án quyết định **giữ nguyên** (23/12/2026)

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
- **15/12/2026 (buổi 6):** Giai đoạn 4: đối chiếu văn bản gốc và thêm hai trang thông tin. Đọc nguyên văn Luật 109 và Nghị định 253/2026 trên Công báo.
  Nghị định chỉ miễn tiền làm thêm giờ trong giới hạn luật lao động, phần vượt vẫn tính thuế; đã sửa mọi chỗ ghi "miễn hoàn toàn".
  Trang giảm trừ gia cảnh viết lại danh sách người phụ thuộc theo Nghị định 253 (ngưỡng 3 triệu theo TT 87/2026), sửa câu sai
  "chỉ được giảm trừ cho tháng đã đăng ký", thay mục "chờ nghị định" bằng giảm trừ y tế/giáo dục. Máy tính ghi chú khi so sánh
  luật cũ có tiền tăng ca. Thêm trang Giới thiệu, Chính sách bảo mật (nói rõ số lương nằm trên URL), link ở footer.
  Chưa đọc nguyên văn TT 111/2013, TT 87/2026, NĐ 158/2025 (dùng tóm tắt). Đã commit. Buổi sau: chờ tên miền và email liên hệ.
- **16/12/2026:** Chọn tên miền goctinh.io.vn và thương hiệu "Góc Tính" (đã đăng ký, chờ VNNIC duyệt). Lý do: tên miền có từ khóa
  không còn giúp SEO nhiều, cần tên đủ rộng cho các công cụ sau. Đổi tên hiển thị sang "Góc Tính": logo mới (ba góc lồng nhau), thanh đầu trang có logo ở mọi trang, ảnh OG có
  thương hiệu và tên miền, manifest, og:site_name, JSON-LD WebSite. Buổi sau: đưa lên Cloudflare Pages khi VNNIC duyệt xong tên miền.
- **16/12/2026 (buổi 2):** Điền email liên hệ `lienhe@goctinh.io.vn`. Chuẩn bị triển khai Cloudflare Pages: `.node-version` (Node 24),
  `public/_headers` (header bảo mật, cache lâu cho `/_astro/*`), trang 404 có `noindex` (thêm prop `noindex` cho `Base.astro`),
  hướng dẫn `docs/deploy-cloudflare.md` (repo GitHub riêng tư là đủ, gắn tên miền, Email Routing, Search Console). Buổi sau:
  chủ dự án push lên GitHub và tạo project Pages, rồi gắn tên miền khi VNNIC duyệt.
- **17/12/2026:** Push lên GitHub, tạo project Cloudflare Pages `goctinh` (bản đầu đã chạy ở goctinh.pages.dev: canonical, robots, 404, header đúng).
  Thêm goctinh.io.vn vào Cloudflare gói Free. DNS cũ ở iNET có MX/SPF/DMARC của oxmail.vn (đã chép sang Cloudflare).
  Buổi sau: chủ dự án đăng nhập iNET đổi nameserver, rồi gắn tên miền vào Pages, chuyển www, xử lý email.
- **17/12/2026 (buổi 2):** Đổi nameserver ở iNET (phải xác thực lại tài khoản iNET), registry .vn cập nhật sau khoảng 10 phút.
  Gắn `goctinh.io.vn` và `www` vào Pages, tạo Redirect Rule www → gốc (mẫu của Cloudflare **không** tick "Preserve query string", phải tick tay).
  Bật Email Routing: xóa MX/SPF/CNAME `mail` của OxMail, thêm bản ghi của Cloudflare, quy tắc `lienhe@` → Gmail (đã xác minh).
  HTTPS chạy lúc 16:27: trang chủ 200, URL sai 404 có noindex, www → gốc giữ `?luong=`, canonical/sitemap/og:image đúng tên miền.
  Cloudflare bật sẵn Email Obfuscation nên email trên trang được mã hóa trong HTML (cần JavaScript để hiện).
  Buổi sau: gửi thử email, rồi Search Console và Web Analytics.
- **21/12/2026:** Làm mới giao diện máy tính và các trang bài viết, nhóm lại liên kết ở chân trang, thêm nút sáng/tối và thay logo
  "Ví lương". Nhúng CSS vào HTML và giữ ổn định chiều rộng bài viết khi tải font. Lighthouse 100/100/100/100 trên cả 3 trang, cả
  điện thoại lẫn máy tính. Đã commit và push 22/12.
- **22/12/2026:** Kiểm tra bản đang chạy: 8 trang trả 200, giao diện mới đã lên site, email `lienhe@` nhận được thư, sitemap đã được Google đọc
  thành công (lần cuối 21/12). Xong giai đoạn 4. Buổi sau: chọn việc trong mục "Sau khi ra mắt".
- **22/12/2026 (buổi 2):** Làm công cụ quyết toán thuế TNCN 2026: tính số được hoàn hoặc phải nộp thêm, ước tính từ lương tháng, so sánh
  gộp hay để riêng thu nhập phụ, tự quyết toán hay ủy quyền. Đọc nguyên văn Nghị định 252 và 253/2026, thêm mục 7 vào `tax-rules-2026.md`.
  Bên dưới công cụ có bài viết và FAQ, liên kết từ trang chủ, footer, "Xem thêm" và hai bài hướng dẫn. Sửa chính sách bảo mật: trước đó
  ghi "không dùng công cụ thống kê" trong khi Cloudflare Web Analytics đang chạy, và ghi việc gõ số không tạo yêu cầu nào trong khi
  Chrome tải lại favicon kèm địa chỉ có số lương; đã chặn bằng `Referrer-Policy: strict-origin`. 149 test. Lighthouse trang mới và trang chủ: 100 cả bốn mục trên máy tính;
  trên điện thoại hiệu năng 99–100, ba mục còn lại 100. Đã commit và push lên `main`. Đã yêu cầu Google lập chỉ mục trang mới.
  Buổi sau: xem trang đã được lập chỉ mục chưa, thử trên điện thoại thật, Safari và Firefox.
- **22/12/2026 (buổi 3):** Thêm kỳ lương 2027 theo Nghị định 399/2026 (lương tối thiểu vùng mới, hiệu lực 01/01/2027); lương cơ sở giữ
  2.530.000 vì chưa thấy quyết định mới. Trang mặc định chọn kỳ 2027 từ 01/01/2027 giờ Việt Nam; liên kết mới luôn ghi `ky`.
  Chưa đọc phụ lục địa bàn từng vùng. Công cụ quyết toán và các bài hướng dẫn giữ nguyên. 171 test. Đã thử trên Chrome
  (link cũ, đổi kỳ, mốc giao thừa). Đã commit và push lên `main`. Buổi sau: sau 01/01/2027 xem trang mặc định đã sang kỳ 2027 chưa,
  cân nhắc tiêu đề trang chủ (vẫn ghi 2026) và đối chiếu phụ lục địa bàn với gợi ý "Vùng I".
- **22/12/2026 (buổi 4):** Rút gọn chữ trên mọi trang. Giữ nguyên title, description, tiêu đề, FAQ, đoạn mở đầu bài hướng dẫn, bảng, căn cứ
  pháp luật và liên kết nội bộ (đã so bản build trước và sau). Chi tiết ít gặp chuyển vào khối thu gọn. Ngày cập nhật các bài giữ nguyên
  vì không rà soát lại luật. Đã commit, chưa push. Sửa lỗi có sẵn: trang
  "Thuế TNCN 2026 tính như thế nào" ghi giảm trừ "16 triệu" và "6 triệu" do làm tròn, nay là 15,5 và 6,2 (cả trong meta description).
- **22/12/2026 (buổi 5):** Chuyển tiêu đề, nội dung, ví dụ và ảnh chia sẻ sang 2027 (ghi rõ quy định thuế áp dụng từ kỳ tính
  thuế 2026). Sửa gợi ý "Vùng I" theo phụ lục NĐ 399/2026. Thêm mức doanh nghiệp đóng theo NĐ 424/2026. Liên kết trong bài
  hướng dẫn ghi `ky=2027-01`. Đối chiếu các bài với `tax-rules-2026.md` (một số ý chưa có trong file này nên chưa đối chiếu lại),
  ngày cập nhật là 22/12/2026. Đã commit và push lên `main` cùng phần rút gọn chữ của buổi 4.
  Buổi sau: theo dõi đề xuất BHYT, đọc nguyên văn NĐ 424/2026.
- **23/12/2026:** Đợt 9 việc, đã commit và push lên `main`. Chuyển liên kết của máy tính sang dấu `#` (vẫn đọc `?luong=` cũ),
  sửa chính sách bảo mật cho khớp. `npm run build` chạy test trước. Cập nhật Astro 7.5.3. Thêm test giao diện cho hai công cụ.
  Đối chiếu văn bản gốc (NĐ 424/2026, TT 87/2026, NĐ 158/2025 Điều 7, TT 111/2013 Điều 3 khoản 1 điểm i, căn cứ giảm trừ, lương, bảo hiểm) và ghi
  tin luật mới đến 23/12; không con số nào trong máy tính phải đổi. Thử trên Chromium, WebKit trên Linux (không phải Safari)
  và Firefox ở khung 390 và 1280 px (không phải điện thoại thật); mục không đạt là `Referer` khi chạy `preview` (không có
  `_headers`) và cảnh báo preload của WebKit. Sửa phím Delete trước dấu chấm hàng nghìn không xóa được và kết quả lệch với ô
  nhập sau khi bấm Back. Viết README.
  Buổi sau: xem các mục chưa tick ở "Sau khi ra mắt".
- **24/12/2026:** Xem Search Console (17–22/12): 0 lượt nhấp, 6 lượt hiển thị, vị trí trung bình 89,5; trang quyết toán đã được lập chỉ mục.
  Tra Google Trends cho mùa quyết toán, chọn bài "Hoàn thuế TNCN" viết trước, dàn ý ở `docs/dan-y-hoan-thue-tncn.md`.
  Đọc nguyên văn NĐ 252/2026, TT 89/2026 (phần hoàn thuế) và NĐ 125/2020 Điều 9, ghi vào `tax-rules-2026.md`. Viết trang `/hoan-thue-tncn/`
  (một subagent viết, một subagent khác review), đã commit và push lên `main`. Buổi sau: xin lập chỉ mục trang mới sau khi deploy.
