# DATA GAP / ACCEPTANCE REPORT – V.3.8.0

## Confirmed data recovery
- The reported empty Mathematics curriculum/YCCĐ screen was a UI/data-selection failure, not a missing Math source asset. The v3.7.0 source bundle still contains `assets/seed-data.json`: 149 lessons, 73 YCCĐ groups, 272 requirements; SHA-256 matches the preserved project manifest. The 3.8 runtime now repairs numbering in the workspace while leaving the seed file byte-identical.
- The v3.4.8 ZIP was not available among current attachments or Library sources located in this session. It was not needed to recover Math. Exact comparison with the separate 3.4.8 ZIP is therefore not claimed.

## Items that still require subject-teacher review
- 298/621 non-Math lessons have no direct YCCĐ link; 108/494 YCCĐ groups have no lesson/chapter/program-topic reference; 8/127 hierarchy headings have no YCCĐ reference.
- 323 lessons, 386 YCCĐ groups and 119 headings have references or candidates, but these are not all teacher-approved. Literature/English cross-cutting skill relations require per-unit/PPCT review.
- No original printed-SGK page locators are included in the supplied combined TOC file; the TOC entries cannot be represented as verified page references.
- The supplied content for optional Technology grade 9 modules and some Informatics A/B choices remains limited to the source TOC; verify against the specific adopted book/option before formal exam planning.
- Math's remaining possible split/fragmented topic labels listed in `MATH_TEACHER_REVIEW_3_7_0.md` remain unchanged until the teacher directs correction.

## AI connectivity gap
- Gemini API-key integration remains distinct from consumer Gemini web login. The Gemini Web control launches the website only and does not provide an OAuth token to the desktop app.
- A true Gemini OAuth add-in needs the teacher's Google Cloud project, OAuth client ID, allowed redirect URI/loopback scheme, consent screen and API/service enablement. No such project or client credentials were attached. Never paste a client secret into chat. The app does not claim Gemini OAuth sign-in is complete.
- The requested single AI-selection tab exposing all four modes (Gemini OAuth, ChatGPT OAuth, Gemini API key, OpenAI API key) is not yet unified. Current controls are split by provider/auth path: Gemini API key, OpenAI API key and ChatGPT OAuth/plan; Gemini Web is only a shortcut. The interface still needs a consolidated provider/auth picker and Gemini OAuth implementation.
- ChatGPT OAuth/PKCE is present. `Continue with Google` is handled on OpenAI's hosted login page if the ChatGPT account has a Google login linked; that is not a Gemini login.
- Live provider API calls, subscription/entitlement access and model availability depend on each teacher's separate provider account and quota; these were not tested with private credentials.

## Desktop acceptance gap
- Current artifact is a source ZIP, not a built Windows installer.
- Build NSIS and launch on Windows with `BUILD_FULL_INSTALLER_3_8_0.bat`.
- Test direct upgrade over existing installation while preserving `%APPDATA%`/userData, SQLite, matrices, question bank, exams, teacher edits, API/safeStorage.
- Test live Gemini/OpenAI API, ChatGPT OAuth/plan scope, and real DOCX in Word including equations, drawings and MathType/OLE. Automated contract/smoke tests do not replace these acceptance tests.
