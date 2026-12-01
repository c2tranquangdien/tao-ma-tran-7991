# Desktop V.3.7.0 – Release status

## Version and data compatibility
- Desktop version: V.3.7.0.
- App schema: 1.4.1; subject structure version: 1.8.4.
- App ID: `vn.mathexampro.desktop` unchanged; `deleteAppDataOnUninstall:false`.
- 8 subjects; seven-subject data: 621 TOC items, 494 YCCĐ groups, 1,829 requirements; data structure unchanged from V.3.6.0.
- Math seed: 149 lessons / 73 YCCĐ groups; SHA-256 `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e` unchanged.

## Subject selector and tree UI
- Static fallback choices for all eight canonical subjects are present in HTML.
- Native visible `<select>` controls with eight static HTML options are retained on Mục lục and YCCĐ; options are repaired if a legacy initializer empties/renames them. Change events update application `currentSubject`, the legacy selector and both pages.
- Selection is initialized before and after workspace readiness; a pending selection is restored after slow workspace loading.
- Root and nested tree connectors use vertical trunk/horizontal branch CSS; folder icons retained.
- Workspaces remain full width.

## Math teacher-directed mapping migration
- Migration: `math-mapping-directives-2026-11-30-v4`.
- Exact teacher-directed groups: G6 Bài 1; G7 Bài 2–3; G7 Bài 4; G9 Bài 2–3.
- Updates topic/unit and bidirectional links plus matching saved matrix rows.
- Non-explicit old links inside those four groups are archived in `supersededLessonYccdMappings` and removed from active YCCD lesson arrays; no other Math YCCD group or Math seed file is modified.
- Candidate topic label defects elsewhere in Math remain unmodified and are listed in `reports/MATH_TEACHER_REVIEW_3_7_0.md` for teacher confirmation.

## ChatGPT sign-in
- SIWC OAuth/PKCE with a loopback callback and OpenAI system-browser authorization.
- Stable `ext_agent_host_id` is written before starting first OAuth attempt.
- Google sign-in is selected on the OpenAI sign-in page via `Continue with Google` when the user's ChatGPT account is linked to Google.
- The token response alone determines granted scopes. `chatgpt.tokens.use.direct` is required before ChatGPT plan inference.
- OAuth tokens remain in Electron safeStorage/main process. No password/cookie/session data from Word/PowerPoint is accessed.
- Inference is considered successful only after `response.completed`; incomplete/interrupted streams are rejected.
- Account/plan/app eligibility and OpenAI policy/usage limits apply. If plan permission is not granted, use API key or Gemini API.

## Automated verification
- `npm run test:all`: 21/21 groups PASS.
- `node --check` over `src/*.js`, `tests/*.js`, `tools/*.js`: PASS.
- Live SIWC OAuth, OpenAI/Gemini real API calls, Windows NSIS build/GUI launch, and Word/MathType verification not performed in Linux authoring environment.

## Build
- Script: `BUILD_FULL_INSTALLER_3_7_0.bat`.
- Expected EXE: `release/Phan_Mem_Tao_Ma_Tran_Pro_V3.7.0_Full_Setup.exe`.
- Full cumulative installer. Build on Windows, back up user data, install directly over previous version.
