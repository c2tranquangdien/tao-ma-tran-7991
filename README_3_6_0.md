# PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.6.0

## Bản cập nhật đầy đủ (full cumulative source)

V.3.6.0 kế thừa V.3.5.0 và tập trung sửa bố cục trang Mục lục/YCCĐ, bộ chọn môn, đường nối cây thư mục và kiểm tra quan hệ Chương–Bài–YCCĐ. Bản này cũng giữ tính năng AI tìm kiếm web được thêm ở V.3.5.0.

## Những thay đổi chính

1. **Sửa giao diện Mục lục chương trình và YCCĐ:** bỏ bố cục hai cột hẹp không cần thiết; hai trang dùng toàn bộ chiều rộng vùng nội dung, tăng cỡ chữ/ô chọn và cho cây cuộn theo chiều dọc tự nhiên.
2. **Sửa bộ chọn môn:** luôn khởi tạo lại danh sách từ dữ liệu 8 môn sau khi workspace/seed nạp xong; có danh sách dự phòng khi dữ liệu môn chưa sẵn sàng; chọn môn ở Mục lục hoặc YCCĐ cập nhật cùng `currentSubject` và đồng bộ các khu vực liên quan.
3. **Đường nối cây thư mục:** thêm đường trục dọc và nhánh ngang cho các nút gốc, chương, bài, chủ đề, mạch và nội dung con; áp dụng các cây Mục lục, YCCĐ, ma trận và ngân hàng.
4. **Liên kết YCCĐ hai chiều:** chuyển các `lessonLinks` từ seed thành quan hệ candidate trong quá trình đồng bộ, đồng bộ ngược về bài học; giữ trạng thái Chờ duyệt, không biến gợi ý thành phê duyệt.
5. **Liên kết cấp Chương/chủ đề:** thêm danh sách chương/chủ đề có căn cứ theo bài đã đề xuất hoặc tên chủ đề trùng chính xác với tên chương sau chuẩn hóa. Các relation này cũng ở trạng thái cần giáo viên duyệt.
6. **Đặc thù không có Chương:** Ngữ văn, Tiếng Anh và GDCD tiếp tục dùng cấu trúc bài/Unit/chủ đề phù hợp, không sinh Chương giả.
7. **Toán theo chỉ định của giáo viên:** chỉ cập nhật đúng bốn nhóm YCCĐ được nêu trong yêu cầu ngày 30/11/2026 (chi tiết bên dưới). Các nhóm Toán khác không bị chỉnh sửa trong đợt này.
8. **AI web search:** kế thừa OpenAI Responses `web_search` và Gemini Interactions `google_search`, trích dẫn URL, chế độ bật web khi tạo đề/đề cương mặc định OFF.

## Bốn thay đổi liên kết Toán được giáo viên chỉ định

- Lớp 6: “Số tự nhiên và tập hợp các số tự nhiên. Thứ tự trong tập hợp các số tự nhiên” → Bài 1 và Bài 3.
- Lớp 7: “Các phép tính với số hữu tỉ” → Bài 2 và Bài 3.
- Lớp 7: “Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ” → Bài 1 và Bài 4.
- Lớp 9: “Phương trình và hệ phương trình bậc nhất hai ẩn” → Bài 1, Bài 2 và Bài 3.

Migration dùng `mathMappingDirectiveVersion` và chỉ tác động bốn ID YCCĐ đã chỉ định. Mọi liên kết cũ mâu thuẫn trong đúng bốn nhóm này được chuyển trạng thái superseded; những YCCĐ Toán khác không tự động thay đổi.

## Báo cáo đối sánh 7 môn

Tất cả các liên kết dưới đây là **đề xuất/chờ duyệt**, không phải kết luận chuyên môn đã được xác nhận. Bài không đủ căn cứ được giữ trong “Chưa phân loại”.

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

Chi tiết theo từng khối có tại `reports/LINKAGE_AUDIT_3_6_0.md`. Trạng thái phát hành: `references/desktop-release-3.6.0-status.md`; hồ sơ tiếp nối: `references/project-continuity-addendum-3.6.0.md`.

### Giới hạn về đối sánh chuyên môn

- Các gợi ý Ngữ văn/Anh là quan hệ kỹ năng xuyên suốt ở mức ứng viên, không khẳng định mọi biểu hiện YCCĐ của kỹ năng đều được đánh giá trong từng bài.
- KHTN, Lịch sử và Địa lí, Tin học và Công nghệ được đối sánh theo tiêu đề/chủ đề và cấu trúc nguồn; nơi chưa có bằng chứng đủ mạnh vẫn để chưa phân loại.
- Không có kiểm duyệt độc lập từ hội đồng giáo viên chuyên môn toàn quốc. Nội dung chưa có số trang/đối chiếu SGK bản in vì nguồn mục lục tổng hợp hiện tại không cung cấp locator trang (`officialPagesProvided:false`). Giáo viên tổ bộ môn cần duyệt các đề xuất trước khi dùng làm mapping chính thức.

## Bộ sách và nguồn dữ liệu

Dữ liệu đang đóng gói theo metadata nguồn hiện có: phần lớn môn là **Kết nối tri thức với cuộc sống**, Tiếng Anh là **Global Success**. Không được đổi tên thành Chân trời sáng tạo hoặc trộn mục lục CTST vào KNTT. Chưa có mục lục CTST độc lập theo môn/khối trong gói hiện tại. Nếu nhà trường muốn duy trì thêm bộ CTST, nhập đúng tài liệu mục lục/YCCĐ CTST để tạo bộ dữ liệu riêng.

Theo Quyết định 3588/QĐ-BGDĐT ngày 26/12/2025, Bộ GDĐT chọn bộ Kết nối tri thức với cuộc sống sử dụng thống nhất toàn quốc từ năm học 2026–2027. Việc giữ đúng metadata KNTT là để không nhầm nguồn; CTST vẫn có thể được quản lý thành bộ sách tham khảo/độc lập khi có nguồn chính xác.

## Kiểm thử và phát hành

- `npm run test:all`: **16/16 nhóm smoke test PASS**.
- `node --check` trên các file JavaScript trong `src`, `tests`, `tools`: PASS.
- Đối chiếu quan hệ dữ liệu: 0 lessonLink trỏ đến bài sai môn/khối hoặc ID không tồn tại; 0 chapterLink không khớp chương trong cùng môn/khối.
- Giữ `appId` `vn.mathexampro.desktop`, `deleteAppDataOnUninstall:false`, SQLite/userData và cơ chế sao lưu dữ liệu người dùng.
- Build script Windows: `BUILD_FULL_INSTALLER_3_6_0.bat`.
- EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.6.0_Full_Setup.exe`.

**Giới hạn nghiệm thu:** mã nguồn và kiểm thử tự động đã hoàn tất trong môi trường phát triển. Chưa thực hiện build NSIS, cài đè, mở GUI trên Windows, kiểm tra trực quan Word/MathType hoặc gọi live API bằng khóa thật. Do đó không tuyên bố EXE đã được tạo/nghiệm thu trong môi trường này.

## Cài đặt cập nhật

1. Sao lưu dữ liệu người dùng trong phiên bản hiện tại.
2. Giải nén ZIP V.3.6.0 vào thư mục mới trên Windows.
3. Chạy `BUILD_FULL_INSTALLER_3_6_0.bat`.
4. Khi build thành công, chạy full installer V.3.6.0 cài đè lên bản trước, giữ cùng App ID và thư mục dữ liệu.
5. Mở ứng dụng, kiểm tra danh sách môn và liên kết; rà soát các liên kết đề xuất trước khi dùng lập ma trận chính thức.
