# Desktop V.4.1.0 – Release status

## Automated QA
- `npm run test:all`: 26/26 groups PASS.
- `node --check`: all JavaScript in `src`, `tests`, `tools` PASS.
- V4.1.0 targeted test covers Math YCCD rendering, folder/file library, path aliases, unique names, saved online copy, rich editor, sections, teacher preview/tryout and DOCX import.
- Math seed hash unchanged.

## DOCX parser sample check
- `MAU_IMPORT_NGAN_HANG_CAU_HOI.docx`: text/HTML parsed; 1 table.
- `MAU_IMPORT_YCCD.docx`: text/HTML parsed; 1 table.
- `DE_MAU_KIEM_TRA.docx`: 72 OMML equations and 7 tables parsed; OMML represented in LaTeX HTML.
- These samples contain no MathType OLE and no embedded images; they do not constitute full MathType runtime acceptance.

## Not yet accepted on Windows
- NSIS EXE has not been built/launched here.
- Direct upgrade and SQLite migration from existing Windows installation not tested.
- Microsoft Word/MathType/OLE, print/PDF, image rendering, API/OAuth, camera/device and student local portal require Windows runtime testing.
- The student portal is not a cloud/multi-device web service.
