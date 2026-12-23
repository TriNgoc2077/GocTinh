# Đợt hoàn thiện 9 việc: kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development.

**Goal:** Đưa số lương ra khỏi phần URL gửi lên máy chủ, chặn deploy khi test hỏng, có test giao diện, đối chiếu lại nguồn luật và dọn dẹp dự án.

**Architecture:** Site Astro tĩnh. Phần thuần nằm ở `src/lib/`, phần gắn với DOM ở `src/scripts/`. Đọc `docs/ROADMAP.md` (mục Kiến trúc) trước khi làm.

**Spec:** các quyết định của chủ dự án ngày 22/12/2026, ghi đủ trong Global Constraints và từng task dưới đây.

## Global Constraints

- Chữ hiển thị cho người dùng và tài liệu: tiếng Việt tự nhiên, xưng "bạn", ngắn gọn, không dùng dấu gạch ngang dài. Code, tên biến, chú thích trong code: tiếng Anh, theo kiểu sẵn có.
- `docs/tax-rules-2026.md` là nguồn sự thật cho số liệu luật. Đổi con số nào thì sửa cả file đó, `src/lib/tax/rules.ts` và thêm test.
- Giữ nguyên URL các trang, title, description, h1 đến h3, JSON-LD, FAQ, trừ khi con số luật trong đó sai.
- Site tĩnh, không thêm dependency chạy trên trình duyệt. Thêm devDependency chỉ khi task cho phép.
- Không chạy `npm audit fix --force`.
- Trước khi commit: `npm test`, `npm run check`, `npm run build` đều đạt. Mỗi task một commit trên nhánh `dot-9-viec`, message tiếng Anh dạng mệnh lệnh, kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Không push.
- Không gửi tên, email của chủ dự án hay số liệu của dự án ra dịch vụ ngoài. Không vượt CAPTCHA hay bước chống bot.
- Ngoài phạm vi: công cụ lương hưu, mục Quảng cáo AdSense (giữ nguyên ghi chú TODO trong `chinh-sach-bao-mat.astro`).

---

### Task 1: Chuyển liên kết máy tính lương sang sau dấu `#`

**Files:**
- Create: `src/lib/salary-link.ts`, `src/lib/salary-link.test.ts`
- Modify: `src/scripts/calculator.ts`, `src/pages/index.astro`, `src/lib/guides.ts`, `src/lib/guides.test.ts`, `public/_headers` (chỉ chú thích), `src/styles/tool.css` nếu cần

**Hành vi bắt buộc:** (cùng cách làm với `src/scripts/settlement.ts` và `src/lib/settlement-link.ts`, đọc hai file đó trước)
1. Gõ hay đổi ô nhập không bao giờ ghi số liệu vào URL. Mở trang chủ không có dữ liệu thì URL giữ nguyên.
2. Bấm "Sao chép liên kết" tạo `<origin>/#luong=30000000&ky=2027-01...`. Giữ các khóa đang có: `chieu=net`, `luong`, `npt`, `vung`, `ky`, `bh`, `ot`, `khongbh=1`; luôn ghi `ky`; bỏ các khóa mang giá trị mặc định như hiện nay. Không chép được thì hiện liên kết trong ô `#link-fallback` như trang quyết toán.
3. Mở liên kết `#luong=...`: điền đủ các ô, mở "Tùy chỉnh thêm" khi có `bh`, `ot` hoặc `khongbh`. Neo thường như `#calculator` không bị coi là dữ liệu. Có xử lý `hashchange`: liên kết mới đặt lại toàn bộ form rồi mới điền.
4. Liên kết cũ `?luong=...` vẫn đọc được với ý nghĩa cũ: có `luong` mà không có `ky` hợp lệ thì là kỳ `2026-07` (dùng `resolveSalaryPeriod`). Đọc xong, dùng `history.replaceState` chuyển sang dạng `#` tương đương (có `ky`), bỏ các khóa của máy tính khỏi phần `?` và giữ khóa khác như `utm_source`. Có cả hai thì phần `#` thắng.
5. Đang có dữ liệu sau `#` mà người dùng sửa ô nào thì xóa phần `#` đó, vì nó không còn khớp.
6. Giá trị hỏng hoặc sửa tay không làm trang lỗi; số người phụ thuộc kẹp trong 0 đến 20.
7. `calcLink` trong `guides.ts` trả về `/#luong=...&ky=2027-01`, dùng chung hàm mã hóa với máy tính. Không còn nơi nào trong `src/` sinh ra `?luong=`.
8. Trong `index.astro`, thêm dòng gợi ý dưới nút sao chép: "Ai có liên kết đều xem được số liệu bạn đã nhập." và nối bằng `aria-describedby`.
9. `Referrer-Policy: strict-origin` giữ nguyên; sửa chú thích cho đúng: liên kết `?luong=` cũ vẫn còn lưu hành.

