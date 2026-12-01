# Desktop V.4.2.0 – Release status

## Automated checks
- `npm run test:all`: 27/27 groups PASS.
- `node --check`: 50/50 JavaScript files in src/tests/tools PASS.
- HTML IDs: 268; no duplicates.
- New student refresh regression test PASS.

## Student refresh behavior
- Top and bottom buttons available in active student exam.
- Flush current answers to activeStudentSession and synchronously save workspace before reload.
- Reload restores same attempt, student, exam, answer payloads and original deadline.
- No attempt counter increment, no reset of deadline, no auto-submit except when deadline has already elapsed.

## Pending runtime acceptance
- Windows NSIS installer not built/launched in this environment.
- Direct upgrade, real Microsoft Word/MathType/Equation, PDF/print and student device rendering need Windows verification.
- Three user DOCX samples for conversion testing were not attached in this turn.
- Student portal remains local desktop/SQLite and is not a cloud/multi-device exam service.
