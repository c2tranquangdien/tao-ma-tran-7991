# Desktop V.4.0.0 – Release status

## Data invariants
- 8 subjects × grades 6–9; appId `vn.mathexampro.desktop`; app schema 1.4.1; subject structure 1.8.5.
- Math seed SHA-256 unchanged: `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.
- Seven non-Math subjects: 636 TOC rows, 494 YCCĐ groups, 1,813 requirement statements.
- Migration validation input: 8 subjects, 4 matrices, 5 saved exams, 15 user-created lessons, 145 user YCCĐ groups. Existing exams remain deliveryMode `none`. The uploaded backup has an empty `bank` array and empty `studentResults`; confirm a fresh live backup if the Windows app contains more bank/result data.

## Implemented in source
- AI plan/API key separation, default OpenAI, web search `auto` and public-source fallback.
- Collision-safe DOCX export and template save with suffix, existence/size verification, auto-open/reveal.
- YCCĐ and TOC DOCX export buttons; tree counters, context CRUD, AI suggestions with review/approval flow.
- Custom tree shared between matrix template 2 and bank template 3.
- Separate matrix tab for creating exams from question bank; bank/matrix statistics.
- Online exam preview/editor, teacher tryout, policy for essays, student result charts/ranking and review permission.
- Student labels changed to “Đề tự luyện” and “Đề kiểm tra được giao”; timer/warnings/submit/result review.

## Automated QA
- `npm run test:all`: 25/25 groups PASS.
- `node --check` for all JS under src/tests/tools: PASS.
- Subject data counts and immutable Math hash: PASS.
- Migration user data counts and delivery-mode defaults: PASS.
- HTML IDs unique: checked by V4 feature smoke test.
- Source archive integrity: verify after archive creation.

## Not yet accepted
- Windows NSIS installer not built or installed in this Linux runtime.
- Windows direct upgrade/data persistence and GUI behavior require real machine acceptance.
- Live ChatGPT SIWC, OpenAI API, Gemini API/web fallback require external network and account validation.
- Microsoft Word/MathType OLE and rich document rendering require Word/MathType runtime acceptance; user screenshot example recognized 72 Word Equation and 0 MathType.
- Student portal remains local desktop; cloud multi-user deployment not included.
- ChatGPT integration is not an Office Word Add-in.
