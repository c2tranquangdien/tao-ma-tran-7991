# Rà soát dữ liệu Toán – các mục đề nghị giáo viên duyệt (V.3.7.0)

## Phạm vi đã được giáo viên chỉ định rõ

V.3.7.0 chỉ xác nhận trực tiếp bốn nhóm dưới đây. Các quan hệ cũ không nằm trong danh sách đã chỉ định tại đúng bốn nhóm này được lưu vào `supersededLessonYccdMappings` với trạng thái `superseded-by-teacher-directive`, để không tiếp tục hiển thị như quan hệ đang hoạt động. Đây là lịch sử có thể kiểm tra, không bị xóa khỏi dấu vết dữ liệu.

| Khối | Chủ đề hiển thị | Nội dung/đơn vị kiến thức | Bài được xác nhận |
|---|---|---|---|
| 6 | Số tự nhiên | Số tự nhiên và tập hợp các số tự nhiên. Thứ tự trong tập hợp các số tự nhiên | Bài 1. Tập hợp |
| 7 | Số hữu tỉ | Các phép tính với số hữu tỉ | Bài 2. Cộng, trừ, nhân, chia số hữu tỉ; Bài 3. Lũy thừa với số mũ tự nhiên của một số hữu tỉ |
| 7 | Số hữu tỉ | Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ | Bài 4. Thứ tự thực hiện các phép tính. Quy tắc chuyển vế |
| 9 | Phương trình và hệ phương trình | Phương trình và hệ phương trình bậc nhất hai ẩn | Bài 2. Giải hệ hai phương trình bậc nhất hai ẩn; Bài 3. Giải bài toán bằng cách lập hệ phương trình |

## Những bất thường khác cần thầy xác nhận trước khi sửa

Seed Toán có một số nhãn chủ đề có dấu hiệu bị cắt cụm hoặc trộn văn bản. Theo yêu cầu không tự sửa phần Toán ngoài danh sách được duyệt, các mục này được giữ nguyên trong dữ liệu hiện hành và chỉ đề xuất kiểm tra:

| Khối | ID YCCĐ | Nhãn đang có trong nguồn | Dấu hiệu cần kiểm tra |
|---|---|---|---|
| 7 | `yccd-g7-33` | Thu thập và tổ | Có thể là một phần của nhãn “Thu thập và tổ chức dữ liệu”; cần đối chiếu bản nguồn |
| 7 | `yccd-g7-34` | chức dữ liệu | Có thể là phần tiếp theo bị tách từ nhãn trên; không tự gộp |
| 7 | `yccd-g7-36` | Một số yếu tố xác | Có thể bị thiếu phần “suất”; cần đối chiếu bản nguồn |
| 8 | `yccd-g8-37` | Một đoạn văn dài bắt đầu bằng “hoặc chỉ đến được một trong hai vị trí…” | Có dấu hiệu nội dung mô tả/hoạt động bị đọc nhầm thành tên chủ đề; không tự rút gọn hoặc thay thế |
| 9 | `yccd-g9-69` | Phân tích và xử lí | Có thể là phần đầu của “Phân tích và xử lí dữ liệu”; cần đối chiếu bản nguồn |
| 9 | `yccd-g9-70` | dữ liệu | Có thể là phần tiếp theo bị tách từ nhãn trên; không tự gộp |

Các mục trên không được migration V.3.7.0 thay đổi. Cần thầy xác nhận tên chủ đề chính xác trước khi tạo migration kế tiếp.

## Quan hệ cũ ở đúng bốn nhóm được giáo viên chỉ định

V.3.7.0 lưu quan hệ lịch sử ở cấp từng bài/YCCĐ, rồi đặt đúng danh sách bài được thầy nêu thành quan hệ hoạt động `teacher-approved`. Ví dụ, các bài Bài 3 khối 6, Bài 1 khối 7 hoặc Bài 1 khối 9 nếu từng bị gán tự động cho bốn đơn vị này ở bản trước sẽ không còn nằm trong danh sách hoạt động của các đơn vị đó; chúng được lưu thành `superseded-by-teacher-directive`. Việc này không làm thay đổi YCCĐ khác hoặc bài học độc lập.

## Kiểm tra toàn vẹn

- Seed Toán: 149 bài / 73 nhóm YCCĐ; file seed không đổi SHA-256.
- 4/4 YCCĐ giáo viên chỉ định tìm thấy theo đúng ID, môn và khối.
- 6 bài học chỉ định (khối 6: 1; khối 7: 3; khối 9: 2) tồn tại trong seed cùng tên bài/chương đã ghi.
- Quan hệ hai chiều giữa bài và YCCĐ được tạo/cập nhật trong workspace; dòng ma trận đã lưu được đồng bộ tên chủ đề, đơn vị và danh sách bài.
- 69 nhóm YCCĐ Toán còn lại và seed JSON không bị chỉnh sửa.
