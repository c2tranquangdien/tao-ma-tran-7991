# PROJECT MEMORY – PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.6.0

## Release marker
- Latest desktop source: **V.3.6.0**; full cumulative installer source.
- Current plugin version should be kept independently from desktop version.
- Source ZIP path in Library: `/Projects/Phan_Mem_Tao_Ma_Tran_Pro/Desktop_Releases/Phan_Mem_Tao_Ma_Tran_Pro_3_6_0_SOURCE.zip`.
- App ID: `vn.mathexampro.desktop`; data path/SQLite/user data must survive updates and uninstall.
- App schema: `1.4.1`; subject structure version: `1.8.4`.

## Dataset
- 8 THCS subjects, grades 6–9.
- Math: 149 lessons / 73 YCCD groups. Only four teacher-directed YCCD relation sets were modified in V3.6.0.
- Other 7 subjects: 621 TOC rows, 494 YCCD groups, 1,829 requirement statements.
- Current source book metadata: KNTT for most subjects, Global Success for English; no separate CTST source package in this release.
- Official textbook printed-page locators are not present; source needs printed-SGK verification.

## Math directives explicitly approved by teacher (2026-11-30)
- G6 `yccd-g6-1` -> `g6v1b1`, `g6v1b3`.
- G7 `yccd-g7-20` -> `g7v1b2`, `g7v1b3`.
- G7 `yccd-g7-seed-001` -> `g7v1b1`, `g7v1b4`.
- G9 `yccd-g9-56` -> `g9v1b1`, `g9v1b2`, `g9v1b3`.
- Do not automatically change other Math YCCD or lesson links. Any further correction requires teacher approval.

## 7-subject mapping
- All non-Math mappings remain `candidate-needs-review` or `unmapped-needs-review`.
- Current overall candidate coverage: 323/621 lessons, 386/494 YCCD groups, 119/127 chapter nodes.
- Unclassified: 298 lessons, 108 YCCD groups, 8 chapter nodes.
- Detailed audit: `reports/LINKAGE_AUDIT_3_6_0.md`.
- Literature and English skill links are broad cross-cutting candidates, not asserted as a per-unit requirement.
- KHTN/LSĐL/Tin/Công nghệ are title/structure candidates; review each unit before considering links official.
- Do not fabricate official relations from keyword overlap; preserve unclassified items.

## UI and data behavior
- TOC and YCCD now use full-width content workspaces.
- `curSubject` and `ySubject` selectors populate from db subjects with static fallback for eight subjects, then sync after async load.
- Tree connector lines should be kept across TOC, YCCD, matrix and bank hierarchy views.
- Subject changes synchronize to `db.currentSubject`; preserve per-subject/per-grade filtering.
- All tree modifications continue to preserve teacher edits, tombstones and user-created records across seed refresh.

## AI
- V3.5.0 introduced OpenAI Responses `web_search`, Gemini Interactions `google_search`, citations and optional web search in AI exam/outline generation (default OFF).
- Preserve API keys in Electron main process/safeStorage.
- Do not read or copy login cookie/password/session from Word or PowerPoint.
- Web sources are supplementary; they do not overwrite curriculum/YCCD/matrix approvals.

## Verification status
- `npm run test:all`: 16/16 PASS.
- JS syntax checks: PASS.
- Data foreign-key validation for lesson/chapter links: 0 invalid links.
- Windows NSIS build/install, actual GUI, Word/MathType and live API remain unverified and must not be described as accepted.
- Do not claim independent national expert panel review; all candidate mappings need local subject-teacher review.

## Next tasks
1. Build NSIS on user's Windows machine and verify startup after V3.5.0 `mathRender` fix remains present.
2. Confirm subject selectors show eight options and update correctly after switching.
3. Confirm connector lines/full-width layout visually at user's screen DPI.
4. Validate candidates with teachers; map all remaining 298 unclassified lessons only when source supports a correct mapping.
5. If CTST is required, ingest separate CTST TOC/YCCD per subject and grade; never relabel KNTT source as CTST.
