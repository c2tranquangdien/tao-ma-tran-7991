# PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.4.9

## Bản cập nhật tích lũy

V.3.4.9 là gói mã nguồn cập nhật tích lũy từ V.3.4.8. Gói giữ nguyên `appId` `vn.mathexampro.desktop`, cấu hình không xóa AppData khi gỡ cài đặt (`deleteAppDataOnUninstall: false`), toàn bộ dữ liệu người dùng và bộ seed Toán đã chuẩn hóa. Không cần cài các bản trung gian.

## Điểm cập nhật chính

### 1. Chọn môn trước khi chọn khối
- Trang **Mục lục chương trình** và **Yêu cầu cần đạt** có bộ chọn môn riêng, đặt trước bộ chọn khối.
- Bộ chọn đồng bộ với môn hiện hành ở cấp ứng dụng; đổi môn cập nhật cây mục lục, YCCĐ và cây ngân hàng liên quan.

### 2. Mục lục 7 môn được chuẩn hóa theo cấu trúc môn học
- **Khoa học tự nhiên:** loại các chương rỗng khỏi cây hiển thị; chuẩn hóa số chương La Mã; nhóm KHTN 7–9 không bị nhân đôi do chương rỗng. Mục không đủ căn cứ phân vào Vật lí/Hóa học/Sinh học được đưa vào nhóm nội dung chung để giáo viên rà soát, không tự gán sai phân môn.
- **Ngữ văn:** hiển thị tên bài một lần, không tạo dòng bài lặp lại bên dưới.
- **Tiếng Anh:** chỉ giữ các Unit; loại toàn bộ Review khỏi cây mục lục.
- **Lịch sử và Địa lí, Tin học:** chuẩn hóa nhãn chương theo số La Mã và giữ các nhóm chủ đề theo dữ liệu chương trình.
- **Giáo dục công dân:** hiển thị theo bài, không dựng cấp chương giả; ẩn các dòng học kì/chủ đề không phải bài.
- Các cây mục lục có biểu tượng thư mục cha và mục con; nội dung có cấu trúc phẳng như Ngữ văn, Tiếng Anh, GDCD không bị ép vào cấp chương/bài giả.

### 3. Cây YCCĐ linh hoạt theo đặc thù từng môn
- Mạch kiến thức là cấp tùy chọn, không tự tạo “Chưa phân mạch” cho môn không có mạch.
- Đã có công cụ **Thêm dòng** và menu chuột phải trên dòng được chọn. Hộp thoại cho phép thêm cấp ngang hoặc cấp con phù hợp với loại dòng đang chọn; mục mới được chèn ngay dưới dòng đang thao tác.
- Lệnh xóa phân biệt xóa riêng dòng đang chọn (giữ các mục con) và xóa cả nhánh.
- Hỗ trợ chỉnh sửa các cấp mạch/chủ đề/nội dung/ý thành phần; thêm biểu tượng thư mục và trạng thái dòng đang chọn.
- Trong nội dung hiển thị của YCCĐ, không tự thêm tiền tố “Đơn vị kiến thức”; giữ nguyên số thứ tự và dấu đầu dòng có trong nguồn.

### 4. Tái cấu trúc YCCĐ theo 7 tài liệu nguồn mới
Các tài liệu `.doc` thầy vừa gửi được lưu nguyên bản trong `assets/source-originals/updated-2026-11-30/`; bản chuyển đổi để xử lý bảng nằm trong `assets/official-yccd-source/updated-2026-11-30/`.

