# Thiết kế: công cụ quyết toán thuế TNCN năm 2026

Ngày 22/12/2026. Chủ dự án đã duyệt hướng làm (phương án A) trong trò chuyện. Mục "Khác với phác thảo" là phần bổ sung sau khi đọc kỹ văn bản.

## Mục đích

Người làm công ăn lương nhập số liệu cả năm 2026 và biết ngay mình **được hoàn hay phải nộp thêm bao nhiêu**, vì sao, và
có phải tự quyết toán không. Trang cần lên trước mùa quyết toán đầu năm 2027 để đón lượt tìm kiếm.

**Không làm:** xuất tờ khai, nộp hồ sơ, thu nhập kinh doanh, người không cư trú, giảm thuế do bệnh hiểm nghèo/thiên tai, năm 2025 trở về trước.
**Coi là thất bại nếu:** báo sai số tiền, hoặc khẳng định chắc chắn ở chỗ luật chưa rõ.

## Các hướng đã cân nhắc

| | Cách nhập | Ưu | Nhược |
|---|---|---|---|
| **A (đã chọn)** | Tổng cả năm, có nút ước tính từ lương tháng | Ít ô, khớp chứng từ khấu trừ thuế | Người chưa có chứng từ phải ước tính |
| B | Từng tháng | Hợp với lương biến động | 12 dòng, khó dùng trên điện thoại |
| C | Lương tháng × số tháng | Nhanh nhất | Bỏ sót thưởng, thuế đã khấu trừ không phải số thật |

## Trang `/quyet-toan-thue-tncn-2026/`

**Ô nhập chính:** thu nhập chịu thuế cả năm (cộng mọi nơi có hợp đồng từ 3 tháng; không gồm tiền tăng ca được miễn), bảo hiểm bắt buộc
đã đóng, thuế đã khấu trừ, người phụ thuộc (mỗi người một số tháng 1–12).

**Ước tính từ lương tháng:** nhập lương gross, số tháng làm việc (từ tháng nào đến tháng nào), thưởng. Cộng từng tháng bằng `grossToNet`
vì trần bảo hiểm đổi từ tháng 7. Kết quả điền vào ba ô chính và ghi rõ là ước tính.

**Mở rộng, đóng sẵn:**
- Thu nhập phụ đã khấu trừ 10%: tổng thu nhập, thuế đã khấu trừ.
- Y tế (tối đa 23 triệu), giáo dục (tối đa 24 triệu), từ thiện.
- Hưu trí tự nguyện, bảo hiểm nhân thọ tự đóng (tối đa 3 triệu/tháng, gồm cả phần công ty đóng).

**Kết quả:** số tiền và trạng thái, các bước tính, thuế theo bậc, so sánh gộp/không gộp thu nhập phụ, tự quyết toán hay ủy quyền được.

**Bài viết bên dưới:** ai phải quyết toán, khi nào được ủy quyền, hạn nộp, ví dụ, FAQ.

## Quy tắc tính

- Thu nhập tính thuế = thu nhập chịu thuế − bảo hiểm − hưu trí (có trần) − 186 triệu − 6,2 triệu × tổng số tháng phụ thuộc − y tế/giáo dục (có trần) − từ thiện, không âm.
- Biểu năm: 120 / 360 / 720 / 1.200 triệu (Luật 109 Điều 9). Giảm trừ bản thân luôn đủ 12 tháng (NĐ 253 Điều 48).
- Chênh lệch = thuế đã khấu trừ − thuế phải nộp. Năm trạng thái: được hoàn; nộp thừa ≤ 50.000 đ (bù trừ kỳ sau, không hoàn); bằng 0;
  còn thiếu nhưng thuộc diện miễn vì ≤ 50.000 đ; phải nộp thêm (NĐ 252/2026).
- **Thu nhập phụ** chỉ được để ngoài khi đã khấu trừ đủ 10% và bình quân ≤ 15 triệu/tháng (tổng ÷ 12). Không đạt thì buộc gộp.
  Gộp: cộng thu nhập và cộng thuế đã khấu trừ. Để ngoài: không cộng cả hai.

## Khác với phác thảo trong trò chuyện

- **Thêm hai câu hỏi** để kết luận tự quyết toán hay ủy quyền: cả năm chỉ có một nơi ký hợp đồng từ 3 tháng không, và còn làm ở đó lúc quyết toán không.
- **Hưu trí tự nguyện tách khỏi nhóm y tế/giáo dục/từ thiện**, vì chỉ nhóm sau buộc phải tự quyết toán (NĐ 253 Điều 51 khoản 3).
- **Người tự quyết toán có thu nhập phụ:** văn bản chưa rõ còn được để ngoài hay không. Trang vẫn hiện hai số nhưng kèm cảnh báo, không chọn phương án lợi hơn.
- **Thuế đã khấu trừ nửa đầu năm** có thể theo luật cũ, nên số ước tính phải nhắc người dùng thay bằng số thật.
- **Hạn nộp:** ngày cuối tháng 4; 30/4/2027 là ngày lễ nên chuyển sang ngày làm việc liền kề, dự kiến 4/5/2027. Trang khuyên nộp trước 30/4.
- **Liên kết chia sẻ** đặt số liệu sau dấu `#`, phần này không được gửi lên máy chủ khi mở trang.
- **Sửa chính sách bảo mật:** hiện ghi "không dùng công cụ thống kê", trong khi Cloudflare Web Analytics đang chạy.

## Cách dựng

- Quy định: `docs/tax-rules-2026.md` và `src/lib/tax/rules.ts`. Phần tính thuần ở `src/lib/tax/annual.ts`, có test.
- Tách phần dùng chung (định dạng ô tiền, CSS của khung công cụ) khỏi máy tính trang chủ; trang chủ không được đổi hình hay hành vi.
- Liên kết từ trang chủ, footer, "Xem thêm"; trang này có ngày cập nhật riêng.
- Test tính tay: 420tr thu nhập, 40tr bảo hiểm, 1 người phụ thuộc 12 tháng, đã khấu trừ 12tr → tính thuế 119,6tr, thuế 5,98tr, hoàn 6,02tr.
  360tr và 37,8tr bảo hiểm → thuế 7,62tr (đúng 12 lần kết quả tháng). Biên: 50.000 đ, 180 triệu thu nhập phụ, từng mức trần.
- Kiểm tra: `npm test`, `check`, `build`, trình duyệt ở 390 px và máy tính, Lighthouse.
