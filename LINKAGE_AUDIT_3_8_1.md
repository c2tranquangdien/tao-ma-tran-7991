# KIỂM TOÁN LIÊN KẾT – V.3.8.1

## Phạm vi
- 8 môn THCS, lớp 6–9; 32 tổ hợp môn–khối.
- 7 môn ngoài Toán: 636 bài, 494 nhóm YCCĐ, 1.813 biểu hiện/yêu cầu.
- Toán: 149 bài, 73 nhóm YCCĐ, 272 yêu cầu; seed không đổi.

## Kiểm tra tham chiếu hai chiều ở 7 môn ngoài Toán

| Môn | Bài | Bài có liên kết YCCĐ trực tiếp | Bài chưa có liên kết trực tiếp | Nhóm YCCĐ | Nhóm có tham chiếu bài/chương | Nhóm chưa có tham chiếu trực tiếp |
|---|---:|---:|---:|---:|---:|---:|
| Ngữ văn | 40 | 40 | 0 | 12 | 12 | 0 |
| Tiếng Anh | 48 | 48 | 0 | 16 | 16 | 0 |
| Khoa học tự nhiên | 195 | 66 | 129 | 126 | 124 | 2 |
| Lịch sử và Địa lí | 162 | 71 | 91 | 231 | 141 | 90 |
| Tin học | 75 | 10 | 65 | 35 | 9 | 26 |
| Công nghệ | 74 | 70 | 4 | 34 | 21 | 13 |
| GDCD | 42 | 40 | 2 | 40 | 39 | 1 |
| **Tổng** | **636** | **345** | **291** | **494** | **362** | **132** |

Các phép đếm trên phản ánh sự tồn tại của ID liên kết hoặc tham chiếu chương/chủ đề trong dữ liệu. Chúng **không** chứng minh quan hệ đã được giáo viên phê duyệt. Các trạng thái candidate/unmapped vẫn giữ nguyên.

## Chương chính thức
- Có 101 node Chương chính thức trong TOC đã trích xuất (Toán được quản lý trong seed riêng; bảng này chỉ xét 7 môn khác).
- 92 node có ít nhất một tham chiếu YCCĐ cấp Chương; 9 node chưa có tham chiếu.
- Tin học không có node Chương chính thức; các tiêu đề A–F/1–6 được xem là Chủ đề chương trình.
- Ngữ văn và Tiếng Anh dùng cấu trúc học kỳ; không thêm Chương giả.

## Tiếng Anh
- Mỗi khối 6–9 có đúng bốn nhóm YCCĐ song ngữ: Listening (Nghe), Speaking (Nói), Reading (Đọc), Writing (Viết).
- Tổng 16 nhóm, 46 yêu cầu được gắn trong các nhóm theo nguồn đã gộp đoạn xuống dòng.
- Liên kết kỹ năng có tính xuyên suốt; giáo viên cần kiểm tra theo PPCT và bài học cụ thể trước khi kết luận quan hệ độc quyền.

## Công nghệ 9 – Kết nối tri thức
| Sách/mô đun | Bài | Số Chương chính thức trong TOC | Trạng thái liên kết YCCĐ |
|---|---:|---:|---|
| Định hướng nghề nghiệp | 5 | 0 | Candidate |
| Mô đun Lắp đặt mạng điện trong nhà | 7 | 0 | Candidate |
| Mô đun Trồng cây ăn quả | 8 | 0 | Candidate |
| Mô đun Chế biến thực phẩm | 7 | 2 | Candidate |

Cả bốn nhóm bài có tham chiếu tới YCCĐ tương ứng trong dữ liệu hiện hành, nhưng các mapping vẫn là candidate cần giáo viên bộ môn duyệt. Các lựa chọn mô đun khác trong tài liệu YCCĐ không có mục lục sách KNTT chi tiết trong bộ nguồn này, nên không tự tạo bài hoặc ép liên kết.

## Toán
- Seed: 149 bài / 73 nhóm / 272 yêu cầu; hash giữ nguyên.
- Bốn nhóm liên kết do giáo viên chỉ định ở V.3.7.0 được giữ trạng thái `teacher-approved`.
- 69 nhóm còn lại không bị thay đổi quan hệ trong migration v3.8.1.
- Các nhãn chủ đề Toán còn nghi vấn trong báo cáo Math review vẫn chờ giáo viên xác nhận.

## Kết luận
Không có căn cứ để tuyên bố toàn bộ liên kết đã chính xác tuyệt đối hoặc tất cả đã được phê duyệt. Các node không đủ căn cứ vẫn cần hiển thị “Chưa phân loại/Chờ duyệt”; không tự gán quan hệ nhằm đạt coverage 100%.
