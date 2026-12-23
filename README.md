# Góc Tính

Website [goctinh.io.vn](https://goctinh.io.vn): công cụ tính lương và thuế thu nhập cá nhân cho người làm công ăn lương ở Việt Nam.
Site tĩnh viết bằng Astro và TypeScript, không có backend, mọi phép tính chạy trên trình duyệt.

## Hai công cụ

- **Máy tính lương Gross ↔ Net** (trang chủ): thuế TNCN, bảo hiểm bắt buộc, so sánh với luật cũ, chi phí doanh nghiệp.
- **Quyết toán thuế TNCN 2026** (`/quyet-toan-thue-tncn-2026/`): ước tính số được hoàn hoặc phải nộp thêm cho cả năm.

Liên kết chia sẻ đặt số liệu sau dấu `#`, phần này trình duyệt không gửi lên máy chủ. Liên kết cũ dạng `?luong=` vẫn đọc được,
nhưng mỗi lần mở liên kết đó, số trong liên kết vẫn được gửi lên máy chủ.

## Cài và chạy

Cần Node từ 22.23.4 (`engines` trong `package.json`). Bản build trên Cloudflare dùng Node 24 (`.node-version`).

```sh
npm install
npm run dev
```

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Chạy bản phát triển ở `localhost:4321` |
| `npm test` | Chạy test một lần |
| `npm run test:watch` | Chạy test và theo dõi thay đổi |
| `npm run check` | Kiểm tra kiểu |
| `npm run build` | Chạy test rồi build ra `dist/`, test hỏng thì dừng |
| `npm run preview` | Xem bản đã build (không áp dụng `public/_headers`) |

Khi build trên Cloudflare Pages (có biến `CF_PAGES`) phải đặt `SITE_URL`, thiếu thì cả build lẫn test đều báo lỗi.
`scripts/render-images.sh` xuất lại ảnh chia sẻ và favicon (cần `rsvg-convert` và ImageMagick).

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
| --- | --- |
| `src/pages/` | Các trang: hai công cụ, bài hướng dẫn, Giới thiệu, Chính sách bảo mật, 404 |
| `src/lib/` | Phần thuần: định dạng, kỳ lương, liên kết chia sẻ, danh sách bài |
| `src/lib/tax/` | Quy định và phép tính thuế |
| `src/scripts/` | Phần gắn với giao diện và test giao diện |
| `src/components/`, `src/layouts/`, `src/styles/` | Thành phần, bố cục và CSS dùng chung |
| `public/` | Tệp tĩnh và header cho Cloudflare Pages |
| `design/` | Hướng thiết kế, logo, ảnh chia sẻ gốc |
| `docs/` | Tài liệu |

## Sửa quy định luật

`docs/tax-rules-2026.md` là nguồn sự thật cho mọi con số luật. Khi đổi một con số:

1. Sửa file này, ghi căn cứ.
2. Sửa `src/lib/tax/rules.ts`.
3. Thêm test cho con số mới.
4. Tìm trong `src/pages/` các chỗ gõ tay và ảnh `design/og-image.svg`.

Trước khi coi là xong: `npm test`, `npm run check`, `npm run build`.

## Tài liệu

- [`docs/ROADMAP.md`](docs/ROADMAP.md): mục tiêu, kiến trúc, việc còn lại, nhật ký.
- [`docs/tax-rules-2026.md`](docs/tax-rules-2026.md): quy định và nguồn.
- [`docs/deploy-cloudflare.md`](docs/deploy-cloudflare.md): đưa site lên Cloudflare Pages.
- [`design/ui-direction.md`](design/ui-direction.md): hướng thiết kế.

## Lưu ý

Kết quả chỉ để tham khảo, không thay cho tư vấn thuế hay số liệu của cơ quan thuế và nơi bạn làm việc.
