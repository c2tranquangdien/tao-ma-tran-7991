# Phần mềm tạo ma trận Pro – Desktop V.3.8.1

## 1. Phạm vi phát hành
- Bản nền cộng dồn: V.3.8.0.
- 8 môn THCS lớp 6–9; 32 tổ hợp môn–khối.
- App ID giữ nguyên: `vn.mathexampro.desktop`.
- App schema: `1.4.1`; subject structure: `1.8.5`.
- Package version: `3.8.1`; NSIS `deleteAppDataOnUninstall=false`.
- Cài trực tiếp bản full cumulative lên bản cũ cùng App ID; không xóa userData/SQLite.

## 2. Thay đổi chính V.3.8.1
1. Khôi phục seed mục lục/YCCĐ Toán bằng stable ID từ `assets/seed-data.json`; sửa danh mục Math `lessonCount/chapterCount` đang về 0; bỏ tombstone seed cũ khi bản ghi nguồn quay lại. Giữ teacher edits, teacher approvals, user records và Math seed nguyên byte.
2. Ngữ văn và Tiếng Anh hiển thị cây Mục lục theo `Chương trình học kỳ I/II`, không tạo Chương giả; giữ số bài theo nguồn.
3. Đồng bộ `examSubject` với `currentSubject` và bộ chọn môn toàn ứng dụng; dùng native select với đủ 8 môn.
4. Sửa checkbox cây ma trận: click chuột trái đổi trạng thái, click lần nữa bỏ chọn; checkbox cha chọn/bỏ toàn bộ con và hiển thị trạng thái indeterminate khi chọn một phần.
5. Luồng cấu hình → ma trận → bản đặc tả: sau tạo/lưu cấu hình chuyển sang tab ma trận; lưu ma trận chuyển sang bản đặc tả; lưu đặc tả xuất chung cấu hình + ma trận + đặc tả thành một tệp dự án `.mepx`.
6. Bổ sung lệnh tạo đề từ ngân hàng tại ma trận và bản đặc tả; lấy ngẫu nhiên theo dạng câu, mức độ và liên kết YCCĐ/bài/chủ đề/đơn vị/chương. Thiếu câu sẽ báo rõ số cần/có/thiếu.
7. Phân biệt số Chương La Mã với số Chủ đề Ả Rập; Tin học chuyển tiêu đề Chủ đề I–VI thành Chủ đề 1–6 và bỏ nhãn chữ cái lặp.
8. Tiếng Anh gom bốn kỹ năng thành nhóm song ngữ Listening (Nghe), Speaking (Nói), Reading (Đọc), Writing (Viết), có YCCĐ gắn theo nhóm.
9. Công nghệ 9 Kết nối tri thức phân tách 4 sách/mô đun: Định hướng nghề nghiệp (5 bài), Lắp đặt mạng điện trong nhà (7), Trồng cây ăn quả (8), Chế biến thực phẩm (7). Chỉ Chế biến thực phẩm có 2 Chương chính thức trong TOC đã đối chiếu.
10. Ngân hàng câu hỏi hỗ trợ thêm/xem-sửa/xóa ở cấp Chương, Chủ đề, Đơn vị kiến thức và Bài; sửa lỗi sinh mã khi thêm trực tiếp tại Chương.

## 3. Dữ liệu kèm theo
- 7 môn ngoài Toán: 636 bài mục lục, 494 nhóm YCCĐ, 1.813 yêu cầu.
- Toán: 149 bài, 73 nhóm YCCĐ, 272 yêu cầu; SHA-256 của `assets/seed-data.json`:
  `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.
- Tổng dữ liệu chương trình: 785 bài (636 + 149), 567 nhóm YCCĐ, 2.085 yêu cầu.
- 32 catalog entries (8 môn × 4 khối).

## 4. Build trên Windows
1. Giải nén ZIP.
2. Chạy `BUILD_FULL_INSTALLER_3_8_1.bat`.
3. Script kiểm tra Node/npm, syntax, dữ liệu, toàn bộ smoke tests, sau đó chạy electron-builder NSIS.
4. EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.8.1_Full_Setup.exe`.
5. Sao lưu dữ liệu người dùng trước khi cài; cài trực tiếp lên bản trước. Không gỡ/xóa AppData.

## 5. Trạng thái nghiệm thu
- `npm run test:all`: PASS 23/23 nhóm.
- `npm run test:381`: PASS.
- `node --check` cho `src/*.js`, `tests/*.js`, `tools/*.js`: PASS.
- ZIP source được kiểm tra toàn vẹn bằng `unzip -t`.
- Chưa tuyên bố đã build/launch EXE trên Windows. OAuth thực, API key riêng và mở DOCX bằng Word/MathType cần nghiệm thu trực tiếp trên Windows.

## 6. Lưu ý dữ liệu và liên kết
- Liên kết tự động/lexical/AI của các môn ngoài Toán vẫn mang trạng thái candidate hoặc unmapped và cần giáo viên môn học duyệt.
- Không tự sửa các nhóm Toán ngoài bốn chỉ định đã được giáo viên xác nhận ở v3.7.0.
- Một số mô đun tự chọn Công nghệ 9 có YCCĐ trong tài liệu chương trình nhưng chưa có mục lục sách riêng trong nguồn Kết nối tri thức; không tạo bài giả cho các mô đun chưa có nguồn.
- Mục lục hợp nhất không có locator trang in. Đối chiếu trang và bộ sách cụ thể trước khi dùng làm hồ sơ chính thức.
