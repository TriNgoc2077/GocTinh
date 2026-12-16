# Quy tắc tính thuế TNCN & lương Gross ↔ Net — năm 2026

> Nguồn sự thật cho bộ tính toán. Mọi con số trong code phải lấy từ file này.
> Trạng thái: ✅ đã đối chiếu ≥1 nguồn đáng tin · ⚠️ cần đối chiếu văn bản gốc trước khi ra mắt.

## 1. Biểu thuế lũy tiến từng phần (cá nhân cư trú, tiền lương tiền công) ✅

Luật Thuế TNCN số 109/2025/QH15 (thông qua 10/12/2025, hiệu lực 01/7/2026; riêng thu nhập
từ tiền lương của cá nhân cư trú áp dụng cho **kỳ tính thuế năm 2026**). Nguồn: EY Việt Nam.

| Bậc | Thu nhập tính thuế / tháng | Thuế suất |
|---|---|---|
| 1 | Đến 10 triệu | 5% |
| 2 | Trên 10 – 30 triệu | 10% |
| 3 | Trên 30 – 60 triệu | 20% |
| 4 | Trên 60 – 100 triệu | 30% |
| 5 | Trên 100 triệu | 35% |

## 2. Giảm trừ gia cảnh ✅

- Bản thân: **15,5 triệu/tháng** (trước: 11 triệu)
- Mỗi người phụ thuộc: **6,2 triệu/tháng** (trước: 4,4 triệu)
- Văn bản: **Nghị quyết 110/2025/UBTVQH15** (17/10/2025), áp dụng từ **kỳ tính thuế 2026**
  (từ 01/01/2026), thay Nghị quyết 954/2020/UBTVQH14. Nguồn: Tuổi Trẻ, LuatVietnam.
- Mức này cũng ghi thẳng trong Luật 109/2025/QH15, khoản 1 Điều 10 (nguyên văn Công báo).
- **Người phụ thuộc** (Luật 109 khoản 4 Điều 10; NĐ 253/2026 Điều 47): con dưới 18; con từ 18 mất năng lực hành vi dân sự,
  khuyết tật, không có khả năng lao động; con đang học ĐH/CĐ/TCCN/học nghề hoặc từ 18 còn học phổ thông; vợ/chồng, cha mẹ đẻ,
  cha dượng, mẹ kế, cha mẹ nuôi, cha mẹ vợ/chồng; người thân không nơi nương tựa đang sống cùng (anh chị em ruột, ông bà, cô dì chú bác cậu, cháu ruột).
  Nhóm con đang học, vợ/chồng/cha mẹ, người thân: thu nhập bình quân ≤ **3 triệu/tháng** (Thông tư 87/2026/TT-BTC, theo tóm tắt EY;
  trước là 1 triệu). Trong độ tuổi lao động thì phải không có khả năng lao động (suy giảm ≥ 81%).
- Đăng ký người phụ thuộc trước 31/12 năm tính thuế; tháng chưa được tính thì tính lại khi quyết toán từ tháng phát sinh nghĩa vụ nuôi dưỡng (NĐ 253 Điều 48).

## 3. Thu nhập miễn thuế mới (ảnh hưởng tới form nhập) ✅

- **Luật 109/2025/QH15, khoản 8 Điều 4** (nguyên văn, Công báo): "Tiền lương làm việc ban đêm, làm thêm giờ, tiền lương,
  tiền công trả cho những ngày không nghỉ phép theo quy định của pháp luật." → miễn **toàn bộ** khoản tiền, không chỉ phần chênh lệch.
  Áp dụng từ kỳ tính thuế 2026 (khoản 2 Điều 29).