**Test (viết trước, TDD):** mã hóa/giải mã đi về đủ mọi khóa; bỏ giá trị mặc định; `ky` luôn có; liên kết cũ không có `ky` ra `2026-07`; giá trị hỏng; phân biệt neo thường với dữ liệu; tách khóa máy tính khỏi `utm_source`; `calcLink`.

### Task 2: Sửa chính sách bảo mật theo cách mới

**Files:** Modify: `src/pages/chinh-sach-bao-mat.astro`

- Viết lại `description`, đoạn `.answer` và mục "Máy tính lương Gross ↔ Net" cho khớp hành vi ở Task 1 (đọc `src/scripts/calculator.ts` để kiểm chứng từng câu): nhập số không ghi vào địa chỉ trang; chỉ khi bấm sao chép, số nằm trong liên kết sau dấu `#`, trình duyệt không gửi phần này lên máy chủ; ai có liên kết đều xem được.
- Nói rõ ngoại lệ: liên kết cũ dạng `?luong=` vẫn mở được, khi mở thì máy chủ nhận các số trong đó một lần, sau đó trang tự đổi địa chỉ sang dạng `#`.
- Rà các câu khác nhắc tới dấu `?` hoặc việc đổi số ở máy tính lương gây báo cáo thống kê: chỉ giữ câu còn đúng, không khẳng định điều chưa kiểm chứng.
- Hai công cụ nay giống nhau thì gộp phần chung cho gọn. Đổi `updatedIso` thành `2026-12-23`. Giữ TODO AdSense. Task này được phép đổi `description` và h3 của trang này.

### Task 3: Chạy test trước mỗi lần build

**Files:** Modify: `package.json`, `docs/deploy-cloudflare.md`

- `"build": "vitest run && astro build"`. Cloudflare vẫn dùng Build command `npm run build`, không phải sửa trên dashboard.
- Chứng minh bằng thực nghiệm: tạm làm hỏng một test, `npm run build` phải thoát khác 0 và không build; rồi hoàn nguyên. Ghi output vào report.
- Ghi một câu trong `docs/deploy-cloudflare.md` là test hỏng thì bản build dừng, site giữ bản cũ.

### Task 4: Cập nhật Astro

**Files:** Modify: `package.json`, `package-lock.json`

- Nâng `astro` lên 7.5.3 (bản vá). Giữ TypeScript 6 (`@astrojs/check` quyết định bản hỗ trợ), không nâng major nào.
- Chạy `npm audit`. Nếu `npm audit fix` không `--force` giải quyết được mà không đổi major thì áp dụng; nếu không thì để nguyên và ghi vào report: gói nào, vì sao, có ảnh hưởng tới site tĩnh hay không.
- So `dist/` trước và sau khi nâng cấp (build cùng `SITE_URL=https://goctinh.io.vn`): khác biệt ngoài hash tên file phải giải thích được.

### Task 5: Test giao diện công cụ quyết toán

**Files:**
- Create: `src/scripts/settlement.test.ts`, `src/scripts/calculator.test.ts`, `vitest.config.ts`, và một file hỗ trợ dùng chung nếu cần
- Modify: `package.json`, `package-lock.json` (cho phép thêm devDependency `happy-dom` hoặc `jsdom`)

- Dùng HTML thật của trang, không chép tay markup: render trang `.astro` bằng Astro Container API với `getViteConfig` từ `astro/config`, đưa vào DOM giả lập rồi mới import script. Các test thuần hiện có vẫn chạy môi trường node.
- `settlement.test.ts` kiểm tra điều người dùng thấy: chưa nhập; nhập 420.000.000 / 40.000.000 / 12.000.000 với 1 người phụ thuộc ra được hoàn, số tiền tính độc lập và ghi cứng trong test; trường hợp phải nộp thêm; số liệu lỗi (số người phụ thuộc không hợp lệ, bảo hiểm lớn hơn thu nhập nếu script có chặn); ước tính từ lương tháng rồi khôi phục; bấm sao chép (clipboard giả) rồi mở lại liên kết ra cùng kết quả; clipboard lỗi thì hiện ô dự phòng; sửa số sau khi mở liên kết thì `#` bị xóa.
- `calculator.test.ts` kiểm tra phần nối dây của Task 1: gõ không đổi URL; mở `#...`; mở `?luong=...&utm_source=zalo` cũ được chuyển sang `#` và giữ `utm_source`; sửa ô thì xóa `#`; sao chép; gross 30.000.000 kỳ 2027-01 ra net 26.215.000 đ.
- Test nào lộ lỗi thật trong script thì sửa script và nêu trong report. Output test sạch, không cảnh báo.

### Task 6: Đối chiếu nguyên văn văn bản luật

**Files:** Modify: `docs/tax-rules-2026.md`; chỉ khi có sai lệch rõ ràng: `src/lib/tax/rules.ts`, test, các trang liên quan

