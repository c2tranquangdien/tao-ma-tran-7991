# Quy tắc liên kết chương trình – YCCĐ – ma trận V.4.0.0

## Nguyên tắc theo dữ liệu nguồn
- Giữ cấu trúc riêng của từng môn/khối/bộ sách; không ép mọi môn theo cùng một cây Chương–Bài.
- Quan hệ Chủ đề ↔ Chương là nhiều-nhiều.
- Quan hệ Đơn vị kiến thức ↔ Bài học là nhiều-nhiều.
- Quan hệ Bài học → YCCĐ cho phép một bài có nhiều YCCĐ; một YCCĐ có thể được tham chiếu từ nhiều bài nếu nguồn và phê duyệt của giáo viên cho phép.
- Cần giữ metadata môn, khối, sách, học kỳ, chương/mô-đun để tránh ghép chéo dữ liệu giữa môn hoặc khối.

## Trạng thái đề xuất
- `candidate` / `pending`: AI hoặc hệ thống gợi ý; chưa phải liên kết chính thức.
- `teacher-approved`: giáo viên đã duyệt rõ ràng.
- `rejected` / `archived`: đề xuất bị từ chối hoặc liên kết cũ đã được thay thế.
- Không tự động nâng mọi liên kết được suy đoán bằng từ khóa lên `teacher-approved`.

## Quy trình giáo viên
1. Chọn môn, khối, bộ sách/học kỳ.
2. Chọn cây nguồn cần rà soát: Chương–Bài, Chủ đề–Đơn vị, hoặc cấu trúc kết hợp.
3. AI tạo gợi ý kèm căn cứ văn bản/nguồn đang có; giáo viên có thể sửa, thêm, xóa từng liên kết.
4. Giáo viên kiểm tra nội dung và bấm chấp thuận mới ghi vào tập liên kết chính thức.
5. Cấu hình ma trận đọc dữ liệu sau duyệt; mục chưa duyệt phải thể hiện rõ là chưa xác nhận.

## Giới hạn V4.0.0
Cây tự tạo ở mẫu 2/3 chia sẻ danh mục cấu trúc tùy chỉnh và đồng bộ các lựa chọn tương ứng. Nó chưa thay thế hoàn toàn các mô hình seed cũ ở mọi môn. Những liên kết có nguồn không rõ hoặc khác phiên bản sách cần giáo viên kiểm tra thủ công trước khi dùng cho ma trận/đề chính thức.
