# PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.7.0

## Bản cập nhật tích lũy
V.3.7.0 kế thừa V.3.6.0 và tập trung sửa triệt để bộ chọn môn ở Mục lục/YCCĐ, khôi phục quan hệ cây thư mục, chỉnh đúng bốn nhóm phân loại Toán do giáo viên chỉ định và hoàn thiện luồng đăng nhập ChatGPT qua Sign in with ChatGPT.

## Thay đổi chính

1. **Bộ chọn môn Mục lục/YCCĐ:** luôn có đủ 8 môn từ HTML, không phụ thuộc vào thời điểm tải SQLite/seed; dùng native `<select>` hiển thị trực tiếp với 8 nhãn môn rõ ràng (không phụ thuộc menu JavaScript tùy biến); đồng bộ `db.currentSubject`, bộ chọn cấu hình, ma trận và các trang liên quan. Giữ môn tùy chỉnh nếu workspace có.
2. **Sửa lỗi dropdown trống:** khôi phục option chuẩn nếu dữ liệu cũ đã làm rỗng hoặc đổi nhãn option; nếu trạng thái tải còn chậm, chọn hiện hành được giữ và đồng bộ sau khi workspace sẵn sàng.
3. **Cây thư mục:** đường nối dọc và nhánh ngang hiển thị ở cấp gốc, chương, bài, chủ đề, nội dung và nhánh con; biểu tượng thư mục được giữ nhất quán ở Mục lục, YCCĐ, ma trận và ngân hàng.
4. **Toán theo chỉ định trực tiếp:** migration phiên bản hóa cập nhật đúng bốn YCCĐ, liên kết bài hai chiều, chủ đề/đơn vị và các dòng ma trận đã lưu; không sửa 69 nhóm YCCĐ Toán còn lại. Seed Toán được giữ nguyên byte-for-byte; migration chạy trên workspace người dùng.
5. **Đánh dấu liên kết:** chỉ cặp bài–YCCĐ mà giáo viên đã chỉ định rõ mới được `teacher-approved`; liên kết cũ không nằm trong danh sách bài được chỉ định tại đúng bốn nhóm này được lưu vào `supersededLessonYccdMappings` với trạng thái `superseded-by-teacher-directive` và loại khỏi danh sách quan hệ hoạt động; lịch sử vẫn còn để kiểm tra. Nhóm có quan hệ chờ duyệt không bị hiển thị nhầm thành “Giáo viên xác nhận”.
6. **ChatGPT Sign in with ChatGPT:** mở trình duyệt hệ thống theo OAuth/PKCE loopback. Tại trang OpenAI, chọn `Continue with Google` nếu tài khoản ChatGPT của giáo viên đã liên kết Google. Token được mã hóa trong Electron safeStorage; không lấy mật khẩu, cookie hoặc phiên đăng nhập Word/PowerPoint.
7. **Quyền ChatGPT plan riêng biệt:** đăng nhập danh tính và quyền sử dụng gói ChatGPT là hai quyền khác nhau. Ứng dụng chỉ dùng ChatGPT plan nếu token response trả về `chatgpt.tokens.use.direct` và tài khoản/ứng dụng đủ điều kiện. Nếu không được cấp quyền, vẫn có thể dùng OpenAI API key hoặc Gemini API.
8. **An toàn phản hồi:** không nhận câu trả lời ChatGPT stream chưa có `response.completed`; `response.incomplete` hoặc luồng bị ngắt được báo là chưa hoàn tất.
9. **AI Web Search:** tiếp tục hỗ trợ OpenAI Responses `web_search` và Gemini Google Search, citations URL và nguồn tham khảo trong DOCX. Web chỉ bổ sung thông tin, không ghi đè YCCĐ/ma trận đã duyệt.

## Bốn phân loại Toán theo yêu cầu của giáo viên

| Khối | YCCĐ / Nội dung | Bài được giáo viên xác nhận |
|---|---|---|
| 6 | Số tự nhiên và tập hợp các số tự nhiên. Thứ tự trong tập hợp các số tự nhiên | Bài 1. Tập hợp |
| 7 | Các phép tính với số hữu tỉ | Bài 2. Cộng, trừ, nhân, chia số hữu tỉ; Bài 3. Lũy thừa với số mũ tự nhiên của một số hữu tỉ |
| 7 | Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ | Bài 4. Thứ tự thực hiện các phép tính. Quy tắc chuyển vế |
| 9 | Phương trình và hệ phương trình bậc nhất hai ẩn | Bài 2. Giải hệ hai phương trình bậc nhất hai ẩn; Bài 3. Giải bài toán bằng cách lập hệ phương trình |

