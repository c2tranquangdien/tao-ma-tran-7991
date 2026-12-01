# PROJECT MEMORY – Phần mềm tạo ma trận Pro – Desktop V.4.2.0

## Identity and data invariants
- App ID `vn.mathexampro.desktop`; schema 1.4.1; subject structure 1.8.5.
- Eight THCS subjects, grades 6–9. Preserve SQLite/userData/safeStorage, teacher data, matrices/specifications, bank, source exams, online copies, shuffle variants, results, approvals and aliases.
- NSIS `deleteAppDataOnUninstall:false`.
- Math seed SHA-256 unchanged: `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e`.

## V.4.2.0 implementation
- `src/app.js`: workspace-ready event exposes `flushDB: flushWorkspaceOnClose` for synchronous final persistence.
- `src/student-portal-3.9.0.js`: `flushSave()` synchronously flushes SQLite; `refreshStudentSession()` collects visible answers, stores the same active session, flushes, then reloads renderer.
- `src/index.html`: refresh buttons at the top and bottom of the student exam page; responsive styling.
- `tests/v420-student-refresh-smoke.js`: verifies refresh action is wired and does not start a new exam, increment attempts, reset end time or clear answers.

## Refresh invariants
- Keep `id`, `examId`, `studentKey`, `startedAt`, `endAt`, `answers`, `answerHtml`, `questionDrafts`, `attachments`, `config`, `items`, `attempt counter`.
- Do not call `startExam`; do not push to `studentAttemptCounters`.
- Reload uses existing `activeStudentSession` restored by `resumeSession()`; clock recalculates from original `endAt`.
- If deadline elapsed while user confirms, auto-submit instead of refreshing.
- If synchronous flush fails, no reload; show error and leave student in current page.
- If the entire renderer/process is hard-frozen and no click event is processed, the in-page refresh button cannot execute. On app restart, the latest persisted draft is resumed.

## QA
- 27/27 test groups PASS.
- 50/50 JavaScript files pass `node --check`.
- HTML ID audit: 268 IDs; no duplicates.
- Windows installer build/upgrade, live MathJax rendering, Word/MathType and actual devices are not accepted until real Windows runtime tests.

## DOCX sample testing
- The three teacher sample DOCX files mentioned for conversion testing were not attached in the current conversation file set. Request upload before claiming their parsing has been verified.
