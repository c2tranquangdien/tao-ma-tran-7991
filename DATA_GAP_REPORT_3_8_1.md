# DATA GAP / ACCEPTANCE REPORT – V.3.8.1

## Đã khắc phục trong mã nguồn và dữ liệu gói
- Mục lục/YCCĐ Toán được phục hồi theo seed ổn định 149 bài, 73 nhóm, 272 yêu cầu. Danh mục môn Toán được sửa số đếm 0/0 về số thực tế khi khởi động workspace; các chỉnh sửa và phê duyệt của giáo viên được bảo toàn.
- Ngữ văn và Tiếng Anh chuyển sang cây Mục lục theo học kỳ I/II.
- Bộ chọn môn form Đề kiểm tra là native select và đồng bộ với môn toàn ứng dụng.
- Chọn YCCĐ bằng chuột trái, chọn cha để chọn nhánh con, bỏ chọn bằng click lần nữa.
- Cấu hình → ma trận → đặc tả và tệp dự án `.mepx` chứa đủ ba lớp dữ liệu.
- Tạo đề từ ngân hàng theo matrix blueprint với lấy ngẫu nhiên và cảnh báo thiếu số câu.
- Chủ đề Tin hiển thị số Ả Rập; Tiếng Anh gộp nhóm song ngữ; thêm CRUD ngân hàng theo Chương/Chủ đề/Đơn vị/Bài.
- Công nghệ 9 KNTT có bốn thư mục sách/mô đun tách biệt với 27 bài.

## Giới hạn nguồn dữ liệu cần giáo viên biết
1. Trong Library có source V.3.4.9 và hồ sơ v3.4.8, nhưng không tìm được ZIP v3.4.8 độc lập trong thư mục dự án hiện tại. Do đó không tuyên bố đã so sánh byte-to-byte với ZIP v3.4.8. Việc khôi phục Toán dựa vào seed Toán còn nguyên trong source v3.8.0, hash khớp manifest dự án.
2. Tài liệu mục lục tổng hợp không có số trang in cho toàn bộ bài. Các trang SGK cần đối chiếu bản sách thực tế của trường.
3. 291/636 bài ngoài Toán chưa có tham chiếu YCCĐ trực tiếp; 132/494 nhóm YCCĐ chưa có tham chiếu bài/chương trực tiếp; 9/101 Chương chính thức chưa có tham chiếu YCCĐ. Các candidate hiện tại không phải phê duyệt giáo viên.
4. Văn/Anh có quan hệ kỹ năng xuyên suốt; cần duyệt theo PPCT, không gán một kỹ năng làm quan hệ độc quyền nếu nguồn không nêu.
5. Công nghệ 9: nguồn YCCĐ liệt kê một số mô đun tùy chọn khác (công nghiệp, nông nghiệp, dịch vụ) nhưng tài liệu mục lục KNTT chi tiết của các lựa chọn đó không có đủ trong bộ nguồn. Không dựng bài giả cho những lựa chọn này.
6. Chương chính thức chỉ được tạo khi nguồn có cấu trúc chương. Trong bản mục lục Công nghệ 9, chỉ Chế biến thực phẩm có 2 chương; các mô đun khác được tổ chức theo học kỳ/sách/mô đun.
7. Những nhãn Toán có dấu hiệu bị tách/fragment ở ngoài bốn nhóm đã được giáo viên chỉ định chưa sửa; xem Math teacher review.

## AI / kết nối tài khoản
- V.3.8.1 không hoàn thiện Gemini OAuth consumer login. Gemini API key vẫn khác với đăng nhập web Gemini; nút web không cấp OAuth token cho ứng dụng.
- Bộ chọn AI 4 phương thức (Gemini OAuth, ChatGPT OAuth, Gemini API key, OpenAI API key) chưa hợp nhất. ChatGPT OAuth/PKCE có, API key Gemini/OpenAI có; đăng nhập Gemini consumer cần cấu hình OAuth project riêng.
- Live API và OAuth thực không được kiểm thử bằng credential cá nhân trong môi trường này.

## Acceptance còn pending
- Build NSIS và mở GUI trên Windows.
- Cài đè trực tiếp, kiểm chứng AppData/SQLite/saved matrices/questions/exams/teacher edits và safeStorage được giữ.
- Kiểm thử Word thật với OMML/MathType/OLE/drawing.
- Kiểm thử live Gemini/OpenAI API và ChatGPT OAuth trên tài khoản thật.
- Rà soát thủ công mapping YCCĐ với giáo viên từng môn trước khi phê duyệt.
