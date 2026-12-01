# Phần mềm tạo ma trận Pro – Desktop V.3.4.5

## Đây là gói cài đặt đầy đủ mới nhất (cumulative full installer)

Chỉ cần cài **V.3.4.5**. Không cần cài tuần tự V.3.4.4 hoặc bất kỳ bản trung gian nào. Gói chứa toàn bộ mã nguồn ứng dụng và dữ liệu chương trình được đóng kèm ở thời điểm phát hành. Khi cài nâng cấp, ứng dụng dùng cùng `appId` `vn.mathexampro.desktop`, giữ nguyên thư mục dữ liệu người dùng; không xóa dữ liệu khi gỡ cài đặt. Ứng dụng tạo bản sao lưu SQLite trước khi cập nhật schema/workspace theo luồng hiện có.

## Thay đổi chính

1. **Cây thư mục ma trận/đặc tả**: nhấp trực tiếp tên Chương hoặc Bài để mở/thu gọn; loại bỏ các nút cũ `+ Chủ đề`, `+ Đơn vị` xuất hiện sai vị trí. Checkbox cha Chương/Bài/Đơn vị chọn các YCCĐ con tương ứng.
2. **Bao phủ hai chiều Chương–Bài–YCCĐ**: thống kê từng cấp; hiển thị liên kết nguồn, gợi ý và liên kết giáo viên xác nhận riêng biệt. Có hộp thoại gắn/bỏ liên kết từ phía Bài hoặc YCCĐ, lưu quan hệ hai chiều. Nội dung chưa có căn cứ được đưa vào danh sách chưa liên kết/gợi ý; không tự động coi gợi ý là chính thức.
3. **Đổi khối/môn**: tái dựng cây theo trạng thái mới, tránh giữ HTML cây cũ đến khi bấm “Làm mới cây”.
4. **Giảm đơ khi thao tác lâu**: cập nhật ô số câu/mức độ/năng lực tại chỗ, không render lại toàn bộ bảng khi đang nhập; lưu workspace theo cơ chế debounce/coalesce (một IPC ghi đang chạy + một snapshot mới nhất chờ), có flush đồng bộ khi đóng cửa sổ và revision guard ở main process.
5. **Hai bộ chọn nhanh ở tab Cấu hình**: chọn môn trước, danh sách ma trận đã lưu lọc theo môn; chọn ma trận để mở. Tab “Ma trận đã lưu” hiện có vẫn giữ nguyên.
6. **Bảo toàn dữ liệu**: giữ nguyên `appId`, đường dẫn userData, cấu hình và dữ liệu đã lưu; luồng khởi tạo/import curriculum không thay thế catalog/bài/YCCĐ/năng lực Toán đã chuẩn hóa.

## Mức độ hoàn thiện liên kết (phải đọc trước khi dùng để tạo ma trận)

Bản audit seed ban đầu ghi nhận 8 môn × 4 khối, 786 bài và 480 nhóm YCCĐ. Tại thời điểm kiểm toán: 483/786 bài có quan hệ nguồn/đề xuất, 297 bài có gợi ý cần duyệt, 6 bài chưa có gợi ý; 356/480 nhóm YCCĐ có quan hệ nguồn/đề xuất, 124 nhóm YCCĐ chưa gắn bài. Không có quan hệ nào được tự động coi là giáo viên xác nhận. Đây là báo cáo seed/data audit, không phải chứng nhận giáo viên đã duyệt.

Mỗi chương được tổng hợp qua các bài con; mỗi bài phải có một hoặc nhiều YCCĐ phù hợp khi có căn cứ; mỗi nhóm YCCĐ phải truy ngược được về một hoặc nhiều bài phù hợp. Nếu chưa có căn cứ, hiển thị `cần duyệt`/`chưa liên kết`, không tạo liên kết giả. Giáo viên xác nhận hoặc từ chối từng quan hệ qua hộp thoại liên kết.

## Tạo bộ cài Windows

Trên Windows 10/11 64-bit:

1. Giải nén toàn bộ gói vào thư mục mới.
2. Cài Node.js LTS nếu máy chưa có.
3. Chạy `BUILD_UPDATE_EXE_3_4_5.bat` bằng tài khoản có quyền cài phần mềm.
4. Batch sẽ cài dependencies, kiểm tra cú pháp, tạo báo cáo liên kết, chạy 9 nhóm smoke tests và đóng gói NSIS.
5. File đầu ra dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_Update_3.4.5.exe`.

Không cần giữ hoặc cài các bản V.3.4.4/V.3.4.3 trước đó. Trước khi chạy installer, vẫn nên dùng nút **Sao lưu dữ liệu** trong ứng dụng hiện tại như một bản sao lưu do người dùng chủ động.

## Kiểm tra sau cài

- Nhãn góc phải thanh tiêu đề hiển thị `V.3.4.5`.
- Đổi qua lại khối 6–9 và môn; cây phải cập nhật ngay, không cần nhấn “Làm mới cây”.
- Nhấp trực tiếp tên Chương/Bài để mở cây con.
- Kiểm tra hai bộ chọn môn/ma trận trong tab Cấu hình.
- Nhập/sửa tên ma trận, số câu, mức độ, năng lực sau khi thao tác lâu; kiểm tra không mất focus/đơ.
- Xem thống kê liên kết ba chiều; kiểm tra trạng thái `cần duyệt` và `chưa liên kết`.
- Thử sao lưu và khởi động lại để kiểm tra dữ liệu được giữ.

## Lưu ý nghiệm thu

Bản mã nguồn đã qua kiểm thử tự động bằng Node.js trong môi trường phát triển. Môi trường đóng gói hiện tại không có runtime Electron/Windows nên chưa tạo hoặc chạy file EXE, chưa mở ứng dụng trong Windows thật. Chạy batch trên Windows là bước build/kiểm thử bắt buộc trước khi coi installer là đã nghiệm thu. Các liên kết YCCĐ/bài đang chờ giáo viên duyệt không được tính là quan hệ chính thức.