- **Ngữ văn:** không có mạch; ba chủ đề Đọc hiểu, Nói và nghe, Viết. Giữ số mục (ví dụ 1.1, 1.2) và cấu trúc ý con; ánh xạ nhóm kiến thức tiếng Việt/văn học theo kỹ năng tương ứng dựa trên bảng nguồn.
- **Khoa học tự nhiên:** mạch Vật lí, Hóa học, Sinh học; chủ đề đối chiếu theo chương KHTN; nội dung và YCCĐ đọc theo đúng cột nguồn. Mục chưa phân môn chắc chắn được giữ riêng để duyệt.
- **Lịch sử và Địa lí:** phân mạch A. Lịch sử, B. Địa lí, C. Chủ đề chung; chủ đề và nội dung con được nhận dạng theo hàng/định dạng nguồn.
- **Tiếng Anh:** không tạo mạch; chủ đề là kỹ năng tiếng Anh; giữ `unit` tiếng Anh và `unitVi` tiếng Việt để dùng khi lập bảng đặc tả; YCCĐ và đơn vị lấy theo đúng cột trong tài liệu.
- **Công nghệ:** không tạo mạch; nhận dạng chủ đề/nội dung và YCCĐ theo hai cột nguồn.
- **Tin học:** YCCĐ lấy từ cột 1, nội dung học tập lấy từ cột 2; không tự thêm mạch.
- **Giáo dục công dân:** không có mạch; dùng một chủ đề chung “Chủ đề 1”; nội dung ở cột 1 và YCCĐ ở cột 2.

### 5. Tạo đề Toán có hình SVG và bảng dữ liệu
- Prompt AI yêu cầu hình học, đồ thị, sơ đồ và biểu đồ khi đề bài cần, dưới dạng SVG tự chứa có nhãn/trục/tỉ lệ; không dùng ảnh placeholder hoặc URL ngoài.
- Nội dung SVG được lọc thẻ/thuộc tính trước khi hiển thị; luồng xuất DOCX chuyển SVG sang ảnh vector.
- Bảng tần số, bảng giá trị và bảng thống kê được yêu cầu dùng bảng Markdown để dựng thành bảng thật trong bản xem trước/DOCX.
- Hình/bảng không được phép tự tạo thêm dữ kiện hoặc quan hệ hình học không có trong đề.

## Dữ liệu và bảo toàn khi nâng cấp

- `assets/seed-data.json` – seed Toán: 149 bài, 73 nhóm YCCĐ; SHA-256 giữ nguyên so với V.3.4.8: `f48e62f273b192c6384a72fcdc68e6009a9960ee42fff7bf71d8a687fd717e2e`.
- `assets/subject-curriculum.json` – dữ liệu chương trình 7 môn: 621 dòng mục lục, 494 nhóm YCCĐ, 1.829 biểu hiện YCCĐ; 32 tổ hợp môn–khối.
- Mọi YCCĐ/ánh xạ/mức độ/mã năng lực mới hoặc được suy luận từ nội dung nguồn đều được đánh dấu là đề xuất cần giáo viên rà soát, không tự nâng thành liên kết đã duyệt.
- Giữ workspace SQLite, API key trong Electron safeStorage khi hệ điều hành hỗ trợ, ma trận, đề, ngân hàng, thiết lập và dữ liệu do giáo viên tạo.

## Cách build bộ cài trên Windows

1. Sao lưu dữ liệu người dùng trong phần mềm cũ.
2. Giải nén ZIP nguồn vào một thư mục mới.
3. Cài Node.js LTS (khuyến nghị Node.js 22 x64) và kết nối Internet để tải thư viện.
4. Chạy `BUILD_FULL_INSTALLER_3_4_9.bat`.
5. Script tự cài dependency, kiểm tra cú pháp, chạy toàn bộ kiểm thử rồi tạo full NSIS installer.
6. File dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.4.9_Full_Setup.exe`.
7. Cài đè lên bản hiện tại bằng cùng App ID; sau khi mở, kiểm tra dữ liệu và chức năng cần dùng.

**Lưu ý nghiệm thu:** gói được kiểm thử mã nguồn tự động trong môi trường phát triển. Môi trường hiện tại không có Electron/electron-builder và Windows runtime, vì vậy chưa tạo EXE, chưa chạy giao diện Electron trên Windows, chưa mở DOCX bằng Microsoft Word desktop và chưa gọi API bằng khóa riêng của người dùng. Các bước đó được thực hiện trên Windows bằng file BAT đi kèm.
