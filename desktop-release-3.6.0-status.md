# Desktop V.3.6.0 – Trạng thái phát hành

## Phiên bản và tương thích
- Desktop: V.3.6.0.
- App curriculum schema: 1.4.1.
- Subject structure: 1.8.4.
- App ID: `vn.mathexampro.desktop` (không đổi).
- NSIS `deleteAppDataOnUninstall:false`.
- Full cumulative installer; cài trực tiếp bản mới nhất sau khi sao lưu dữ liệu người dùng.

## UI đã thay đổi
- Trang Mục lục và YCCĐ dùng workspace toàn chiều rộng; bỏ layout hai cột hẹp.
- Subject selectors được dựng từ danh sách hợp nhất giữa 8 môn canonical và DB, luôn giữ đủ 8 lựa chọn dù DB tạm chỉ nạp một phần.
- Bộ chọn môn đồng bộ với `db.currentSubject` và các màn hình liên quan.
- Đường nối thư mục dọc/ngang được áp dụng cho TOC, YCCD, matrix, question bank; gồm nhánh gốc và nhánh con.

## Dữ liệu và mapping
- 8 môn; 621 TOC rows, 494 nhóm YCCĐ, 1.829 biểu hiện.
- Các liên kết 7 môn ngoài Toán là `candidate-needs-review` hoặc chưa phân loại; không tự phê duyệt.
- 323/621 bài có ít nhất một liên kết đề xuất; 298 bài giữ chưa phân loại.
- 386/494 nhóm YCCĐ có liên kết bài/chương; 108 nhóm cần phân loại tiếp.
- 119/127 chương có đề xuất YCCĐ; 8 chương còn chưa liên kết.
- Có 0 liên kết lesson ID sai môn/khối hoặc không tồn tại; 0 chapterLink sai chương trong cùng môn/khối.
- Báo cáo chi tiết: `reports/LINKAGE_AUDIT_3_6_0.md`.

## Toán – chỉ định trực tiếp của giáo viên
Chỉ bốn nhóm sau được cập nhật:
- G6 `yccd-g6-1` → Bài 1, Bài 3.
- G7 `yccd-g7-20` → Bài 2, Bài 3.
- G7 `yccd-g7-seed-001` → Bài 1, Bài 4.
- G9 `yccd-g9-56` → Bài 1, Bài 2, Bài 3.
Không chỉnh sửa tự động 69 nhóm YCCĐ Toán còn lại hoặc danh sách bài học Toán.

## Bộ sách và nguồn
- Metadata hiện tại chủ yếu là Kết nối tri thức với cuộc sống; Tiếng Anh là Global Success.
- Không có mục lục Chân trời sáng tạo riêng trong gói. Không đổi nhãn nguồn KNTT thành CTST.
- Mục lục trích từ tài liệu tổng hợp người dùng cung cấp, chưa có locator trang và chưa đối chiếu bản in (`officialPagesProvided:false`).

## Tính năng AI
Kế thừa V.3.5.0: OpenAI Responses `web_search`, Gemini Interactions `google_search`, URL citation, tùy chọn Web Search khi tạo đề/đề cương mặc định OFF. API key ở main process/safeStorage.

## Kiểm thử
- `npm run test:all`: 16/16 PASS.
- JavaScript syntax check: PASS.
- Windows NSIS build, Windows GUI, Word/MathType, live API chưa được thực hiện trong môi trường Linux authoring.
- Không tuyên bố các đề xuất là kết luận của hội đồng giáo viên toàn quốc; cần giáo viên từng môn duyệt.
