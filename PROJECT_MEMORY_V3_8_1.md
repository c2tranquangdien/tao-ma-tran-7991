# PROJECT MEMORY – PHẦN MỀM TẠO MA TRẬN PRO – DESKTOP V.3.8.1

## Release marker
- Current baseline: V.3.8.1, cumulative from V.3.8.0.
- App ID: `vn.mathexampro.desktop` (immutable).
- App schema: `1.4.1`; subject structure: `1.8.5`.
- Plugin ID: `plugins_6b07734b7be88191bbb5c1ec4081ff37`; plugin version is independent from desktop version and must be advanced after release.
- Preserve userData/SQLite, saved matrices, saved exams, question bank, source exam library, API settings/safeStorage, teacher edits, approvals, tombstones and user-created rows.

## Data inventory
- 32 subject-grade catalog records across eight THCS subjects.
- Seven non-Math subjects: 636 TOC lesson records, 494 YCCĐ groups and 1,813 requirement statements.
- Math seed: 149 lessons, 73 YCCĐ groups and 272 requirement statements.
- Aggregate inventory: 785 lessons, 567 YCCĐ groups and 2,085 requirement statements.
- Math seed hash: `f7d2f4c86cde541e1c0ac5792a1091fd9d551f70c232c3adb6f9e052c5a0946e` (must remain unchanged).

## V.3.8.1 functional changes
1. `restoreMathSeedBaseline(seedData)` revives stable Math rows removed by prior retire tombstones and repairs Math catalog counts. Merge by ID, preserving teacher edits/approvals and avoiding duplicates.
2. Literature and English TOC render by semester I/II. They must not get synthetic formal chapters.
3. Native `examSubject` select has eight subjects and synchronizes with global current subject and global selector.
4. Matrix tree checkboxes are direct click targets. Parent selection propagates to descendants; partial child selection sets indeterminate state.
5. Configuration creation goes to Matrix tab; saving Matrix goes to Specification tab; saving Specification exports a single `.mepx` with configuration, matrix and specification. The file writer removes key/token/secret fields and uses atomic rename.
6. Matrix and Specification include Create exam from bank. Selection is random but constrained by subject, grade, type, cognitive level and best available YCCD/lesson/topic/unit/chapter reference. Insufficient bank inventory displays required/provided/missing counts; no incomplete exam is silently accepted.
7. Chapter numbering remains Roman only for formal Chapters. Topic numbering is Arabic. Informatics program topics written as Roman headings are displayed as Arabic topic numbers; duplicate letter labels are removed from YCCĐ display.
8. English YCCĐ skills are consolidated as `Listening (Nghe)`, `Speaking (Nói)`, `Reading (Đọc)`, `Writing (Viết)`, with requirement lists attached.
9. KNTT Technology Grade 9 is separated into four book/module folders: Career Orientation (5 lessons), Electrical Installation (7), Fruit Growing (8), Food Processing (7). Only Food Processing has two formal chapters in the verified TOC used for this release.
10. Question bank supports add, view/edit and delete in chapter, topic, unit and lesson contexts. Auto-code generation for direct Chapter adds no longer calls import-scoped `makeCode`.

## Linkage policy and audit
- Non-Math links remain source-derived candidates; none are promoted to `teacher-approved` by this release.
- Lesson-level references in non-Math subjects: 345/636 lessons currently have at least one direct YCCD lesson reference; 291 have no direct lesson reference.
- YCCD groups with a direct lesson/chapter reference: 362/494; 132 have no direct reference.
- Formal TOC chapter nodes: 101; 92 have a YCCD chapter reference and 9 have none. A chapter reference is not equivalent to teacher approval.
- Math keeps the four teacher-directed approved groups from V.3.7.0; the other 69 Math groups are not rewritten in this release.
- Literature/English are cross-cutting skill mappings, not proof that every lesson exclusively belongs to one skill. Check with lesson sequence/PPCT before exam planning.

## Technology Grade 9 source boundary
- KNTT folders: Career Orientation, Electrical Installation, Fruit Growing, Food Processing.
- Module lesson counts: 5, 7, 8, 7 respectively.
- Two formal chapters apply only to Food Processing. The other three display under semester/book/module without invented chapter hierarchy.
- The YCCĐ source includes additional optional modules (e.g. industrial, agricultural, service module themes) without corresponding detailed KNTT book TOCs in the supplied source. These remain review-only and must not be forced into the four folders above.

## QA / limitations
- `npm run test:all`: 23/23 groups PASS.
- `npm run test:381`: PASS.
- `node --check` for all source/test/tool JavaScript: PASS.
- Source ZIP integrity: PASS.
- Windows NSIS build, direct upgrade, Windows GUI runtime, live OAuth/API and Microsoft Word/MathType verification remain pending.
- Do not claim desktop EXE built or full teacher approval of all candidate mappings.

## Continuity rule
After each desktop release, save source ZIP, README, changelog, QA, linkage audit, data-gap report and project memory to `/Projects/Phan_Mem_Tao_Ma_Tran_Pro/Desktop_Releases`. Update the same private plugin by overlay, preserving its ID and App binding, then read back plugin manifests, skills and current release ID.
