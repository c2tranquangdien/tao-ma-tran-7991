# Phần mềm tạo ma trận Pro – Desktop V.4.2.0

Bản cập nhật cộng dồn từ V.4.1.0, kế thừa toàn bộ nền chương trình, ma trận, ngân hàng câu hỏi/đề, AI và phát hành đề của V.4.1.0. Phạm vi 8 môn THCS lớp 6–9.

## Điểm mới V.4.2.0 – phân hệ học sinh
- Thêm nút **Làm mới giao diện** ở đầu và cuối trang làm bài để xử lý tình trạng giao diện bị treo nhẹ, hiển thị sai hoặc mất đồng bộ.
- Trước khi tải lại renderer, phần mềm thu thập các đáp án đang hiển thị, lưu đồng bộ workspace/SQLite và chỉ tải lại khi xác nhận lưu thành công.
- Khi mở lại, phần mềm khôi phục phiên đang làm từ `activeStudentSession`: giữ nguyên mã phiên, học sinh, đề, câu trả lời, tệp đính kèm, thời điểm bắt đầu, thời điểm kết thúc, thời gian còn lại và số lượt đã dùng.
- Nút làm mới **không gọi `startExam`**, không tăng số lần làm bài, không đặt lại đồng hồ, không xóa bản nháp và không gửi bài.
- Nếu hết giờ đúng lúc bấm làm mới, hệ thống sẽ tự nộp theo thời điểm kết thúc ban đầu.
- Nếu ghi dữ liệu không thành công, không tải lại; hiển thị lỗi và để học sinh tiếp tục trên màn hình hiện tại.
- Đồng bộ đồng bộ cuối bài nộp qua hàm flush workspace đồng bộ để tránh đóng trang trước khi dữ liệu được ghi.

## Tính năng học sinh đã có trong nhánh V.4.2.0
- Render công thức toán bằng MathJax offline từ bản đóng gói; hỗ trợ MathML/LaTeX và nội dung HTML an toàn.
- Phương án A–D ưu tiên rich HTML có nội dung, nếu `optionHtmls` là placeholder thì dùng nội dung thật trong `options` thay vì hiển thị dấu chấm.
- Phản hồi đúng/sai theo ba chế độ giáo viên cấu hình: phản hồi ngay, phản hồi sau khi nộp, hoặc chỉ tổng hợp điểm.
- Đề kiểm tra mặc định không lộ đáp án trước khi nộp.
- Câu trả lời ngắn và tự luận dùng chung rich editor, hỗ trợ công thức, bảng theo số dòng/cột, ảnh và gửi tạm từng câu.
- Bảng theo dõi trạng thái đáp án; nút gửi tạm không khóa câu trả lời; nút Gửi bài làm cuối mới khóa bài.
- Tự động lưu nháp có debounce; đồng bộ tức thời trước khi tải lại, rời trang hoặc nộp bài.
- Hạn chế lượt làm theo hồ sơ trường/lớp/họ tên; không khóa theo IP để hỗ trợ học sinh dùng chung máy.

## Cấu trúc và bảo toàn dữ liệu
- App ID `vn.mathexampro.desktop` không đổi.
- Giữ `deleteAppDataOnUninstall:false`, SQLite/userData và các thiết lập safeStorage.
- 8 môn THCS; seed Toán giữ nguyên 149 bài / 73 nhóm YCCĐ / 272 yêu cầu; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.
- Các trường mới chỉ bổ sung metadata phiên đang làm; không thay đổi cấu trúc đề, ngân hàng hoặc dữ liệu chương trình.
- Không dùng tệp JSON cũ để ghi đè dữ liệu SQLite hiện có. Sao lưu trực tiếp từ ứng dụng trước khi nâng cấp.

## Kiểm thử tự động
- `npm run test:all`: 27/27 nhóm PASS.
- `node --check` trên `src`, `tests`, `tools`: 50/50 tệp PASS.
- 268 ID giao diện, không có ID trùng.
- Kiểm thử mới `test:student-refresh`: xác nhận lưu đáp án, flush SQLite, tải lại renderer và khôi phục cùng phiên/đồng hồ/lượt làm mà không tăng attempt.

## Giới hạn cần nghiệm thu
- Nút làm mới khôi phục được khi renderer vẫn nhận sự kiện nhưng giao diện bị lỗi/đơ nhẹ. Nếu toàn bộ tiến trình ứng dụng hoặc Windows bị treo cứng, nút trong giao diện không thể nhận thao tác; cần khởi động lại ứng dụng và chọn Tiếp tục làm bài. Phiên vẫn được phục hồi từ bản nháp đã lưu gần nhất.
- Bộ cài EXE, cài đặt/nâng cấp, Microsoft Word/MathType, camera/thiết bị và runtime PDF/print vẫn cần thử trên Windows thật.
- Student portal vẫn là desktop local/SQLite, chưa phải dịch vụ web cloud hoặc thi đa thiết bị.
- Ba tệp đề Word thầy đề nghị dùng để kiểm thử chuyển đổi chưa xuất hiện trong danh sách tệp đính kèm ở phiên này; cần tải lên để kiểm tra trực tiếp parser với tài liệu của thầy.

## Build trên Windows
1. Giải nén ZIP vào một thư mục ngắn, ví dụ `C:\MEP\V4.2.0`.
2. Cài Node.js 22 x64.
3. Chạy `BUILD_FULL_INSTALLER_4_2_0.bat`.
4. Script sẽ cài dependencies, kiểm tra cú pháp, chạy 27 nhóm test và gọi Electron Builder/NSIS.
5. Bộ cài dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V4.2.0_Full_Setup.exe`.

Luôn xuất bản sao lưu từ ứng dụng trước khi cài đè. Không gỡ cài đặt với tùy chọn xóa dữ liệu người dùng.
