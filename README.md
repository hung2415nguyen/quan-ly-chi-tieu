# Quản Lý Chi Tiêu

Web app (PWA) quản lý thu chi cá nhân, cài lên màn hình chính iPhone, chạy offline. Dữ liệu lưu trên máy (IndexedDB); có thể bật tự động sao lưu lên Firebase, mã hoá trước khi gửi.

Xem kế hoạch: [PLAN.md](PLAN.md)

## Chạy

```powershell
npm install
npm run dev      # chạy thử: http://localhost:5173
npm run build    # build ra thư mục dist/
npm run preview  # xem bản build
```

Bản dev luôn dùng Firebase giả lập, không đụng dữ liệu thật (cần Java):

```powershell
npx firebase-tools@14 emulators:start --project quan-ly-chi-tieu-8da46
```

Quyền truy cập Firestore nằm ở `firestore.rules`; sửa xong phải dán lên Firebase Console.

Cài lên iPhone: mở link HTTPS của bản build bằng Safari → Chia sẻ → "Thêm vào MH chính".
