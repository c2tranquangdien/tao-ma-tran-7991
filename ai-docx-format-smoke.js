'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { toOmml, replaceMathTokensInXml } = require('../src/math-omml');
const { stripMarkdownForStructure, renderMarkdownPreview } = require('../src/markdown-format');

// Markdown rendering: no visible #/* syntax and no untrusted HTML injection.
const sampleMarkdown = `**ĐỀ KIỂM TRA**\n\n### PHẦN I. TRẮC NGHIỆM\n*Thí sinh chọn đáp án.*\n\n**Câu 1 (0,25 điểm):** Tính $\u007bx+1\u007d$\n---`;
const preview = renderMarkdownPreview(sampleMarkdown);
assert.match(preview, /<strong>ĐỀ KIỂM TRA<\/strong>/);
assert.match(preview, /class="md-heading md-h3"/);
assert.doesNotMatch(preview, /###|\*\*|<script/i);
assert.equal(stripMarkdownForStructure('### **PHẦN III. TỰ LUẬN**'), 'PHẦN III. TỰ LUẬN');
assert.equal(stripMarkdownForStructure('**Câu 1 (0,25 điểm):** Nội dung'), 'Câu 1 (0,25 điểm): Nội dung');

// Advanced Vietnamese-school math LaTeX must become real OMML structures.
const cases = toOmml('\\begin{cases}3x-y=5\\\\2x+3y=7\\end{cases}');
assert.match(cases, /<m:oMath>/);
assert.match(cases, /<m:d>/, 'cases uses a scalable left brace delimiter');
assert.match(cases, /<m:eqArr>/, 'cases uses an equation array');
assert.equal((cases.match(/<m:e>/g) || []).length >= 3, true);
const angle = toOmml('\\widehat{ABC}');
assert.match(angle, /<m:acc>/, 'Vietnamese angle-hat notation is represented as an OMML accent');
const arc = toOmml('\\overset{\\frown}{AB}');
assert.match(arc, /<m:acc>/, 'arc accent is represented as an OMML accent');
const rootFraction = toOmml('\\sqrt{\\frac{a_1+b^2}{c}}');
assert.match(rootFraction, /<m:rad>/);
assert.match(rootFraction, /<m:f>/);
assert.match(rootFraction, /<m:sSub>/);
assert.match(rootFraction, /<m:sSup>/);
const vector = toOmml('\\vec{AB}');
assert.match(vector, /<m:acc>/);

// Replace only the run containing a formula token; surrounding Word text survives.
const token = '__MATHPRO_OMML_000001__';
const sourceXml = `<w:document xmlns:w="urn:w"><w:body><w:p><w:r><w:t>BEFORE</w:t></w:r><w:r><w:t xml:space="preserve">${token}</w:t></w:r><w:r><w:t>AFTER</w:t></w:r></w:p></w:body></w:document>`;
const replaced = replaceMathTokensInXml(sourceXml, [[token, angle]]);
assert.equal(replaced.replaced, 1);
assert.match(replaced.xml, /BEFORE/);
assert.match(replaced.xml, /AFTER/);
assert.match(replaced.xml, /<m:oMath>/);
assert.match(replaced.xml, /xmlns:m="http:\/\/schemas\.openxmlformats\.org\/officeDocument\/2006\/math"/);
assert.doesNotMatch(replaced.xml, /MATHPRO_OMML/);


// Verify the DOCX inline scanner recognizes unwrapped and wrapped math spans.
const mainSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'main.js'), 'utf8');
const scannerStart = mainSource.indexOf('function findMathSpan(');
const scannerEnd = mainSource.indexOf('\nfunction inlineChildren', scannerStart);
assert.ok(scannerStart >= 0 && scannerEnd > scannerStart, 'inline math scanner is present');
const scannerContext = {};
vm.runInNewContext(`${mainSource.slice(scannerStart, scannerEnd)}\nthis.findMathSpan = findMathSpan;`, scannerContext);
const bareCasesText = 'Cho hệ: \\begin{cases}3x-y=5\\\\2x+3y=7\\end{cases}';
const bareCasesAt = bareCasesText.indexOf('\\begin');
const bareCasesSpan = scannerContext.findMathSpan(bareCasesText, bareCasesAt);
assert.match(bareCasesSpan.latex, /^\\begin\{cases\}/);
assert.match(bareCasesSpan.latex, /\\end\{cases\}$/);
const wrappedAccentText = 'Góc $\u007b\\widehat{ABC}\u007d$ là góc vuông.';
const wrappedAccentAt = wrappedAccentText.indexOf('$');
const wrappedAccentSpan = scannerContext.findMathSpan(wrappedAccentText, wrappedAccentAt);
assert.equal(wrappedAccentSpan.latex, '\\widehat{ABC}');
const unwrappedRootText = 'Biểu thức \\sqrt{\\frac{a_1+b^2}{c}} còn lại';
const unwrappedRootSpan = scannerContext.findMathSpan(unwrappedRootText, unwrappedRootText.indexOf('\\sqrt'));
assert.match(unwrappedRootSpan.latex, /^\\sqrt/);

