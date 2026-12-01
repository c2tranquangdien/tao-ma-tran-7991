# Phần mềm tạo ma trận Pro – Desktop V.3.5.0

## Bản cập nhật sửa lỗi khởi động và bổ sung AI tìm kiếm web

V.3.5.0 là bản full cumulative source/installer kế tiếp V.3.4.9. Giữ `appId` `vn.mathexampro.desktop`; không đổi vị trí userData/SQLite; NSIS vẫn đặt `deleteAppDataOnUninstall: false`.

## Sửa lỗi khởi động `mathRender is not defined`

Nguyên nhân được xác định từ ảnh lỗi: `mathRender` trước đây được khai báo bên trong IIFE của `enhancements-3.2.js`, nhưng `curriculum-ui-3.4.9.js` gọi tên hàm trần từ một script classic khác. Hàm không thuộc global scope nên khi dựng cây mục lục/YCCĐ, Electron renderer ném `ReferenceError` và luồng khởi động hiển thị hộp thoại lỗi.

V.3.5.0:
- Xuất hàm dùng chung bằng `window.mathRender = mathRender` sau khi khởi tạo.
- Các lời gọi từ `curriculum-ui-3.4.9.js` dùng `window.mathRender?.(tree)`; không còn tham chiếu global trần.
- Renderer kiểm tra DOM target và `window.MathJax.typesetPromise` trước khi gọi; MathJax chưa tải hoặc CDN lỗi không làm dừng khởi động.
- Có smoke test riêng kiểm tra global export, optional calls, thứ tự nạp script và app version.

## AI tìm kiếm Internet có trích dẫn

Trong **AI → Đăng nhập AI bằng web** có khung **Tra cứu Internet bằng AI – có nguồn trích dẫn**:
- Nhập câu hỏi, sử dụng provider/model đã chọn ở tab Cấu hình API.
- OpenAI: Responses API với công cụ `web_search`; bắt buộc phải có dấu hiệu tool call khi người dùng chọn tìm web.
- Gemini: Interactions API với `google_search`; fallback `generateContent` dùng `google_search` nếu Interactions endpoint từ chối schema theo các status được phép.
- Trích xuất URL/title từ annotation của nhà cung cấp, loại URL không phải HTTP(S), gộp URL trùng và hiển thị liên kết bấm mở được.
- Tùy chọn **Bật tìm kiếm Internet khi AI tạo đề cương/đề kiểm tra** mặc định tắt; khi bật thì yêu cầu web search trong các lượt tạo đề/đề cương và bổ sung danh sách nguồn vào nội dung.
- Citation còn được giữ dạng tiêu đề + URL trong phần xuất Word.

API key vẫn ở Electron main process và kho `safeStorage`; renderer không được đọc trực tiếp. Đăng nhập tài khoản ChatGPT trên website/Word hoặc Google account không tự động cấp API key/credit cho ứng dụng desktop. V.3.5.0 không đọc cookie/session/password từ Word/PowerPoint và chưa triển khai Sign in with ChatGPT OAuth.

## Dữ liệu và tương thích
- Giữ nguyên seed Toán: 149 bài, 73 nhóm YCCĐ. SHA-256 `assets/seed-data.json`: `f48e62f273b192c6384a72fcdc68e6009a9960ee42fff7bf71d8a687fd717e2e`.
- Giữ dữ liệu 7 môn: 621 mục lục, 494 nhóm YCCĐ, 1.829 biểu hiện YCCĐ; structure version 1.8.1, app schema 1.4.1.
- Giữ quan hệ đã duyệt, teacher edits, records tự tạo, ma trận/đề/ngân hàng và API settings qua luồng migration/backup hiện hành.
- `assets/subject-curriculum.json` vẫn mang metadata nguồn YCCĐ build 3.4.9; không tái sinh dữ liệu curriculum trong bản sửa lỗi renderer/web search.

## Build trên Windows

1. Giải nén ZIP vào thư mục mới.
2. Mở CMD tại thư mục chứa `package.json`.
3. Chạy `BUILD_FULL_INSTALLER_3_5_0.bat`.
4. Script kiểm tra metadata, assets, cú pháp, toàn bộ smoke tests rồi mới build NSIS.
5. EXE dự kiến: `release\Phan_Mem_Tao_Ma_Tran_Pro_V3.5.0_Full_Setup.exe`.

Thầy chỉ cần cài V.3.5.0; không cần cài lần lượt các bản trung gian. Nên xuất backup dữ liệu người dùng trước khi nâng cấp. Không gỡ/xóa thư mục AppData của bản cũ.

## Trạng thái nghiệm thu

- 15/15 nhóm smoke test trong `npm run test:all`: PASS trong môi trường phát triển.
- `node --check` cho toàn bộ JavaScript trong `src`, `tests`, `tools`: PASS.
- ZIP nguồn đã kiểm tra integrity sau khi đóng gói.
- Chưa build/launch NSIS/Electron GUI trên Windows trong môi trường tạo ZIP này; cần chạy file BAT trên máy Windows.
- Chưa gọi API thật bằng API key của người dùng; live OpenAI/Gemini web search cần kiểm tra bằng key có quyền và billing/quota phù hợp.
- Chưa mở DOCX trên Microsoft Word/MathType để nghiệm thu trực quan ở máy Windows.
