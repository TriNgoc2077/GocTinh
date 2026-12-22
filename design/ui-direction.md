# Góc Tính · Phiếu lương trên nền mực xanh

Mặc định dùng nền tối để giảm diện tích trắng quanh số tiền. Giữ bảng sáng hiện có khi
`prefers-color-scheme: light` để người quen đọc bảng lương trên giấy vẫn dễ đối chiếu.
Ở chế độ sáng dùng lại các màu dữ liệu đậm của site.

## Màu tối

Tỉ lệ WCAG tính từ độ chói tương đối sRGB, làm tròn hai chữ số.
Nền trang #101D28, mặt thẻ #192C39, đường phân cách #354C5B, viền ô nhập #728A98.

| Vai trò | Hex | Trên nền trang | Trên thẻ |
|---|---|---:|---:|
| Chữ chính | #F1F6F5 | 15,66:1 | 13,17:1 |
| Chữ phụ | #B3C3CB | 9,43:1 | 7,93:1 |
| Nhấn, focus | #D8EAE8 | 13,72:1 | 11,54:1 |
| Net · xanh tờ 100.000 | #69E3AF | 10,75:1 | 9,04:1 |
| Bảo hiểm · xanh tờ 500.000 | #80BFFF | 8,80:1 | 7,40:1 |
| Thuế · đỏ thẫm nâng sáng | #FF8296 | 7,23:1 | 6,08:1 |

Các màu chữ đều vượt mức AA 4,5:1. Luôn kèm tên khoản và số tiền bên cạnh thanh màu.

## Bố cục và thao tác

- Be Vietnam Pro, số rộng đều. Chú thích 14px, nội dung 16px/1,6, tiêu đề 24px,
  net 32–56px đậm. Nhịp cách 4, 8, 16, 24, 32, 48px.
- Một phiếu bo 20px, bóng 0 12px 32px #0002, không glow. Đường đứt như mép xé
  ngăn dữ liệu nhập bên trái với kết quả bên phải. Dưới 52rem xếp dọc, giữ thanh ghim
  và khoảng cuộn bù. Họa tiết vân tiền chỉ ở góc trống.
- Ô nhập nền mực, nhãn phía trên, đơn vị cố định. Nút nền nhấn chữ mực.
  Cả hai cao tối thiểu 48px, bo 10px. Focus có vòng 3px cách 3px.
- Link trong bài gạch chân cách chữ 3px. Footer có đường phân cách trên, cột logo
  và liên hệ, cột hướng dẫn từ GUIDES, cột thông tin từ INFO_PAGES. Trên điện thoại
  xếp thành một cột. Link là hàng cao ít nhất 44px, có dấu chỉ hướng, đổi nền khi rê chuột.
- Khi đổi lương, hiện ngay số cuối và làm sáng nhẹ trong 200ms, giữ thông báo đọc màn hình
  trễ 0,7 giây. Thanh chia ẩn với trình đọc màn hình, chạy 320ms trong khung cao cố định.
  Nút đổi nền và dấu chỉ hướng dịch 3px trong 160ms. Chỉ dùng CSS và JS thuần, giữ chỗ
  trước cho kết quả để tránh CLS. Với `prefers-reduced-motion: reduce`, tắt mọi chuyển động.