// Exercise the real Markdown-aware exam parser from app.js without launching Electron.
const appSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
const parserStart = appSource.indexOf('function stripExamMarkdownLine');
const parserEnd = appSource.indexOf('\nfunction parseExamDocxToItems', parserStart);
assert.ok(parserStart >= 0 && parserEnd > parserStart, 'exam parser source is present');
const parserSource = appSource.slice(parserStart, parserEnd);
const splitExamText = text => {
  const parts = String(text).split(/\[(ĐỀ KIỂM TRA|ĐÁP ÁN[^\]]*)\]/i);
  let exam = '', answer = '';
  for (let i = 1; i < parts.length; i += 2) {
    if (parts[i].toUpperCase().includes('ĐỀ')) exam = parts[i + 1] || '';
    else answer = parts[i + 1] || '';
  }
  return { exam: exam.trim(), answer: answer.trim() };
};
let unique = 0;
const context = {
  window: { MathExamMarkdown: { stripMarkdownForStructure } },
  splitExamText,
  uid: () => `test-${++unique}`
};
vm.runInNewContext(`${parserSource}\nthis.parseExamTextToItems = parseExamTextToItems;`, context);
const examText = `[ĐỀ KIỂM TRA]\n**ĐỀ KIỂM TRA THƯỜNG XUYÊN MÔN TOÁN LỚP 9**\n\n### PHẦN I. CÂU TRẮC NGHIỆM NHIỀU LỰA CHỌN (0,25 điểm)\n*Thí sinh chỉ chọn một phương án.*\n\n**Câu 1 (0,25 điểm):** Phương trình nào sau đây là bậc nhất hai ẩn $\\u007bx\\u007d$ và $\\u007by\\u007d$?\nA. $\\u007b2x+3y=5\\u007d$\nB. $\\u007b0x+0y=7\\u007d$\nC. $\\u007b3x-5y=2\\u007d$\nD. $\\u007bxy+x=1\\u007d$\n\n### PHẦN III. TỰ LUẬN (6,0 điểm)\n**Câu 2 (1,0 điểm):** Giải hệ $\\u007b\\\\begin{cases}3x-y=5\\\\2x+3y=7\\end{cases}\\u007d$\n\n[ĐÁP ÁN - HƯỚNG DẪN CHẤM]\n### PHẦN I\n**Câu 1:** A.\nGiải thích: phương trình bậc nhất hai ẩn có dạng ax+by=c, với a và b không đồng thời bằng 0.\n### PHẦN III\n**Câu 2 (1,0 điểm):**\nThế và giải hệ, thu được nghiệm phù hợp.`;
const items = context.parseExamTextToItems(examText);
assert.equal(items.length, 2, 'Markdown heading markers must not prevent question detection');
assert.equal(items[0].type, 'Trắc nghiệm nhiều lựa chọn');
assert.equal(items[0].score, 0.25);
assert.equal(items[0].options[0].includes('2x+3y=5'), true);
assert.equal(items[0].answer, 'A.');
assert.equal(items[1].type, 'Tự luận');
assert.equal(items[1].score, 1);
assert.match(items[1].text, /begin\{cases\}/);
assert.match(items[1].solution, /Thế và giải hệ/);

console.log('AI/Markdown/LaTeX-to-Word formatting smoke test: PASS');
