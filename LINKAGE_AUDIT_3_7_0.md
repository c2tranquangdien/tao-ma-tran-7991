# Báo cáo liên kết chương – bài – chủ đề – YCCĐ V.3.7.0

## 1. Phần Toán đã được giáo viên xác nhận

V.3.7.0 dùng migration workspace `math-mapping-directives-2026-11-30-v4` để thực hiện bốn chỉ định rõ của giáo viên:

- Khối 6: Bài 1 → “Số tự nhiên và tập hợp các số tự nhiên. Thứ tự trong tập hợp các số tự nhiên”.
- Khối 7: Bài 2, 3 → “Các phép tính với số hữu tỉ”.
- Khối 7: Bài 4 → “Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ”.
- Khối 9: Bài 2, 3 → “Phương trình và hệ phương trình bậc nhất hai ẩn”.

Migration sửa topic/unit, liên kết bài–YCCĐ hai chiều, chapterLinks và các row ma trận đã lưu tương ứng. Quan hệ cũ không nằm trong danh sách bài được chỉ định nhưng từng nằm trong đúng bốn YCCĐ này được lưu vào lịch sử `supersededLessonYccdMappings`; chúng không tiếp tục hiển thị như quan hệ hoạt động. Đây không phải thay đổi 69 YCCĐ Toán khác.

**Toàn vẹn seed:** 149 bài, 73 nhóm YCCĐ; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`, không thay đổi.

Các dấu hiệu dữ liệu Toán cần giáo viên xác nhận (nhãn bị cắt cụm ở khối 7, 8, 9) được liệt kê tại `reports/MATH_TEACHER_REVIEW_3_7_0.md`; V.3.7.0 không tự sửa chúng.

## 2. Bao phủ 7 môn ngoài Toán

Bộ dữ liệu nguồn có 621 mục lục, 494 nhóm YCCĐ, 1.829 biểu hiện. Kết quả đối sánh cấp bài/nhóm/chương được kế thừa từ audit V.3.6.0; V.3.7.0 không tự động phê duyệt các ứng viên đó:

| Môn | Bài/Unit | Có liên kết đề xuất | Chưa phân loại | Nhóm YCCĐ | Nhóm có bài/chương liên quan | Chương có YCCĐ liên quan |
|---|---:|---:|---:|---:|---:|---:|
| Ngữ văn | 40 | 40 | 0 | 12 | 12 | Không có cấp Chương |
| Tiếng Anh | 48 | 48 | 0 | 16 | 16 | Không có cấp Chương |
| Khoa học tự nhiên | 195 | 66 | 129 | 126 | 124 | 42/42 |
| Lịch sử và Địa lí | 162 | 71 | 91 | 231 | 141 | 38/45 |
| Tin học | 75 | 10 | 65 | 35 | 35 | 26/27 |
| Công nghệ | 59 | 48 | 11 | 34 | 19 | 13/13 |
| Giáo dục công dân | 42 | 40 | 2 | 40 | 39 | Không có cấp Chương |
| **Tổng** | **621** | **323** | **298** | **494** | **386** | **119/127 chương** |

Các quan hệ này là **đề xuất chờ giáo viên duyệt**, không phải kết luận chuyên môn đã được phê duyệt. Bài/YCCĐ không đủ căn cứ tiếp tục ở “Chưa phân loại”. Ngữ văn, Tiếng Anh và GDCD không bị sinh thêm cấp Chương giả.

## 3. Quy tắc hiển thị trạng thái trong ma trận

- `teacher-approved`: chỉ khi quan hệ được giáo viên xác nhận rõ.
- `candidate-needs-review`: có gợi ý/nguồn nhưng cần giáo viên kiểm tra.
- `unmapped-needs-review`: chưa có căn cứ đủ mạnh.
- `superseded-by-teacher-directive`: lịch sử quan hệ cũ bị thay thế bởi chỉ định rõ mới; không tính là quan hệ đang hoạt động.

Nhóm YCCĐ chỉ được hiển thị “Giáo viên xác nhận” khi mọi quan hệ hoạt động trong nhóm đã được duyệt; có bất kỳ quan hệ chờ duyệt nào thì hiển thị “Đề xuất · chờ duyệt”.

## 4. Giới hạn nguồn và bộ sách

Dữ liệu 7 môn tiếp tục theo metadata nguồn trong gói hiện tại (phần lớn Kết nối tri thức với cuộc sống; Tiếng Anh Global Success). Chưa có bộ mục lục CTST độc lập trong gói này. Không đổi nhãn hoặc nhập lẫn nội dung giữa hai bộ sách. Các gợi ý liên kết dựa trên dữ liệu Word đã cung cấp và kiểm tra cấu trúc/tên; chưa có thẩm định độc lập bởi hội đồng giáo viên toàn quốc hoặc đối chiếu toàn bộ bản in SGK.
