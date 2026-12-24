# Quản Lý Chi Tiêu — Kế hoạch dự án

> App quản lý chi tiêu cá nhân, chỉ một người dùng (bạn). Ưu tiên: **ghi nhanh, xem rõ, không cần mạng, dữ liệu nằm trên máy mình.**

Ngày lập: 24/12/2026 · Thư mục: `D:\QuanLyChiTieu`

---

## 1. Tham khảo từ các app đang có

| App | Điểm hay nên học | Điểm không cần / nên tránh |
|---|---|---|
| **Money Lover** (phổ biến ở VN) | Nhiều ví, ngân sách theo tháng, sổ nợ / cho vay, nhóm danh mục cha–con | Nhiều tính năng khoá sau Premium, quảng cáo |
| **Spendee** | Giao diện đẹp, biểu đồ trực quan, đa tiền tệ | Đồng bộ ngân hàng không hỗ trợ VN |
| **Wallet (BudgetBakers)** | Danh mục chi tiết, khoản định kỳ (planned payments), ngân sách | Hơi rối với người dùng 1 mình |
| **MISA Sổ Thu Chi** | Nhập liệu kiểu Việt (đơn vị nghìn đồng), báo cáo đơn giản | Giao diện cũ |

**Những mẫu giao diện tốt rút ra:**
- Màn **thêm giao dịch chỉ 1 màn hình**: số tiền + bàn phím số lớn, chọn danh mục bằng 1 chạm (chip/icon), ngày mặc định hôm nay.
- Nút **"+" nổi** luôn có sẵn ở màn chính → ghi một khoản chi trong < 5 giây.
- **Trang chủ là bảng tổng quan**: số dư, đã chi tháng này, tiến độ ngân sách, vài giao dịch gần nhất.
- Danh sách giao dịch **nhóm theo ngày**, có tìm kiếm và lọc.
- **Biểu đồ**: tròn (theo danh mục), cột (theo ngày/tháng).
- Màn trống có lời nhắc "Thêm giao dịch đầu tiên".

---

## 2. Công nghệ đề xuất

**Điện thoại là iPhone** → không build app iOS được trên Windows (cần Mac + tài khoản Apple Developer). Vì vậy làm **PWA (web app cài lên màn hình chính)**: mở bằng Safari → Chia sẻ → "Thêm vào MH chính", chạy toàn màn hình như app thật, dùng được khi không có mạng.

| Phần | Chọn | Lý do |
|---|---|---|
| Nền tảng | **PWA: Vite + React + TypeScript** | Chạy trên iPhone không cần Mac/App Store |
| Lưu dữ liệu | **IndexedDB qua Dexie** (nằm trên iPhone) | Offline, truy vấn nhanh, có migration |
| Offline / cài đặt | `vite-plugin-pwa` (service worker + manifest) | Mở được khi mất mạng, có icon màn hình chính |
| Biểu đồ | **SVG tự vẽ** (tròn + cột) | Nhẹ, không phụ thuộc thư viện |
| Định dạng tiền | `Intl.NumberFormat('vi-VN')` | `1.250.000 ₫` |
| Sao lưu | Xuất/nhập file JSON/CSV → lưu vào app Tệp / iCloud | Không cần server, không cần đăng nhập |
| Bảo mật | Mã PIN trong app (Face ID cho web hạn chế) | Dữ liệu tiền bạc riêng tư |
| Lưu trữ web | Host tĩnh HTTPS miễn phí (GitHub Pages / Cloudflare Pages) | iPhone yêu cầu HTTPS để cài PWA. Chỉ chứa code; **dữ liệu không rời iPhone** |

Không làm backend, không tài khoản — vì chỉ một mình dùng.

> Lưu ý iOS: Safari có thể xoá dữ liệu web của trang **không được thêm vào màn hình chính** sau thời gian dài không mở. Khi đã cài lên màn hình chính thì an toàn hơn, nhưng vẫn nên **sao lưu định kỳ** (app sẽ nhắc).

---

## 3. Chức năng

### MVP (bản dùng được ngay)
1. **Ghi thu / chi / chuyển khoản** giữa các ví — số tiền, danh mục, ví, ngày, ghi chú.
2. **Ví / tài khoản**: Tiền mặt, ngân hàng, MoMo/ví điện tử… mỗi ví có số dư riêng; tổng tài sản.
3. **Danh mục** có sẵn (Ăn uống, Đi lại, Nhà ở, Mua sắm, Giải trí, Sức khỏe, Học tập, Hóa đơn, Lương, Thưởng…) + tự thêm/sửa, chọn icon & màu.
4. **Danh sách giao dịch**: nhóm theo ngày, lọc theo tháng/danh mục/ví, tìm theo ghi chú; sửa/xoá (vuốt).
5. **Tổng quan tháng**: tổng thu, tổng chi, chênh lệch; biểu đồ tròn theo danh mục.
6. **Nhập số tiền kiểu VN**: bàn phím có nút `000`, gõ `50k` → 50.000.
7. **Sao lưu / khôi phục** ra file.

### Giai đoạn 2
8. **Ngân sách** theo tháng cho từng danh mục, thanh tiến độ, cảnh báo khi > 80% / vượt.
9. **Giao dịch định kỳ**: tiền nhà, điện, nước, Netflix, lương… tự tạo hoặc nhắc.
10. **Báo cáo**: xu hướng chi theo tháng (biểu đồ cột), so sánh tháng trước, top danh mục.
11. **Khoá app** bằng vân tay / PIN.
12. **Xuất CSV/Excel**.