- Tìm bản gốc trên nguồn chính thức (Công báo `congbao.chinhphu.vn`, `vanban.chinhphu.vn`, `chinhphu.vn`, trang của bộ ban hành) và đọc nguyên văn: NĐ 424/2026/NĐ-CP (mức đóng quỹ TNLĐ-BNN: tỷ lệ, mốc thời gian, hiệu lực); NĐ 158/2025/NĐ-CP Điều 7 (lương đóng BHXH, có nói tới tiền làm thêm giờ không); Thông tư 87/2026/TT-BTC (người phụ thuộc, 3 triệu/tháng); Thông tư 111/2013/TT-BTC (miễn thuế phần chênh lệch làm thêm giờ, điểm i khoản 1 Điều 3).
- Với từng văn bản, ghi vào `tax-rules-2026.md`: đã đọc nguyên văn hay chưa, điều khoản cụ thể, liên kết nguồn; gỡ dấu ⚠️ và câu "chưa đọc" chỉ khi đã thực sự đọc. Không đọc được thì giữ nguyên trạng thái và ghi đã thử nguồn nào.
- Văn bản chính thức nói rõ mà site sai: sửa tài liệu, code, test, bài viết. Chỗ cần diễn giải: không đổi site, ghi ⚠️ kèm trích ý điều khoản và nêu trong report để chủ dự án quyết.
- Trích dẫn nguyên văn ngắn. PDF tải về để trong thư mục tạm ngoài repo.

### Task 7: Tra tin mới về luật

**Files:** Modify: `docs/tax-rules-2026.md`; chỉ khi đã có văn bản ban hành: `rules.ts`, test, trang liên quan

- Tra tính đến 23/12/2026: lương cơ sở 2027; đề xuất BHYT 5,1%; lịch nghỉ lễ 30/4 và 1/5/2027 (ảnh hưởng hạn quyết toán "dự kiến 4/5/2027" trong `quyet-toan-thue-tncn-2026.astro` và `tax-rules-2026.md`); có văn bản nào sửa Luật 109, NĐ 253, NĐ 252 không.
- Mỗi mục ghi: tình trạng, ngày tra, nguồn. Đã ban hành thì cập nhật code và nội dung; dự thảo hay tin báo thì chỉ ghi tài liệu. Lịch nghỉ đã có thông báo chính thức thì bỏ chữ "dự kiến" và sửa ngày nếu khác.

### Task 8: Thử trên Firefox, WebKit và khổ điện thoại

**Files:** Modify: chỉ các file có lỗi thật; test hồi quy đi kèm nếu test được

- Build rồi chạy bản preview. Script tự động đặt trong thư mục tạm ngoài repo, không thêm dependency vào repo. WebKit và Chromium của Playwright đã có trong `~/.cache/ms-playwright`; Firefox dùng bản hệ thống `/usr/bin/firefox` (ví dụ `puppeteer-core` qua WebDriver BiDi), không tải thêm trình duyệt.
- Kiểm tra trang chủ và trang quyết toán ở 390×844 và 1280×800 trên Firefox, WebKit, Chromium: nhập số và kết quả đúng; định dạng ô tiền và vị trí con trỏ khi sửa giữa số; sao chép và mở lại liên kết; liên kết `?luong=` cũ; gõ không làm đổi URL; thanh ghim trên điện thoại hiện, ẩn đúng; nút sáng/tối; không tràn ngang; không lỗi console. Mở thêm mỗi trang còn lại một lần để xem lỗi console và tràn ngang.
- Dùng yêu cầu mạng để xác nhận: sau khi nhập số, tải lại trang và chuyển trang, không yêu cầu nào chứa số lương.
- Chụp ảnh vào thư mục tạm và tự xem. Có lỗi thì sửa; không có thì không commit và nói rõ. Ghi bảng kết quả theo trình duyệt vào report. WebKit của Playwright trên Linux không phải Safari thật, phải nói đúng như vậy.

### Task 9: README và ROADMAP

**Files:** Modify: `README.md`, `docs/ROADMAP.md`

- README tiếng Việt, ngắn: dự án là gì (goctinh.io.vn), hai công cụ, yêu cầu Node (theo `package.json` và `.node-version`), cách cài và chạy, các lệnh, cấu trúc thư mục, nguyên tắc sửa quy định luật, tài liệu liên quan, lưu ý kết quả chỉ để tham khảo. Không thêm giấy phép.
- ROADMAP: sửa mục Kiến trúc cho khớp (liên kết sau `#`, `salary-link.ts`, test giao diện, build chạy test trước); tick các việc đã xong trong "Sau khi ra mắt"; cập nhật các mục theo dõi; thêm một mục Nhật ký ngày 23/12/2026 tóm tắt cả đợt, chỉ ghi điều có thật trong các commit và report.

## Nghiệm thu cả đợt

- `npm test`, `npm run check`, `SITE_URL=https://goctinh.io.vn npm run build` đều đạt.
- `grep -rn '?luong=' dist` chỉ còn trong trang chính sách bảo mật.
