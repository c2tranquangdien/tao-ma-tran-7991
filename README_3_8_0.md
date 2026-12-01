# PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.8.0

## Bản nguồn cập nhật cộng dồn
V.3.8.0 được xây dựng tiếp trên source V.3.7.0. Giữ nguyên App ID `vn.mathexampro.desktop`, schema chương trình 1.4.1, cấu trúc môn 1.8.4, thư mục dữ liệu người dùng, SQLite, cài đặt API/safeStorage, đề, ma trận, ngân hàng, chỉnh sửa và phê duyệt của giáo viên. NSIS đặt `deleteAppDataOnUninstall: false`.

## Thay đổi chính
- Sửa lỗi chuyển môn gọi hàm không tồn tại `fillSubjectDependent349`; bộ chọn môn toàn cục có sẵn 8 môn ngay trong HTML, được đồng bộ với Mục lục, YCCĐ và các vùng cấu hình/biên soạn.
- Khôi phục đường hiển thị seed Toán hiện có: 149 bài, 73 nhóm YCCĐ, 272 biểu hiện yêu cầu. File seed Toán giữ nguyên SHA-256; bộ đánh số chủ đề/đơn vị áp dụng trong workspace khi nạp/lưu, không viết lại file seed gốc.
- Đặt YCCĐ trước Mục lục chương trình; chuẩn hóa import YCCĐ theo 6 cột. Các cột có cấu trúc riêng từng môn được đọc đúng vị trí nguồn; đơn vị kiến thức được đánh số; nội dung con giữ dạng gạch đầu dòng.
- Tái cấu trúc Mục lục theo chương chính thức hoặc thư mục học kỳ; không sinh chương giả. Tên Unit/Bài của Tiếng Anh giữ tiếng Anh.
- Thêm gợi ý AI cho quan hệ bài học–YCCĐ và chương/đề mục–chủ đề. Gợi ý không tự được phê duyệt; giáo viên có thể rà soát/chỉnh sửa.
- Bổ sung menu chuột phải Edit/Add/Delete, tô sáng dòng đang chọn, chọn thư mục cha và hộp xác nhận xóa.
- Hai chế độ ngân hàng câu hỏi: (1) Chương–Bài; (2) Chủ đề–Đơn vị kiến thức. Mỗi chế độ có mẫu DOCX 12 cột; liên kết dùng số thứ tự và ID YCCĐ, có nhập tại từng nhánh.
- Bổ sung luồng cấu hình ma trận để chọn câu từ ngân hàng theo node/YCCĐ đã liên kết.
- Bổ sung điều khiển chọn mô hình/suy luận cho AI API hiện có và ChatGPT OAuth/PKCE; Gemini API có thể lấy danh sách mô hình khả dụng tùy quyền của API key.

## Dữ liệu được đóng gói
- 8 môn THCS, lớp 6–9: 32 tổ hợp môn–khối.
- Toán: 149 bài, 73 nhóm YCCĐ, 272 biểu hiện; seed bất biến.
- 7 môn còn lại: 621 bài, 494 nhóm YCCĐ, 1.813 biểu hiện; 16 đoạn nối dòng của tài liệu Tiếng Anh đã được ghép lại đúng câu nguồn, không xóa yêu cầu.
- Tổng hợp 8 môn: 770 bài, 567 nhóm YCCĐ và 2.085 biểu hiện.
- Quan hệ không phải Toán: 323/621 bài có tham chiếu YCCĐ; 386/494 nhóm YCCĐ có tham chiếu bài/chương/đề mục; các quan hệ đều cần giáo viên bộ môn duyệt, không coi là chính thức.

## Bốn mẫu nhập kèm theo
1. `assets/MAU_IMPORT_YCCD.docx` – 6 cột, có hướng dẫn mạch/chủ đề/đơn vị/YCCĐ.
2. `assets/MAU_IMPORT_CHUONG_TRINH.docx` – 5 cột, có hướng dẫn chương, học kỳ, bài và 2 cột liên kết tham chiếu.
3. `assets/MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_1.docx` – Chương–Bài, 12 cột.
4. `assets/MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_2.docx` – Chủ đề–Đơn vị kiến thức, 12 cột.

Giữ nguyên tiêu đề/thứ tự cột. Chỉ các liên kết giáo viên duyệt mới được đánh dấu `teacher-approved`.

## Cài đặt trên Windows
1. Giải nén source ZIP vào một thư mục mới.
2. Cài Node.js 22 LTS và kết nối Internet.
3. Chạy `BUILD_FULL_INSTALLER_3_8_0.bat` bằng quyền người dùng thông thường.
4. Script tự cài dependencies, kiểm tra data/hash, cú pháp, chạy 22 nhóm kiểm thử rồi tạo NSIS installer.
5. EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.8.0_Full_Setup.exe`.
6. Sao lưu dữ liệu người dùng trước khi nâng cấp. Cài đè một lần lên bản cũ cùng App ID; không cần cài các bản trung gian.

## Giới hạn nghiệm thu hiện tại
- Gói ở đây là **source ZIP**, chưa phải file EXE đã build. Môi trường tạo source hiện tại không phải Windows nên chưa xác nhận build/launch NSIS trên máy giáo viên.
- ChatGPT OAuth/PKCE có trong ứng dụng; `Continue with Google` chỉ xuất hiện trên trang đăng nhập OpenAI khi tài khoản ChatGPT có liên kết Google.
- Gemini Web chỉ mở trang Gemini. **Chưa có Gemini OAuth add-in/backend login**, và tab chọn AI chưa hợp nhất đủ 4 phương thức theo yêu cầu (Gemini OAuth, ChatGPT OAuth, Gemini API key, OpenAI API key). Hiện các lựa chọn API key và ChatGPT OAuth nằm ở các khu vực cấu hình riêng. Để hoàn tất cần Google Cloud project, OAuth client ID, redirect/callback đã cấu hình và consent screen do chủ tài khoản quản lý.
- Chưa chạy OAuth/API trực tiếp bằng tài khoản/key riêng của giáo viên và chưa kiểm tra file DOCX trong Microsoft Word desktop/MathType trên Windows.