### Giai đoạn 3 (tuỳ thích)
13. **Sổ nợ**: cho mượn / đi vay, nhắc trả.
14. **Mục tiêu tiết kiệm** (mua laptop, du lịch…).
15. **Widget màn hình chính** để thêm nhanh.
16. **Quét hoá đơn / đọc thông báo ngân hàng** để gợi ý giao dịch.
17. Chế độ tối, nhiều tiền tệ.

---

## 4. Giao diện (các màn hình)

```
┌─────────── Thanh điều hướng dưới ───────────┐
│  Tổng quan │ Giao dịch │  (+)  │ Báo cáo │ Cài đặt │
└──────────────────────────────────────────────┘
```

1. **Tổng quan** — thẻ tổng số dư; "Tháng 12: Thu 15tr · Chi 9,2tr"; vòng tròn ngân sách; 5 giao dịch gần nhất.
2. **Giao dịch** — chọn tháng ở trên (← Tháng 12/2026 →), danh sách nhóm theo ngày kèm tổng ngày; ô tìm kiếm, bộ lọc.
3. **(+) Thêm giao dịch** — tab Chi / Thu / Chuyển; số tiền to ở giữa; lưới icon danh mục; chọn ví, ngày, ghi chú; nút Lưu. Nhớ danh mục/ví dùng gần nhất.
4. **Báo cáo** — biểu đồ tròn theo danh mục, cột theo ngày/tháng, chạm vào để xem chi tiết.
5. **Cài đặt** — Ví, Danh mục, Ngân sách, Định kỳ, Sao lưu, Khoá app, Giao diện.

**Phong cách**: Material 3, màu chủ đạo xanh lá (thu) / đỏ cam (chi), chữ số to rõ, hỗ trợ chế độ tối.

---

## 5. Dữ liệu (bảng SQLite)

| Bảng | Cột chính |
|---|---|
| `wallets` | id, name, type, icon, color, initial_balance, archived |
| `categories` | id, name, type (thu/chi), icon, color, parent_id, sort_order |
| `transactions` | id, type (chi/thu/chuyển), amount (số nguyên VND), wallet_id, to_wallet_id, category_id, date, note, created_at |
| `budgets` | id, category_id (null = tổng), month, limit_amount |
| `recurring` | id, template (giao dịch mẫu), rule (hằng tháng/tuần), next_date |

Tiền lưu dạng **số nguyên (đồng)** để không lỗi làm tròn. Số dư ví = số dư đầu + tổng giao dịch (tính ra, không lưu cứng).

---

## 6. Cấu trúc code

```
src/
  main.tsx
  App.tsx         # khung app, thanh điều hướng dưới
  app/            # theme, router
  data/           # Dexie database, bảng, repository
  features/
    dashboard/
    transactions/
    add_transaction/
    reports/
    settings/     # ví, danh mục, ngân sách, sao lưu
  shared/         # component dùng chung, định dạng tiền, ngày
public/           # icon, manifest
```

---

## 7. Lộ trình

| Bước | Việc | Kết quả |
|---|---|---|
| 1 | Tạo project `quan-ly-chi-tieu` (Vite + React + PWA), git, theme, thanh điều hướng | App chạy được, 5 tab trống |
| 2 | Database Dexie + dữ liệu mẫu (ví, danh mục) | Lưu được dữ liệu |
| 3 | Màn Thêm giao dịch + bàn phím số | Ghi được khoản chi |
| 4 | Màn Giao dịch (danh sách, lọc, sửa/xoá) | Xem lại lịch sử |
| 5 | Màn Tổng quan + Ví | Thấy số dư, tổng tháng |
| 6 | Báo cáo biểu đồ | Thấy tiền đi đâu |
| 7 | Sao lưu / khôi phục, đưa lên host HTTPS, cài lên iPhone | **MVP xong — bắt đầu dùng thật** |
| 8+ | Ngân sách → định kỳ → khoá PIN → các giai đoạn sau | |

Sau mỗi bước mình sẽ gửi ảnh chụp màn hình dạng iPhone để bạn xem.

---

## 8. Đã quyết định / còn chờ
- ✅ Plan đã được xác nhận (24/12/2026). Điện thoại: **iPhone** → làm PWA.
- ✅ Host: **GitHub Pages**, tự build khi push lên nhánh `main`.
- Tên hiển thị mặc định: "Chi Tiêu".

---

## 9. Tiến độ (24/12/2026)
- ✅ Bước 1–7 (MVP) xong.
- ✅ Giai đoạn 2: ngân sách, giao dịch định kỳ, báo cáo 6 tháng, khoá PIN, xuất CSV.
- ✅ Thêm: **Đề xuất chi tiêu hằng ngày** — tiền trong mỗi ví chia đều cho số ngày còn lại của tháng (tính cả hôm nay); tiêu dư/lố thì hôm sau tự chia lại; tắt được cho từng ví (VD ví cố định).
- ✅ Thêm: **Tự động sao lưu** — đăng nhập email, mã hoá trên máy rồi gửi lên Firestore, giữ một bản cho mỗi thứ trong tuần. Dành cho một máy, không phải đồng bộ nhiều máy.
- ⏳ Giai đoạn 3 (sổ nợ, mục tiêu tiết kiệm, widget…) — làm khi cần.
