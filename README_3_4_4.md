# Phần mềm tạo ma trận Pro – Desktop V.3.4.4

## Gói cập nhật
Bản mã nguồn này cập nhật ứng dụng desktop từ nhánh 3.4.3 lên 3.4.4. Đây là source package, không phải bộ cài `.exe` đã build sẵn.

## Nội dung mới

1. Mẫu import ngân hàng câu hỏi được thay bằng đúng tệp người dùng cung cấp, gồm 12 cột và bộ mã câu `TN4`, `ĐS`, `TLN`, `TL`, `GC`, `SX`.
2. Tự sinh mã câu theo Dạng–Khối–Chương–Bài–Số thứ tự; kiểm tra mã trùng không phân biệt hoa/thường; vẫn nhận mã dạng cũ khi nhập dữ liệu cũ.
3. Nút thêm tại Chương/Bài kế thừa đúng ngữ cảnh và bỏ qua các cột tương ứng.
4. Bảng xem trước import cho phép sửa dữ liệu trước khi lưu; Ghi chú chứa chế độ chấm Đ/S hoặc rubric tự luận.
5. Dataset chương trình `subject-curriculum.json` nâng lên 1.4.1, gồm 637 mục lục, 407 nhóm YCCĐ/1.633 biểu hiện và 39 thành tố năng lực có mã cho 8 môn.
6. Cơ chế nhập dữ liệu làm mới các bản ghi theo ID ổn định và giữ dữ liệu Toán seed cũng như một số phê duyệt/chỉnh sửa của giáo viên.

## Cách cài/cập nhật trên Windows

1. Sao lưu Workspace bằng chức năng Sao lưu dữ liệu và giữ một bản SQLite dự phòng.
2. Giải nén toàn bộ source vào một thư mục mới; không chép đè trực tiếp thư mục dữ liệu AppData.
3. Kiểm tra `VERSION_3_4_4.txt` và xác nhận `src/index.html` hiển thị `V.3.4.4`.
4. Chạy `BUILD_UPDATE_EXE_3_4_4.bat` trên Windows có Node.js LTS và kết nối mạng để cài dependencies/build.
5. Script sẽ chạy syntax checks, `npm run test:all`, kiểm tra asset mẫu và build Windows NSIS x64. Nếu bất kỳ bước nào thất bại, quá trình dừng và không được cài gói chưa đạt.
6. Cài bản cập nhật, mở ứng dụng, nhập dataset 1.4.1 bằng chức năng Nạp dữ liệu (chọn tệp `assets/subject-curriculum.json` đã copy ra thư mục dễ tìm), kiểm tra báo cáo nhập và dữ liệu 7 môn.
7. Kiểm tra lại Toán, ma trận/đề/ngân hàng cũ trước khi tiếp tục làm việc.

## Lưu ý về dữ liệu

- Toán: dữ liệu chuẩn hóa trong `assets/seed-data.json` được giữ nguyên.
- 7 môn mới: 637 mục lục được trích xuất từ tài liệu mục lục người dùng cung cấp; 407 nhóm YCCĐ/1.633 biểu hiện từ 7 chương trình môn học; 39 thành tố năng lực/mã viết tắt từ tài liệu năng lực 8 môn.
- Liên kết YCCĐ–bài và mức độ/năng lực là đề xuất có trạng thái chờ giáo viên duyệt; không phải tất cả đã được xác nhận chính thức. Xem `DATA_REPORT_1_4_1.md`.
- Tài liệu mục lục chưa cho số trang SGK; Tin học 8–9 có lựa chọn A/B; Công nghệ 9 còn thiếu mục lục bài chi tiết cho một số mô-đun tự chọn. Không đánh dấu hoàn tất các phần này.

## Kiểm thử

Chạy `npm run test:all`. Bộ kiểm thử gồm 7 nhóm: trộn đề, điểm đúng/sai, dữ liệu 8 môn, hợp đồng Gemini API, định dạng Markdown/LaTeX/OMML, quy trình DOCX/ma trận/đặc tả, import 12 cột/mã dạng mới/kế thừa Chương-Bài.

## Chưa được xác nhận trong môi trường tạo source

- Build Windows `.exe` chưa chạy tại môi trường này vì thiếu Electron/native Windows toolchain.
- Chưa thực hiện GUI end-to-end trên máy Windows và Word; cần chạy checklist sau cài đặt.
- Chưa có API key riêng của người dùng để thử gọi Gemini/OpenAI thật.

## Nguồn gốc dữ liệu và bảo toàn Toán

Mười tệp nguồn do giáo viên gửi trong lần cập nhật này được giữ nguyên tại `assets/source-originals/`. Bộ dữ liệu 1.4.1 chỉ làm mới 7 môn còn lại; các thao tác import khởi tạo/thủ công đều loại trừ catalog, bài, YCCĐ và từ điển năng lực Toán, đồng thời giữ các phê duyệt thủ công hiện có.

Báo cáo dữ liệu chi tiết: `DATA_REPORT_1_4_1.md`. Báo cáo kiểm thử: `QA_REPORT_3_4_4.txt`.
