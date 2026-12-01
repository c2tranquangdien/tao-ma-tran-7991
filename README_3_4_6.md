# Phần mềm tạo ma trận Pro – Desktop V.3.4.6

## Điểm thay đổi chính

**Không cần nạp thủ công `Phan_Mem_Tao_Ma_Tran_Pro_DU_LIEU_8_MON_1_4_1.json` sau khi cài đặt.** Bộ dữ liệu hệ thống được đóng gói bên trong ứng dụng:

- `assets/seed-data.json`: bộ dữ liệu Toán đã chuẩn hóa.
- `assets/subject-curriculum.json`: dữ liệu chương trình 8 môn, gồm 637 mục lục, 480 nhóm YCCĐ (trong đó có 73 nhóm Toán) và danh mục 32 tổ hợp môn–khối.
- Electron Builder đóng gói toàn bộ `assets/**/*` vào ứng dụng cài đặt.
- Khi cài mới, ứng dụng tự nạp seed vào workspace.
- Khi cài đè phiên bản mới, ứng dụng so sánh `SYSTEM_BUNDLE_REVISION` và tự đồng bộ dữ liệu hệ thống theo ID ổn định.
- Bản đồng bộ giữ lại liên kết đã được giáo viên duyệt, ghi chú, trường tùy chỉnh và hàng do người dùng tự tạo; dòng seed cũ không còn trong gói mới được giữ trạng thái lưu trữ, không âm thầm xóa.
- Bộ dữ liệu Toán được giữ riêng và không bị gói 7 môn ghi đè.

## Sao lưu chỉ dành cho dữ liệu người dùng

Hai chức năng sao lưu bên ngoài và sao lưu trong máy tạo gói `math-exam-pro-user-data-only`:

- Ma trận và bản đặc tả đã lưu.
- Ngân hàng câu hỏi.
- Đề kiểm tra, đề cương, mẫu và mã đề do giáo viên tạo.
- Cấu hình môn học, thiết lập người dùng, bài/YCCĐ tự bổ sung.
- Các tùy chỉnh và liên kết giáo viên đã duyệt trên dữ liệu chương trình hệ thống.

Không sao chép lại toàn bộ mục lục/YCCĐ/năng lực mặc định của 8 môn vào file backup. Khi khôi phục, phần mềm giữ nguyên dữ liệu chương trình đang được đóng gói và chỉ cộng lại dữ liệu người dùng. API key vẫn nằm trong kho mã hóa Electron safeStorage, không xuất ra JSON backup.

Ứng dụng vẫn tạo snapshot SQLite nội bộ tự động trước khi nâng cấp/khôi phục để an toàn dữ liệu; đây là điểm khôi phục kỹ thuật riêng, không phải file backup mà giáo viên phải quản lý.

## Bộ cài đầy đủ, không cần cài tuần tự

- App ID giữ nguyên: `vn.mathexampro.desktop`.
- `deleteAppDataOnUninstall: false` để không xóa hồ sơ người dùng khi nâng cấp.
- Bộ cài NSIS là **full installer**, chứa mã nguồn ứng dụng và dữ liệu chương trình đóng gói; không phải patch/delta.
- Chỉ cần chạy một bộ cài phiên bản mới nhất `Phan_Mem_Tao_Ma_Tran_Pro_V3.4.6_Full_Setup.exe`; không cần cài V.3.4.4 hoặc V.3.4.5 trước.

## Build trên Windows

1. Giải nén toàn bộ gói mã nguồn.
2. Cài Node.js LTS nếu máy chưa có.
3. Chạy `BUILD_FULL_INSTALLER_3_4_6.bat`.
4. Script kiểm tra đủ hai file seed, phiên bản/độ phủ dữ liệu, cú pháp và toàn bộ smoke tests.
5. Nếu mọi kiểm tra đạt, Electron Builder tạo full installer trong thư mục `release`.

## Kiểm thử đã chạy trong môi trường phát triển

`npm run test:all` gồm 10 nhóm smoke test: trộn đề, chấm đúng/sai, curriculum 8 môn, Gemini API contract, Markdown/LaTeX/OMML, DOCX/đề thi, import ngân hàng, giao diện ma trận, hàng đợi lưu workspace và đóng gói seed/backup user-only.

## Giới hạn chưa nghiệm thu

Mã nguồn đã qua kiểm thử tự động và kiểm tra cú pháp. Môi trường phát triển hiện tại không chạy Windows/Electron/NSIS; do đó chưa tạo hoặc chạy trực tiếp file EXE, chưa mở ứng dụng sau cài đặt và chưa xác nhận Word trên máy Windows. Việc build/cài thực tế cần chạy script trên Windows.
