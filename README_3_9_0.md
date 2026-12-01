# Phần mềm tạo ma trận Pro – Desktop V.3.9.0

## 1. Phạm vi phát hành
- Nâng cấp cộng dồn từ Desktop V.3.8.1; tiếp tục hỗ trợ 8 môn THCS lớp 6–9.
- Giữ nguyên App ID `vn.mathexampro.desktop`, đường dẫn `userData`, SQLite, schema ứng dụng và cơ chế backup trước cập nhật.
- Giữ nguyên bộ dữ liệu chương trình mặc định và các luồng quản lý chương trình/YCCĐ, ma trận, đặc tả, ngân hàng câu hỏi, tạo đề, trộn đề, DOCX và kết nối AI hiện có.
- Phiên bản package: `3.9.0`; NSIS `deleteAppDataOnUninstall=false`.

## 2. Phân hệ Giáo viên
1. Thêm trang **Phát hành đề cho học sinh** và nút chuyển phân hệ Giáo viên/Học sinh ở thanh đầu ứng dụng.
2. Chọn một trong 8 môn, khối 6–9, đề đã lưu và loại đề: giữa kỳ, cuối kỳ, thường xuyên, tuyển sinh hoặc HSG.
3. Tự lập cấu trúc thư mục `NganHangDe/<Môn>/<Loại đề>/Khoi_<khối>/`; tệp đề được ghi dạng JSON có cấu trúc, bao gồm bản câu hỏi trực tuyến và cấu hình phát hành.
4. Chọn trạng thái **Không thi** (mặc định), **Thi thử** hoặc **Kiểm tra lấy điểm**; thời lượng, số lượt, hạn hoàn thành, trộn câu, trộn đáp án, trộn phần và lưu kết quả đều cấu hình được.
5. Thời gian đề gốc được ưu tiên. Nếu đề gốc không có thời lượng, mặc định là 90 phút (giữa kỳ/cuối kỳ), 15 phút (thường xuyên), 120 phút (tuyển sinh/HSG). Giáo viên có thể sửa giờ/phút.
6. Khi đề có tự luận và được chuyển sang thi thử/kiểm tra, phần mềm yêu cầu giáo viên chuyển từng câu sang trắc nghiệm nhiều lựa chọn A–D hoặc trả lời ngắn, nhập nội dung/đáp án trực tuyến. Bản đề gốc không bị ghi đè.
7. Bảng giáo viên hiển thị cấu hình phát hành và kết quả đã lưu của học sinh.

## 3. Phân hệ Học sinh
- Hồ sơ làm bài: Trường, Lớp, Họ tên bắt buộc; Nơi thường trú không bắt buộc.
- Danh sách đề chỉ hiện đề được phép thi thử hoặc kiểm tra và còn hạn; nêu môn, khối, loại đề, thời lượng, hạn và số lượt còn lại.
- Bài làm có lựa chọn xem toàn đề hoặc theo từng phần, thanh đếm ngược `HH:MM:SS`, nút nộp bài và tự nộp khi hết giờ.
- Trình bày nội dung câu hỏi bằng Times New Roman, hỗ trợ công thức LaTeX/MathJax, MathML, bảng và hình ảnh nhúng trong nội dung đề.
- Luyện tập có phản hồi âm thanh tổng hợp khi chọn đáp án; chế độ kiểm tra không tiết lộ đúng/sai trong lúc làm.
- Chấm câu trắc nghiệm nhiều lựa chọn, đúng/sai theo số ý và cấu hình điểm môn học, trả lời ngắn; tự luận được chuyển đổi trước khi mở. Kết quả gồm số câu đúng, sai, điểm và trạng thái tự nộp.
- Kết quả, cấu hình phát hành và số lượt làm được đưa vào sao lưu dữ liệu người dùng; thông tin hồ sơ đang làm bài hiện thời không đưa vào tệp backup.

## 4. Cấu trúc thư mục ngân hàng đề
```text
NganHangDe/
  Toán/
    Kiem_tra_dinh_ky/Giua_ky/Khoi_9/
    Kiem_tra_dinh_ky/Cuoi_ky/Khoi_9/
    Kiem_tra_thuong_xuyen/Khoi_8/
    Tuyen_sinh/Khoi_9/
    Thi_HSG/Khoi_9/
  Ngữ văn/...
  Tiếng Anh/...
  Khoa học tự nhiên/...
  Lịch sử và Địa lí/...
  Tin học/...
  Công nghệ/...
  Giáo dục công dân/...
```
Tệp dữ liệu được lưu trong thư mục dữ liệu ứng dụng (`userData/NganHangDe`), không ghi đè đề Word gốc hoặc các tệp trong thư mục nguồn. Cấu hình tham chiếu bằng mã đề lưu trong workspace.

## 5. Cập nhật từ V.3.8.1
1. Sao lưu dữ liệu người dùng từ phiên bản cũ.
2. Đóng ứng dụng và chạy bộ cài đầy đủ V.3.9.0 (cùng App ID).
3. Mở ứng dụng. Ứng dụng tự tạo snapshot SQLite đã kiểm tra `quick_check` trước khi nâng version.
4. Để nạp bản backup đã chuẩn bị, vào **Sao lưu, khôi phục & cập nhật → Chọn bản sao lưu để khôi phục** và chọn `PHAN_MEM_TAO_MA_TRAN_PRO_USER_DATA_3.9.0_MIGRATED.json`.
5. Sau khi khôi phục, vào **Phát hành đề cho học sinh** kiểm tra từng cấu hình. Cả 5 đề đã lưu trong backup đang được đánh dấu **Không thi**, chưa có đề nào tự mở cho học sinh.

## 6. Build Windows
Trên máy Windows có Node.js 22 và Internet, giải nén source ZIP, chạy `BUILD_FULL_INSTALLER_3_9_0.bat`. Script chạy kiểm thử và mới đóng gói NSIS khi tất cả kiểm thử đạt. EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.9.0_Full_Setup.exe`.

**Lưu ý:** Trong môi trường tạo bản source hiện tại không có `node_modules` và không thể khởi chạy Windows GUI; do đó chưa tuyên bố đã tạo hoặc nghiệm thu EXE Windows. Hãy chạy script build trên máy Windows đích.

## 7. Giới hạn và lộ trình web
V.3.9.0 là bản Desktop, phân hệ Học sinh hiện hoạt động trên cùng workspace/SQLite cục bộ. Các trường Trường/Lớp/Họ tên là thông tin nhận diện trong bài làm, chưa phải tài khoản đăng nhập có xác thực. Đồng bộ cloud nhiều người dùng chưa được bật; không thể dùng bản Desktop hiện tại để cho nhiều học sinh ở các thiết bị khác nhau thi qua Internet.

Để phát hành web miễn phí cần triển khai backend và cổng web riêng: xác thực/ủy quyền giáo viên–học sinh, quản lý trường/lớp, cơ sở dữ liệu nhiều người dùng, lưu bài và giới hạn lượt ở server, chấm điểm server-side (không gửi đáp án đúng xuống trình duyệt), phân quyền dữ liệu theo trường/lớp, HTTPS, sao lưu/khôi phục và kiểm thử tải. Thiết kế dữ liệu phát hành trong V.3.9.0 là bước chuẩn bị, không phải dịch vụ cloud đã triển khai.
