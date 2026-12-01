# PROJECT MEMORY – PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.8.0

## Release marker
- Current source baseline: V.3.8.0; cumulative from V.3.7.0.
- App ID: `vn.mathexampro.desktop`; app schema 1.4.1; subject structure 1.8.4.
- Data path, SQLite, API settings/safeStorage, matrices, tests, bank, source-exam library, teacher edits/approvals/tombstones/user records must survive update and uninstall.
- Package version 3.8.0; NSIS `deleteAppDataOnUninstall=false`.

## Curriculum data inventory
- Eight THCS subjects, grades 6–9: 32 subject-grade combinations.
- Math seed: 149 lessons / 73 YCCD groups / 272 requirement statements; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`; unchanged.
- Seven other subjects: 621 TOC lessons / 494 YCCD groups / 1,813 requirement statements.
- All eight together: 770 lessons / 567 YCCD groups / 2,085 requirements.
- The previously reported 1,829 requirement count included 16 English line-wrap continuation fragments as separate records. They are now merged into the parent English requirement text; no source requirement was deleted. The corrected count is 1,813.

## Source column audit
- Công nghệ: content column 1, YCCĐ column 2.
- Khoa học tự nhiên: content column 1, YCCĐ column 2.
- Lịch sử và Địa lí: content/strand column 1, YCCĐ column 2.
- Ngữ văn: YCCĐ column 1, content column 2.
- Tin học: YCCĐ column 1, content column 2.
- GDCD: content column 1, YCCĐ column 2.
- Tiếng Anh: 4 columns: topic/theme, topic, language skills (YCCĐ), language knowledge (unit/content). Keep English theme/unit labels and require subject-teacher approval for skill-to-lesson relations.

## Structural policy
- Formal chapters: Toán, KHTN, Lịch sử và Địa lí, Công nghệ grades 6–8.
- Semester-folder structure: Ngữ văn, Tiếng Anh, GDCD, Tin học and Công nghệ grade 9. Tin học source headings remain Program Topics, not formal Chương. Do not fabricate formal chapters.
- English book/unit names remain English.
- Do not add fictional book volumes or chapters when source book has no such structure.

## YCCĐ serial numbering for the bank
- Every one of the 494 imported YCCĐ rows has numbered topic and unit fields.
- `topicNo` is globally unique per subject/grade on the composite `(strand, topic)` key because the 12-column bank template intentionally has no strand column.
- `unitNo` is unique within topicNo. Small child knowledge items stay as bullet content rather than becoming additional units unless explicitly given as units in source.
- Math numbering is applied to the workspace database through an idempotent runtime normalizer; the bundled 3.8 seed file stays unchanged.

## Linkage audit
- Seven non-Math subjects: 323/621 lessons have a direct YCCĐ relation; 298 remain without direct link.
- 386/494 YCCĐ groups have at least one lesson/chapter/program-topic reference; 108 have no such reference yet.
- 127 formal chapter or program-topic headings; 119 have YCCĐ references; 8 remain without reference.
- Non-Math relations remain candidate/review; none is silently promoted to teacher-approved. AI suggestions must carry source/reason/status and be editable.
- Four Math mapping sets approved by teacher (preserve exactly): G6 `yccd-g6-1` -> `g6v1b1`, `g6v1b3`; G7 `yccd-g7-20` -> `g7v1b2`, `g7v1b3`; G7 `yccd-g7-seed-001` -> `g7v1b1`, `g7v1b4`; G9 `yccd-g9-56` -> `g9v1b1`, `g9v1b2`, `g9v1b3`.

## Import templates
- `MAU_IMPORT_YCCD.docx`: exact 6 columns with instruction block.
- `MAU_IMPORT_CHUONG_TRINH.docx`: exact 5 columns with instruction block.
- Bank mode 1: `MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_1.docx`, 12 columns by chapter/lesson.
- Bank mode 2: `MAU_IMPORT_NGAN_HANG_CAU_HOI_MAU_2.docx`, 12 columns by topic/unit.
- Both bank imports preserve 12-column semantics and numeric serials; row-level validation/preview; bank records are saved per subject and selected hierarchy node. Matrix builder can draw from the selected node/YCCĐ bank relation.

## AI connectivity status
- Gemini API key path retained; model list discovery and thinking configuration are available subject to provider account permissions.
- OpenAI API key path retained; model/reasoning controls updated for current Responses API support.
- ChatGPT OAuth/PKCE retained; ChatGPT plan usage is scope-gated and a separate consent. Google continuation occurs on OpenAI sign-in when user account supports it.
- Gemini Web button only opens gemini.google.com; no Gemini OAuth add-in backend yet. Do not claim Gemini sign-in/OAuth implemented. Requires a user-owned Google Cloud project, OAuth client ID, redirect configuration and consent setup.

## QA status and limits
- 22/22 automated smoke-test groups PASS; full JavaScript syntax checks PASS.
- The current environment did not build NSIS or launch the desktop GUI on Windows.
- Live Gemini/OpenAI/ChatGPT OAuth, provider permissions, actual Word/MathType rendering and upgrade install on Windows remain to be tested by running `BUILD_FULL_INSTALLER_3_8_0.bat` on Windows.

## Baseline recovery note
- The V.3.4.8 source ZIP was not present among current uploaded files or accessible Library files. It was not required to restore Math because V.3.7.0 contained the exact, intact 149/73 Math seed with the expected SHA-256 hash.
