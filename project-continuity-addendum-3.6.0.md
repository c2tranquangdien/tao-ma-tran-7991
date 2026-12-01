# Project continuity addendum – Desktop V.3.6.0

1. Desktop source mới nhất V.3.6.0; plugin ChatGPT version là số độc lập.
2. Schema ứng dụng 1.4.1; subject structure 1.8.4; App ID `vn.mathexampro.desktop`.
3. Sửa TOC/YCCD layout sang toàn chiều rộng; tăng control size; bộ chọn môn hợp nhất 8 môn canonical với DB, đồng bộ `db.currentSubject` sau khi tải dữ liệu.
4. Bổ sung connector lines dọc/ngang cho TOC, YCCD, matrix, bank trees.
5. Bảy môn ngoài Toán có candidate relations theo dữ liệu nguồn, chapter/topic cross-links và reverse links; toàn bộ còn chờ giáo viên duyệt. Chưa đủ căn cứ giữ “Chưa phân loại”.
6. Coverage tổng: 323/621 bài có candidate; 298 bài chưa phân loại; 386/494 nhóm YCCĐ có bài/chương liên quan; 108 nhóm chưa liên kết; 119/127 chương có candidate.
7. Chỉ 4 nhóm Toán được giáo viên chỉ định ngày 30/11/2026: G6 `yccd-g6-1` → Bài 1,3; G7 `yccd-g7-20` → Bài 2,3; G7 `yccd-g7-seed-001` → Bài 1,4; G9 `yccd-g9-56` → Bài 1,2,3. Các nhóm Toán khác phải giữ nguyên nếu chưa được giáo viên đồng ý thay đổi.
8. KNTT/Global Success metadata là nguồn hiện có; chưa có mục lục CTST riêng. Không trộn bộ sách hoặc tự relabel nguồn.
9. Kiểm thử: 16/16 smoke test PASS; node syntax PASS; 0 sai liên kết lesson subject/grade/id; 0 sai chapterLink cùng subject/grade.
10. Windows installer/GUI, Word/MathType và live API vẫn cần nghiệm thu trên Windows; không tuyên bố hoàn tất trước khi kiểm tra thật.
