# PROJECT MEMORY – PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.4.0.0

## Baseline / bất biến
- Desktop version `4.0.0`, cumulative từ V.3.9.0, dựa trên hồ sơ V.3.8.1.
- App ID `vn.mathexampro.desktop`; app schema `1.4.1`; subject structure `1.8.5`.
- Phạm vi 8 môn THCS lớp 6–9. Giữ nguyên SQLite/userData, ma trận, đặc tả, ngân hàng, đề gốc, đề trộn, cấu hình AI, chỉnh sửa và phê duyệt giáo viên.
- Seed Toán bất biến: 149 lessons / 73 YCCĐ groups / 272 requirements; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.
- Bảy môn còn lại: 636 TOC / 494 YCCĐ groups / 1,813 requirements.
- NSIS `deleteAppDataOnUninstall:false`.

## V.4.0.0 source modules
- `src/ai-web-search.js`: nguồn web dự phòng, xác thực URL/URL allowlist, xây snippet nguồn.
- `src/chatgpt-siwc.js`: ChatGPT plan OAuth/PKCE; không đồng nhất với API key hay Word Add-in.
- `src/main.js`: OpenAI Responses API với `tool_choice:auto`, tìm kiếm dự phòng khi web_search không được xác nhận; ghi DOCX an toàn và tự mở.
- `src/app.js`: xuất toàn bộ YCCĐ, xuất mục lục, thống kê ma trận/ngân hàng, AI chuyên gia theo môn, tab tạo đề từ ngân hàng.
- `src/curriculum-ui-3.4.9.js`: cây YCCĐ/TOC, context CRUD, gợi ý liên kết AI chờ duyệt.
- `src/custom-assessment-tree.js`: cấu trúc tự tạo cho Mẫu 2 ma trận / Mẫu 3 ngân hàng, CRUD và đếm liên kết.
- `src/student-portal-3.9.0.js`: cấu hình phát hành, bản đề online riêng, chuyển tự luận, editor rich text, preview/teacher tryout, hồ sơ học sinh, timer, submit, results/review.

## Quy tắc liên kết
- Chủ đề có thể liên kết nhiều chương và ngược lại; đơn vị kiến thức có thể liên kết nhiều bài và ngược lại; bài học có thể liên kết nhiều YCCĐ.
- Đề xuất AI luôn là pending/candidate; chỉ giáo viên bấm chấp thuận mới trở thành teacher-approved.
- Không tự sinh chương hình thức cho môn tổ chức theo học kỳ/chủ đề. Cấu trúc vẫn theo chương trình thực tế từng môn.
- Cây tự tạo Mẫu 2/Mẫu 3 dùng chung một danh mục tùy chỉnh; đây là lớp quản lý cấu trúc tùy chỉnh, chưa thay thế hoàn toàn mọi cây dữ liệu gốc cũ.

## Xuất/import DOCX
- `writeDocxFileSafely` tạo tên mới khi trùng, ghi tệp tạm bằng `wx`, rename nguyên tử, kiểm tra file/size, thử mở file; fallback ghi đè nếu không còn tên dự phòng.
- Xuất YCCĐ lấy tất cả nhóm của môn/khối đang chọn; xuất TOC lấy môn/khối/học kỳ đang chọn.
- Ngân hàng có 2 schema 12 cột Chương–Bài và Chủ đề–Đơn vị; schema lạ phải xem/chỉnh trước khi lưu.
- Không tuyên bố MathType/OLE đã nghiệm thu bằng test tự động. Cần chạy Word/MathType trên Windows.

## AI
- Default provider OpenAI; auth mode ChatGPT plan khi được app cấp quyền; API key là cơ chế riêng.
- Responses web search dùng `tool_choice:auto`; nếu không có `web_search_call`, thử tìm nguồn độc lập rồi đưa nguồn vào prompt. Nếu không lấy được URL, trạng thái không được ghi “đã tra cứu”.
- Không khẳng định gói ChatGPT cho phép API sử dụng; không tự tạo API key; không lưu token trong DB thông thường/log/renderer.

## Student portal boundary
- Chạy local trong workspace/SQLite. Hồ sơ trường/lớp/họ tên là nhận diện, không phải xác thực tài khoản.
- Hết giờ tự nộp; học sinh có nút gửi bài; xem lại chỉ khi config `allowReview=true`.
- Câu tự luận ở chế độ giữ nguyên là chờ chấm, không tự động cho điểm.
- Chưa phải cloud/multi-device; không gửi đáp án đến nhiều trình duyệt qua server trong V4.0.0.

## QA / acceptance
- `npm run test:all`: 25/25 groups PASS trong môi trường Node hiện có.
- `node --check` tất cả JS trong src/tests/tools PASS.
- ZIP integrity PASS sau khi đóng gói.
- Chưa build NSIS/EXE, chưa chạy Windows GUI/upgrade, chưa xác minh live API/OAuth và Word/MathType runtime.

## Next release
- Tiếp tục từ V4.0.0. Trước khi phát triển V4.0.1 cần xử lý mọi lỗi thực tế từ Windows acceptance, sau đó triển khai backend web đa người dùng riêng biệt theo `references/web-roadmap-4.0.0.md`.
