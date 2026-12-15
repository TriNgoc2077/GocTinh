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

## 3. Thu nhập miễn thuế mới (ảnh hưởng tới form nhập) ✅

- Tiền lương làm ca đêm, làm thêm giờ, tiền nghỉ phép chưa dùng theo luật: **miễn thuế hoàn toàn**
  → form cần ô nhập riêng cho "tiền làm thêm giờ / ca đêm" để loại khỏi thu nhập chịu thuế.
  Nguồn: bản tóm tắt của EY (đã đọc lại 15/12/2026, ghi rõ "miễn thuế TNCN hoàn toàn"). Chưa đọc được nguyên văn
  điều khoản của Luật (Thư viện Pháp luật chặn) ⚠️ nên đối chiếu văn bản gốc trước khi ra mắt.
  ⚠️ Quy định cũ (Thông tư 111/2013/TT-BTC, chưa đọc lại nguồn) chỉ miễn phần tiền làm thêm giờ, làm đêm trả cao hơn tiền lương ban ngày, trong giờ.
- Khoản giảm trừ bổ sung (y tế, giáo dục, hưu trí bổ sung, BH nhân thọ trong hạn mức):
  ⚠️ chờ nghị định hướng dẫn — để giai đoạn 2.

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

- EY — Luật Thuế TNCN 109/2025/QH15: https://www.ey.com/vi_vn/technical/tax/tax-and-law-updates/luat-thue-thu-nhap-ca-nhan-109-2025-qh15
- Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia cảnh): https://tuoitre.vn/chinh-thuc-nang-giam-tru-gia-canh-len-15-5-trieu-thang-ap-dung-tu-ky-tinh-thue-2026-20251017103939942.htm
- Lương cơ sở 2.530.000 đ từ 01/7/2026: https://tapchicongthuong.vn/chinh-thuc-tang-luong-co-so-len-2-530-000-dong-thang-tu-01-7-2026-518417.htm
- Tỷ lệ đóng & lương tối thiểu vùng 2026: https://luatvietnam.vn/bao-hiem/tu-2026-muc-dong-bhxh-bhyt-bhtn-cua-nld-va-nsdld-duoc-tinh-nhu-the-nao-563-106906-article.html
