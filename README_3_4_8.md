# Phần mềm tạo ma trận Pro – Desktop V.3.4.8

## Bản cập nhật đầy đủ mới nhất
Đây là full cumulative release: cài trực tiếp V.3.4.8 lên bản cũ có cùng App ID, không cần cài qua các bản trung gian.

## Tính năng đáng chú ý
- Dữ liệu chương trình 8 môn tích hợp trong `assets/`; không cần import JSON riêng.
- Backup chỉ dành cho dữ liệu người dùng và tùy chỉnh/duyệt; seed chương trình mặc định không nằm trong backup.
- Cây ma trận/đặc tả với liên kết Chương–Bài–YCCĐ hai chiều.
- Import ngân hàng theo mẫu 12 cột, preview/edit rich text và giữ LaTeX.
- AI Gemini/OpenAI; sinh đề/đề cương theo matrix blueprint.
- Xuất DOCX theo mẫu, Word Equation/OMML và LaTeX.
- Trộn đề: mã đề tiền tố + hậu tố đúng độ dài, đánh lại STT, đảo phần, bỏ trộn tự luận, giữ MathType/Equation độc lập, đáp án tổng hợp riêng.
- Quản lý đề gốc tải lên riêng; đổi tên/lưu mặc định; chọn lại để trộn. Đề trộn tự lưu sau khi xuất DOCX thành công.
- Nút Làm mới trên thanh tiêu đề khởi động lại toàn bộ ứng dụng sau khi flush dữ liệu; Sao lưu/Khôi phục nằm ở trang riêng.

## Build trên Windows
1. Giải nén ZIP.
2. Chạy `BUILD_FULL_INSTALLER_3_4_8.bat`.
3. Script kiểm tra Node/npm, cài dependency, syntax, chạy toàn bộ test, sau đó build NSIS full installer.
4. EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.4.8_Full_Setup.exe`.

## Kiểm thử
`npm run test:all` bao gồm các smoke test cho cây ma trận, dữ liệu 8 môn, import ngân hàng, AI contract, Markdown/LaTeX/OMML, DOCX, trộn đề, backup user-only, save queue, thư viện đề gốc và app restart.

## Giới hạn nghiệm thu
Mã nguồn được kiểm thử tự động trong môi trường phát triển. Cần chạy script build trên Windows, cài đè trực tiếp lên bản cũ và kiểm tra Word/MathType cùng API key thật trước khi nghiệm thu cuối.
