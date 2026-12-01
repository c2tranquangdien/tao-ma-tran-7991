# Project memory – Phần mềm tạo ma trận Pro Desktop V.3.7.0

## Current baseline
- Desktop source: V.3.7.0 (full cumulative Windows source package).
- Base release: V.3.6.0.
- App ID: `vn.mathexampro.desktop` (must remain unchanged).
- App schema: 1.4.1; subject structure version: 1.8.4.
- Plugin ChatGPT: update its existing private plugin after each desktop release; plugin version is independent of desktop version.

## What V.3.7.0 changes
1. Fix Mục lục and YCCĐ selectors with eight static HTML options and native visible `<select>` controls; no custom JavaScript menu dependency. Repair empty/renamed legacy options, keep a pending choice through slow startup, synchronize both pages and `db.currentSubject`.
2. Preserve full-width curriculum/YCCĐ layouts and tree folder connectors (vertical parent trunk and horizontal child branches) across curriculum, YCCĐ, matrix and bank trees.
3. Apply Math mapping directive `math-mapping-directives-2026-11-30-v4` to exactly four teacher-directed groups:
   - G6 `yccd-g6-1`: Bài 1 → Số tự nhiên and the full requested unit title.
   - G7 `yccd-g7-20`: Bài 2–3 → Các phép tính với số hữu tỉ.
   - G7 `yccd-g7-seed-001`: Bài 4 → Số hữu tỉ và tập hợp các số hữu tỉ. Thứ tự trong tập hợp các số hữu tỉ.
   - G9 `yccd-g9-56`: Bài 2–3 → Phương trình và hệ phương trình bậc nhất hai ẩn.
   Update topic/unit, bidirectional links and corresponding saved matrix rows. Old non-explicit links in those four groups are archived under `supersededLessonYccdMappings` as `superseded-by-teacher-directive`, then removed from active links. Do not change any other Math YCCĐ without the teacher's approval.
4. SIWC OAuth / PKCE via system browser and loopback callback. Use OpenAI's dynamic client registration on first sign-in, persist `ext_agent_host_id` before opening the browser, persist/reuse the issued client ID, validate OIDC/JWKS/nonce/state and PKCE. User may choose `Continue with Google` on OpenAI sign-in if their ChatGPT account is linked to Google. Identity and plan-usage scopes are separate; only token response containing `chatgpt.tokens.use.direct` may enable plan inference. Tokens stay in Electron safeStorage/main process. No Office cookie/password/session extraction.
5. A ChatGPT response is accepted only on `response.completed`; incomplete, failed or interrupted streams are rejected. OpenAI/Gemini API-key paths and web search citations remain.

## Data preservation
- Math `assets/seed-data.json`: 149 lessons / 73 YCCĐ groups; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e` unchanged.
- Seven non-Math subjects unchanged from V.3.6.0: 621 TOC items, 494 YCCĐ groups and 1,829 requirement statements.
- Retain SQLite, userData, API settings/safeStorage, saved matrices, exams, question bank, teacher edits, approvals, tombstones and user-created records.
- App installer must keep `deleteAppDataOnUninstall:false` and use full cumulative package.

## Linkage audit / teacher review
- 7-subject candidates: 323/621 lessons with a candidate, 298/621 still unclassified; 386/494 YCCĐ groups have lesson/chapter relations; 108 remain unmapped; 119/127 chapters have candidate relations. These are not all teacher-approved.
- In Math, other possible broken topic labels at G7/G8/G9 remain untouched and are listed in `reports/MATH_TEACHER_REVIEW_3_7_0.md`. Teacher approval is required before correcting them.
- The current source dataset is mostly Kết nối tri thức với cuộc sống (and Global Success for English); do not silently relabel it as Chân trời sáng tạo or merge book-series datasets.

## QA and release caveats
- `npm run test:all`: 21/21 groups PASS.
- `node --check` across `src/*.js`, `tests/*.js`, `tools/*.js`: PASS.
- Windows NSIS build/launch, live SIWC/OAuth/API calls and Word/MathType acceptance have not been run in the Linux authoring environment. Do not claim the EXE is built or the live flow accepted until tested on Windows.
- Build script: `BUILD_FULL_INSTALLER_3_7_0.bat`; expected EXE `release/Phan_Mem_Tao_Ma_Tran_Pro_V3.7.0_Full_Setup.exe`.

## Continuity rule
After every desktop release, save the source ZIP, README, changelog, QA report, linkage audit, Math review and project memory in Library under `/Projects/Phan_Mem_Tao_Ma_Tran_Pro/Desktop_Releases`; update the same private plugin's skills/references and read back the new release. Never start from an older desktop package once a newer baseline is in project memory.