- **Nghị định 253/2026/NĐ-CP, Điều 26** (nguyên văn đã đọc trên Công báo số 402, 16/7/2026):
  - Chỉ miễn tiền làm đêm, làm thêm giờ tại nơi làm việc "phù hợp với quy định về điều kiện và thời gian theo pháp luật về lao động".
  - Khoản 3: phần vượt mức quy định của pháp luật "tính vào thu nhập chịu thuế của cá nhân".
  - Tiền trả cho ngày không nghỉ phép: miễn theo mức tại khoản 3 Điều 113 Bộ luật Lao động.
  - Chứng từ: công ty lập bảng kê thời gian, số tiền làm đêm/làm thêm; không có thì chứng minh bằng bảng lương, chấm công, HĐLĐ.
  → Form vẫn dùng một ô "tiền làm thêm giờ / ca đêm"; người dùng chỉ nhập phần trong giới hạn luật lao động.
- Quy định cũ (Luật TNCN 2007 khoản 9 Điều 4, NĐ 65/2013, TT 111/2013): chỉ miễn phần trả cao hơn lương ngày thường, trong giờ.
  Chưa đọc được nguyên văn TT 111 (chỉ qua nguồn thứ cấp), nhưng nội dung này thống nhất ở mọi nguồn.
  `compareWithOldLaw` vẫn coi tiền làm thêm giờ miễn ở cả hai luật (đơn giản hóa); giao diện có ghi chú khi người dùng nhập khoản này.
- **Bảo hiểm trên tiền làm thêm giờ:** lương đóng BHXH là tiền lương tháng gồm mức lương, phụ cấp lương, khoản bổ sung có mức
  cụ thể, trả thường xuyên, ổn định; không gồm khoản biến động theo năng suất (Luật BHXH 2024 Điều 31, NĐ 158/2025 Điều 7, theo tóm tắt KPMG).
  Văn bản không nêu đích danh tiền làm thêm giờ → trang web viết "thường là không". Chưa đọc nguyên văn NĐ 158.

### Giảm trừ chi phí y tế, giáo dục (NĐ 253/2026 khoản 2 Điều 49) ✅

- Khám chữa bệnh trong nước, thuộc danh mục BHYT chi trả: tổng ≤ **23 triệu/năm**.
- Giáo dục - đào tạo trong nước (học phí mầm non → đại học, kỹ năng chuyên môn): tổng ≤ **24 triệu/năm**.
- Cần hóa đơn ghi tên người nộp thuế hoặc người phụ thuộc, không được chi trả từ nguồn khác, không chuyển sang năm sau.
- Máy tính tháng **chưa** đưa vào (để cho công cụ quyết toán năm).

## 4. Bảo hiểm bắt buộc phần người lao động ✅

| Khoản | Tỷ lệ | Trần lương đóng |
|---|---|---|
| BHXH | 8% | 20 × lương cơ sở |
| BHYT | 1,5% | 20 × lương cơ sở |
| BHTN | 1% | 20 × lương tối thiểu vùng |

**Lương cơ sở** (NĐ 161/2026/NĐ-CP): 2.340.000 đ trước 01/7/2026 → **2.530.000 đ từ 01/7/2026**
→ trần BHXH/BHYT: 46,8 triệu → **50,6 triệu**.

**Lương tối thiểu vùng** từ 01/01/2026 (NĐ 293/2025/NĐ-CP):

| Vùng | Mức/tháng | Trần BHTN (×20) |
|---|---|---|
| I | 5.310.000 | 106.200.000 |
| II | 4.730.000 | 94.600.000 |
| III | 4.140.000 | 82.800.000 |
| IV | 3.700.000 | 74.000.000 |

(Phần doanh nghiệp đóng 21,5% — dùng cho tính năng "tổng chi phí doanh nghiệp".)

## 5. Công thức Gross → Net

```
luongDongBH   = luong dong bao hiem (mac dinh = gross, cho phep nguoi dung nhap rieng)
bh            = min(luongDongBH, 20*LCS) * 9.5% + min(luongDongBH, 20*LTTV) * 1%
thuNhapCT     = gross - thuNhapMienThue (OT, ca dem...)
thuNhapTT     = max(0, thuNhapCT - bh - 15.5tr - 6.2tr * soNPT)
thue          = luyTien(thuNhapTT)          # bang muc 1
net           = gross - bh - thue
```

Net → Gross: giải ngược bằng tìm nhị phân trên `gross` (hàm đơn điệu tăng), sai số < 1 đồng.

