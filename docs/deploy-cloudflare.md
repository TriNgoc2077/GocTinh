# Đưa site lên Cloudflare Pages

Site là HTML tĩnh (`dist/`), không có backend. Cloudflare Pages build lại mỗi khi push lên nhánh `main`.
`npm run build` chạy test trước: nếu có test hỏng thì bản build dừng và site vẫn giữ bản cũ.

Các file trong repo phục vụ việc triển khai:

- `.node-version`: Cloudflare dùng Node 24 để build (khớp `engines` trong `package.json`).
- `public/_headers`: header bảo mật cho mọi trang, cache 1 năm cho `/_astro/*` (tên file có mã băm nên không bao giờ đổi).
  `Referrer-Policy: strict-origin` chỉ gửi tên miền trong header `Referer`. Liên kết chia sẻ nay đặt số liệu sau dấu `#`, nhưng
  dạng cũ `?luong=...` vẫn đang lưu hành và header này giữ cho số trong đó không lọt qua `Referer`.
- `src/pages/404.astro`: thành `404.html`. **Đừng xóa**: thiếu file này, Cloudflare Pages coi site là SPA và trả trang chủ
  với mã 200 cho mọi URL sai, Google sẽ ghi nhận hàng loạt trang trùng lặp.
- `astro.config.mjs`: build trên Cloudflare (biến `CF_PAGES`) sẽ báo lỗi nếu thiếu `SITE_URL`.

## 1. Đưa code lên GitHub (repo riêng tư là đủ)

Cloudflare Pages đọc được repo **private**, không cần để public. Trên github.com tạo repo mới, chọn *Private*, không tạo README. Rồi:

```bash
git remote add origin git@github.com:<tài-khoản>/goctinh.git
git push -u origin main
```

## 2. Tạo project Pages

Dashboard Cloudflare → **Workers & Pages** → **Create** → tab **Pages** → **Connect to Git** → cấp quyền cho Cloudflare
đọc đúng repo đó (chọn *Only select repositories*).

| Mục | Giá trị |
| --- | --- |
| Project name | `goctinh` (thành `goctinh.pages.dev`) |
| Production branch | `main` |
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | để trống |
| Environment variables | `SITE_URL` = `https://goctinh.io.vn` |

`SITE_URL` phải có ở **cả Production lẫn Preview** (Settings → Variables and Secrets), vì build preview cũng chạy trên
Cloudflare và sẽ báo lỗi nếu thiếu. Không có dấu `/` ở cuối. Bấm **Save and Deploy**.

Kiểm tra trên `https://goctinh.pages.dev`:

- Xem mã nguồn trang chủ: `<link rel="canonical" href="https://goctinh.io.vn/">`.
- `/robots.txt` và `/sitemap-index.xml` trỏ về `goctinh.io.vn`.
- Một URL bịa, ví dụ `/abc/`, ra trang "Không tìm thấy trang".

Bản preview (mỗi nhánh khác `main`) được Cloudflare tự gắn `X-Robots-Tag: noindex`, không lo bị Google index.

## 3. Gắn tên miền (sau khi VNNIC duyệt)

Tên miền gốc (`goctinh.io.vn`, không có `www`) chỉ gắn vào Pages được khi DNS của tên miền do Cloudflare quản lý.

1. Dashboard Cloudflare → **Add a domain** → `goctinh.io.vn` → gói **Free**. Cloudflare đưa ra hai nameserver.
2. Vào trang quản lý tên miền ở iNET, đổi nameserver sang hai nameserver đó. Chờ Cloudflare báo *Active* (vài phút tới vài giờ).
3. Project Pages → **Custom domains** → **Set up a custom domain** → `goctinh.io.vn`. Làm thêm lần nữa với `www.goctinh.io.vn`.
4. Chuyển `www` về tên miền gốc để Google chỉ thấy một bản: **Rules** → **Redirect Rules** → mẫu *Redirect from WWW to root*
   (301). Mẫu này **không** tick sẵn *Preserve query string*: phải tick, nếu không link chia sẻ kiểu cũ `?luong=...` qua `www` sẽ mất số.
5. Tùy chọn: chuyển `goctinh.pages.dev` về `goctinh.io.vn` bằng **Bulk Redirects**. Không bắt buộc vì canonical đã trỏ về tên miền thật.

## 4. Email lienhe@goctinh.io.vn

Tên miền mua ở iNET có sẵn bản ghi email của OxMail (MX `gw.oxmail.vn`, SPF `_spf.oxmail.vn`, CNAME `mail`). Email Routing
không chạy cùng MX khác, nên phải xóa ba bản ghi đó trong DNS trước (đã làm 17/12/2026, giữ lại DMARC).

Sau khi tên miền đã ở Cloudflare: **Email** → **Email Routing** → bật, Cloudflare tự thêm bản ghi MX. Tạo địa chỉ
`lienhe` chuyển tiếp tới email cá nhân và bấm link xác nhận Cloudflare gửi tới hộp thư đó. Miễn phí, chỉ nhận thư.
Muốn trả lời bằng chính địa chỉ này thì phải cấu hình thêm "Send mail as" trong Gmail qua một dịch vụ SMTP.

Gửi thử một thư tới `lienhe@goctinh.io.vn` trước khi đăng ký AdSense.

## 5. Sau khi chạy trên tên miền thật

- **Google Search Console**: thêm property kiểu *Domain* cho `goctinh.io.vn` (xác minh bằng bản ghi TXT trong DNS Cloudflare),
  rồi gửi `https://goctinh.io.vn/sitemap-index.xml`.
- **Cloudflare Web Analytics**: project Pages → **Metrics** → bật Web Analytics (không cookie). Đã bật, và được mô tả ở mục
  "Cookie và thống kê" trong `src/pages/chinh-sach-bao-mat.astro`. Đổi công cụ thống kê thì sửa mục đó và đổi ngày cập nhật.
