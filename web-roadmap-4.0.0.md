# Lộ trình đưa Phần mềm tạo ma trận Pro lên web miễn phí

V4.0.0 vẫn là ứng dụng desktop local. Muốn phục vụ giáo viên/học sinh trên Internet, cần xây một backend web riêng; không được chỉ mở cổng HTTP cho DB desktop hoặc gửi đáp án đúng xuống trình duyệt học sinh.

## Kiến trúc mục tiêu
- Web client responsive cho giáo viên và học sinh.
- Backend API có xác thực, RBAC, tenancy theo trường/lớp và phân quyền theo vai trò.
- Cơ sở dữ liệu đa người dùng; lưu ngân hàng, đề, bản online, bài làm, lịch sử chỉnh sửa và liên kết chương trình.
- Object storage cho hình ảnh, tệp đề và bài tự luận đính kèm.
- Chấm điểm khách quan ở server; câu tự luận chuyển trạng thái chờ giáo viên chấm.
- Không gửi answer key/rubric đáp án cho client trước thời điểm được phép xem lại.
- Kiểm soát thời gian, hạn làm, số lượt và chống gửi lặp tại server, không chỉ dựa trên JavaScript countdown.
- HTTPS, audit logs, rate limits, chống lạm dụng, mã hóa bí mật, sao lưu và phục hồi.

## Các giai đoạn
1. Chuẩn hóa domain model: school, class, teacher, student, subject, grade, exam, publication, attempt, answer, result, attachments.
2. API và xác thực: teacher/student sessions, RBAC, tenant boundaries, password reset/SSO policy.
3. Ngân hàng và phát hành: versioned exam copies, preview, draft/published/closed states, safe document storage.
4. Thi trực tuyến: server timer, deadline, attempt enforcement, randomization with persisted question mapping, auto-submit, reconnection policy.
5. Kết quả: server grading, manual rubric for essays, controlled answer review, analytics.
6. Pilot: một trường/một khối/một môn, test tải đồng thời, kiểm thử bảo mật và kiểm tra phục hồi.
7. Mở rộng miễn phí: chi phí hosting, dung lượng media, giới hạn rate, chống bot và chính sách lưu dữ liệu cần được tính trước.

## Không được giả định
- OAuth ChatGPT không thay thế đăng nhập giáo viên/học sinh vào website.
- API key OpenAI/Gemini của giáo viên không được nhúng vào trình duyệt hoặc chia sẻ cho học sinh.
- Local SQLite không tự trở thành database đa người dùng khi công khai cổng truy cập.
- Client-side shuffle/timer không đủ để bảo vệ kỳ thi có điểm chính thức.