Những liên kết cũ trong chính bốn nhóm này nhưng không nằm trong danh sách bài thầy chỉ định được lưu vào `supersededLessonYccdMappings` với trạng thái `superseded-by-teacher-directive`, rồi loại khỏi các quan hệ đang hoạt động để không còn xuất hiện sai dưới chủ đề. Dữ liệu lịch sử không bị xóa. Các nhóm Toán ngoài bốn chỉ định không bị thay đổi.

## Những điểm còn cần giáo viên Toán duyệt

Kiểm tra seed cho thấy một số nhãn chủ đề Toán có dấu hiệu bị tách dòng/tách cụm, ví dụ khối 7 “Thu thập và tổ” / “chức dữ liệu”, “Một số yếu tố xác…”; khối 9 “Phân tích và xử lí” / “dữ liệu”. V.3.7.0 không tự gộp hoặc đổi các nhóm này vì thầy yêu cầu mọi chỉnh sửa Toán ngoài bốn chỉ định phải xin phép trước. Danh sách đề xuất nằm trong `reports/LINKAGE_AUDIT_3_7_0.md`.

## Đăng nhập ChatGPT bằng Google

1. Vào **Trí tuệ nhân tạo → Đăng nhập AI bằng web**.
2. Đọc và xác nhận phần quyền riêng tư.
3. Bấm **Tiếp tục với ChatGPT**. Phần mềm mở trình duyệt hệ thống, không nhúng Add-in Word vào ứng dụng.
4. Ở trang OpenAI, chọn `Continue with Google` nếu tài khoản ChatGPT của thầy đã liên kết với Google; nếu không, dùng phương thức đăng nhập ChatGPT phù hợp.
5. Đọc và chọn riêng quyền sử dụng ChatGPT plan nếu OpenAI hiển thị và tài khoản/ứng dụng đủ điều kiện.
6. Quay lại phần mềm; chọn **Tài khoản ChatGPT đã kết nối** trong phương thức OpenAI. Nếu chỉ đăng nhập danh tính mà chưa được cấp plan scope, phần mềm không gọi ChatGPT plan và sẽ hướng dẫn dùng API key hoặc cấp lại quyền.

Không có bảo đảm mọi tài khoản/ứng dụng sẽ được cấp plan usage. Quyền và giới hạn do OpenAI quyết định; người dùng có thể quản lý mức sử dụng trong ChatGPT Settings → Usage. Xem `references/chatgpt-siwc-eligibility.md`.

## Dữ liệu và tương thích
- App ID: `vn.mathexampro.desktop` (không đổi).
- App schema: 1.4.1; subject structure version: 1.8.4.
- 8 môn THCS lớp 6–9; 7 môn ngoài Toán: 621 mục lục, 494 nhóm YCCĐ, 1.829 biểu hiện.
- Seed Toán: 149 bài, 73 nhóm YCCĐ; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e` (không đổi).
- Giữ SQLite, userData, ma trận, đề, ngân hàng, API settings và dữ liệu giáo viên.
- Bộ cài không xóa AppData khi gỡ cài (`deleteAppDataOnUninstall:false`). Vẫn nên sao lưu trước khi cập nhật.

## Build Windows
1. Giải nén ZIP vào một thư mục mới.
2. Mở thư mục dự án và chạy `BUILD_FULL_INSTALLER_3_7_0.bat`.
3. Script tự cài dependency, kiểm tra metadata/hash, chạy cú pháp JavaScript và 21 nhóm smoke tests trước khi đóng gói NSIS.
4. EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.7.0_Full_Setup.exe`.

Mã nguồn và smoke tests đã được kiểm tra trong môi trường phát triển. Cần build/cài đè, mở giao diện trên Windows, thử đăng nhập ChatGPT/Google thật, gọi API và mở DOCX/MathType trên máy Windows trước khi nghiệm thu cuối.
