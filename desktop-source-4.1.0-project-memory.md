# PROJECT MEMORY – Phần mềm tạo ma trận Pro – Desktop V.4.1.0

## Immutable project identity and data
- App ID `vn.mathexampro.desktop`; app schema 1.4.1; subject structure 1.8.5.
- Eight THCS subjects, grades 6–9.
- Preserve SQLite/userData, all user-created matrices/specifications, question bank, original exams, online exam copies, shuffled variants, result records, API safeStorage settings, approvals and tombstones.
- NSIS `deleteAppDataOnUninstall:false`.
- Math seed 149 lessons / 73 YCCĐ groups / 272 requirements; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.
- Other seven subjects: 636 TOC rows / 494 YCCĐ groups / 1,813 requirements.

## V.4.1.0 implementation map
- `src/curriculum-ui-3.4.9.js`: `relationForLesson349`, `linkedRequirementCountForLesson349`, `lessonMappingHTML349`; display actual YCCD requirement strings under lesson and preserve status.
- `src/app.js`: dynamic exam library tree; canonical alias-aware subject/category paths; right-click folder/file actions; DOCX upload; preview/edit/teacher tryout/shuffle; safe unique name; YCCD/TOC exports.
- `src/main.js`: OOXML rich DOCX import; safe bank DOCX export; path-traversal-safe file library; atomic write; schema 2 exam file keeps questionItems and onlineQuestionItems separately; config keeps allowReview and essayPolicy.
- `src/docx-rich-import.js`: OOXML parser for paragraphs, basic text formatting, tables, images, Word OMML; MathType/OLE preview extraction where available.
- `src/omml-to-latex.js`: common OMML → LaTeX conversion.
- `src/student-portal-3.9.0.js`: shared rich editor for stem/options/answer, section and question operations, awaited exam-library sync, preview and teacher tryout.
- `tests/v410-regression-smoke.js`: targeted V4.1.0 regression test.

## Key behaviors
- Mục lục shows the actual YCCĐ requirement items from the linked YCCD group's `requirements[]`, not the unit/topic title.
- Status labels remain `teacher-approved` vs `candidate-needs-review`; no AI mapping is silently approved.
- Exam directory: `NganHangDe/<Subject>/<Category>/<File>.json`; grade is metadata/filter.
- Folder aliases preserve renamed subject/category path mappings across sessions.
- New exam files use safe, unique paths; existing file is overwritten only when it belongs to the same exam ID.
- Source DOCX is preserved by imported-document reference; original question items and onlineQuestionItems are separate.
- Online editor keeps local data if file mirror fails, reports the issue, and leaves edit workflow available for retry.
- New section updates active section so subsequently added question receives that section name.

## DOCX/MathType boundary
- Word OMML can be converted to LaTeX only for supported structures; review in the rendered preview.
- MathType OLE is a proprietary embedded object. Use its preview image when DOCX contains one; otherwise preserve original DOCX and show an explicit placeholder. Do not claim every OLE object becomes editable LaTeX.
- Verify with a representative teacher-provided MathType document on Windows before acceptance.

## QA and acceptance
- `npm run test:all`: 26/26 PASS.
- `node --check` recursively across `src`, `tests`, `tools`: PASS.
- Parser sample QA: bank template (1 table), YCCĐ template (1 table), exam template (72 Word Equation, 7 tables).
- ZIP integrity and Math seed hash must be checked on every release.
- Windows NSIS build/install/upgrade, real Word/MathType, API/OAuth, printing/PDF, media/camera runtime are not accepted until tested on Windows.
- Student portal is local desktop/SQLite only; public cloud/multi-device exam requires server auth/RBAC, tenancy, server-side grading and answer-key protection.
