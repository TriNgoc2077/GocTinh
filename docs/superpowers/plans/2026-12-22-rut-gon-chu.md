# Plan: rút gọn chữ trên web, giữ nguyên phần SEO

**Mục tiêu:** người dùng lướt là nắm được ý chính. Cắt chữ nhiều nhất có thể ở phần không phục vụ SEO; không làm sai hay thiếu nội dung luật.
**Mốc so sánh:** `git diff HEAD`. Không commit, không push (push `main` là lên site thật).

## Giữ nguyên từng chữ (SEO)

- `title`, `description`, canonical, OG, URL, breadcrumb, toàn bộ JSON-LD, `h1`/`h2`/`h3`.
- Mảng `faq` (vừa hiển thị vừa là FAQPage) và các hằng số ghép vào đó: `deadline`, `leavingDeadline`…
- Đoạn mở đầu `.answer`, công thức `.formula`, bảng và caption, `.source` (căn cứ pháp luật).
- Liên kết nội bộ: `href` và chữ của liên kết. Câu quanh nó được rút gọn.
- Ngày cập nhật (`updatedIso`, `UPDATED_*`): rút chữ không phải rà soát lại luật.

## Quy tắc cắt

1. Một ý một dòng. Gợi ý ô nhập (`.hint`): tối đa một câu ngắn, khoảng 12 từ; không có gì đáng nói thì bỏ hẳn.
2. Đoạn văn dài đổi thành gạch đầu dòng, mỗi dòng mở bằng cụm in đậm, khoảng 15 từ.
3. Xóa: phần lặp lại `.answer`/FAQ/bảng/chỗ khác trên cùng trang, câu dẫn, câu giải thích cách trang hoạt động.
4. **Không được mất** điều kiện làm đổi kết quả: ngưỡng, hạn, ngoại lệ, "trong giới hạn luật lao động", các chỗ "văn bản chưa nói rõ" / "cách chúng tôi hiểu".
   Chi tiết hiếm gặp nhưng quan trọng thì gộp vào `<details class="faq"><summary>…</summary>…</details>` ngay dưới h2 (h2 nằm ngoài).
5. Không đổi nhãn ô nhập, `summary`, `id`; chữ khác đang nhắc tới chúng. Bỏ gợi ý thì bỏ cả `aria-describedby`.
   Kiểm tra lại các chỗ "ở trên", "bên dưới" sau khi cắt.
6. Giữ giọng xưng "bạn", tiếng Việt tự nhiên, không viết tắt lạ, không dùng dấu gạch ngang dài.
7. Không thêm thông tin mới, không đổi số liệu, không đổi logic.

Ví dụ:

| Trước | Sau |
|---|---|
| Vùng I gồm nội thành Hà Nội, TP.HCM và các đô thị lớn. Chỉ ảnh hưởng mức trần bảo hiểm thất nghiệp. | Nội thành Hà Nội, TP.HCM và đô thị lớn: vùng I. |
| Đã nằm trong lương gross. Khoản này được miễn thuế từ năm 2026 nếu làm thêm đúng giới hạn của luật lao động. | Đã gồm trong gross. Miễn thuế nếu đúng giới hạn luật lao động. |
| Doanh nghiệp đóng thêm X bảo hiểm (21,5%). Tổng chi phí cho vị trí này: Y. | Công ty đóng thêm X bảo hiểm (21,5%), tổng chi phí Y. |
| Nếu nộp thừa mà không cần hoàn hoặc bù trừ, bạn không phải quyết toán. | Nộp thừa và không cần hoàn: không phải quyết toán. |

## Chia việc (mỗi việc một subagent, không trùng file)

- [x] **A. Trang chủ:** `src/pages/index.astro`, `src/scripts/calculator.ts`
- [x] **B. Quyết toán:** `src/pages/quyet-toan-thue-tncn-2026.astro`, `src/scripts/settlement.ts`
- [x] **C. Hướng dẫn và thông tin:** 5 bài hướng dẫn, `gioi-thieu.astro`, `chinh-sach-bao-mat.astro` (trang bảo mật giữ đủ mọi điều công bố và ghi chú TODO AdSense)
- [x] **D. File dùng chung (người điều phối):** `Article.astro`, `SiteFooter.astro`, `MoneyField.astro`, CSS
- [x] **E. Review:** subagent mới, đọc diff, đối chiếu `docs/tax-rules-2026.md`, từng con số bị bỏ phải là phần lặp

## Nghiệm thu

- So bản build trước và sau: title, meta, canonical, h1–h3, JSON-LD, `.answer`, bảng, `.source`, liên kết nội bộ **giống hệt**.
- Đếm chữ đang hiển thị trước và sau theo từng trang.
- `npm test`, `npm run check`, `npm run build`; xem trên trình duyệt ở 390 px và máy tính.