**Tính nhanh** (`quickTaxTable`): thuế = TNTT × thuế suất của bậc − hằng số. Hằng số cho 5 bậc:
0 / 0,5 / 3,5 / 9,5 / 14,5 triệu.

**Ngưỡng bắt đầu nộp thuế** (`taxFreeGrossLimit`): lương gross cao nhất mà thu nhập tính thuế còn bằng 0,
khi đóng bảo hiểm trên toàn bộ lương, vùng I, từ 01/7/2026 (trước trần bảo hiểm nên kỳ lương không ảnh hưởng):

| NPT | Luật mới | Luật cũ (11tr / 4,4tr) |
|---|---|---|
| 0 | 17.318.436 | ~12.290.503 |
| 1 | 24.245.810 | ~17.206.704 |
| 2 | 31.173.185 | ~22.122.905 |
| 3 | 38.100.559 | ~27.039.107 |

Không đóng bảo hiểm: đúng 15.500.000.

## 6. Test case ✅

TC2 và TC3 đã đối chiếu khớp từng đồng với máy tính Aniday (aniday.com/vi/vietnam/pit-calculator)
ngày 14/12/2026. Được kiểm tra tự động trong `src/lib/tax/calc.test.ts`.

| # | Gross | NPT | Vùng | Thời điểm | BH | Thu nhập tính thuế | Thuế | Net |
|---|---|---|---|---|---|---|---|---|
| 1 | 15.000.000 | 0 | I | 2026 | 1.575.000 | 0 | 0 | 13.425.000 |
| 2 | 30.000.000 | 0 | I | 2026 | 3.150.000 | 11.350.000 | 635.000 | 26.215.000 |
| 3 | 100.000.000 | 1 | I | sau 01/7/2026 | 5.807.000 | 72.493.000 | 12.247.900 | 81.945.100 |

TC3 chi tiết: BHXH+BHYT = 50,6tr × 9,5% = 4.807.000; BHTN = 100tr × 1% = 1.000.000.
Thuế = 0,5 + 2,0 + 6,0 + 12,493 × 30% = 12,2479 triệu.

## Nguồn

- Luật 109/2025/QH15, nguyên văn (Công báo số 37, 22/01/2026): https://congbao.chinhphu.vn/van-ban/luat-so-109-2025-qh15-468671.htm
- Nghị định 253/2026/NĐ-CP, nguyên văn (Công báo số 402, 16/7/2026): https://congbaocdn.chinhphu.vn/180507251028987904/2026/7/16/469959-1784171413_v1_1784174315_signed.pdf
- EY tóm tắt Thông tư 87/2026/TT-BTC (người phụ thuộc 3 triệu): https://www.ey.com/content/dam/ey-unified-site/ey-com/vi-vn/technical/tax/documents/ey-circular-87-provides-new-guidance-on-dependents-and-personal-income-tax-on-derivativesecurities-vi.pdf
- KPMG tóm tắt NĐ 158/2025 (lương đóng BHXH): https://assets.kpmg.com/content/dam/kpmg/vn/pdf/2025/07/gms-alert-decree-158-social-insurance-vi.pdf
- EY — Luật Thuế TNCN 109/2025/QH15: https://www.ey.com/vi_vn/technical/tax/tax-and-law-updates/luat-thue-thu-nhap-ca-nhan-109-2025-qh15
- Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia cảnh): https://tuoitre.vn/chinh-thuc-nang-giam-tru-gia-canh-len-15-5-trieu-thang-ap-dung-tu-ky-tinh-thue-2026-20251017103939942.htm
- Lương cơ sở 2.530.000 đ từ 01/7/2026: https://tapchicongthuong.vn/chinh-thuc-tang-luong-co-so-len-2-530-000-dong-thang-tu-01-7-2026-518417.htm
- Tỷ lệ đóng & lương tối thiểu vùng 2026: https://luatvietnam.vn/bao-hiem/tu-2026-muc-dong-bhxh-bhyt-bhtn-cua-nld-va-nsdld-duoc-tinh-nhu-the-nao-563-106906-article.html
