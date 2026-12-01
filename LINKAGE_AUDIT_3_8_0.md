# LINKAGE AUDIT – V.3.8.0 – 2026-11-30

## Coverage inventory

| Subject | Lessons | Lessons with direct YCCĐ relation | YCCĐ groups | Groups with a lesson/chapter/program-topic reference | Requirements | Formal/program headings | Headings referenced |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ngữ văn | 40 | 40 | 12 | 12 | 151 | 0 | 0 |
| Tiếng Anh | 48 | 48 | 16 | 16 | 46 | 0 | 0 |
| Khoa học tự nhiên | 195 | 66 | 126 | 124 | 659 | 42 | 42 |
| Lịch sử và Địa lí | 162 | 71 | 231 | 141 | 458 | 45 | 38 |
| Tin học | 75 | 10 | 35 | 35 | 132 | 27 | 26 |
| Công nghệ | 59 | 48 | 34 | 19 | 195 | 13 | 13 |
| Giáo dục công dân | 42 | 40 | 40 | 39 | 172 | 0 | 0 |
| **Total** | **621** | **323** | **494** | **386** | **1,813** | **127** | **119** |

- 298/621 non-Math lessons have no direct YCCĐ relation yet.
- 108/494 non-Math YCCĐ groups have no current lesson/chapter/program-topic reference.
- 8/127 chapter/program-topic headings have no YCCĐ reference.
- Every relation for the seven non-Math subjects remains a candidate or review-needed relation; no automatic relation is asserted as an approved curriculum mapping.
- The 40/40 Literature and 48/48 English lesson figures represent cross-cutting skill/competency coverage candidates, not a claim that every individual lesson formally assesses every YCCĐ group.

## Math
- 149 lessons / 73 YCCĐ groups / 272 requirements.
- Source hash unchanged: `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.
- Preserve the four teacher-directed relations recorded in `MATH_TEACHER_REVIEW_3_7_0.md`; do not expand approved scope without teacher instruction.

## Curriculum hierarchy interpretation
- Formal Chương exists in Toán, KHTN, Lịch sử và Địa lí, Công nghệ 6–8.
- Literature, English, GDCD, Tin học and Công nghệ 9 use semester folders; there is no synthetic formal Chương.
- Tin học's source Program Topic headings are retained as program headings. They are not renamed as formal textbook chapters.
- Chapter/program-heading counts are grade-scoped; same wording in different grades counts as separate headings.

## Source handling
- YCCĐ column locations are subject-specific. The English four-column table stores language-skill YCCĐ in column 3 and language-knowledge units in column 4.
- The English source contained 16 wrapped continuation paragraphs that were joined to their parent source requirement. It changes the parsed count from 1,829 fragments to 1,813 complete statements without losing text.
- Source locators and original wording are retained in the dataset.

## Review workflow
1. Open each subject/grade and inspect candidate lesson↔YCCĐ links.
2. Verify the textbook/PPCT order, strand, topic, unit and specific learning outcome.
3. Approve or reject each candidate; ensure reverse links update both YCCĐ and lesson sides.
4. Leave incomplete/unsubstantiated relationships as “Chưa phân loại”.
5. Export the matrix only from teacher-approved requirements if used for formal assessment.
