'use strict';

// Minimal LaTeX-to-OMML converter for the constructions most often used in
// Vietnamese lower-secondary mathematics. Native docx/math handles simple
// formulae; this module handles accents, cases, matrices and aligned systems.
const SYMBOLS = {
  alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',pi:'π',rho:'ρ',sigma:'σ',phi:'φ',omega:'ω',
  Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Omega:'Ω',
  times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',approx:'≈',equiv:'≡',
  in:'∈',notin:'∉',subset:'⊂',subseteq:'⊆',cup:'∪',cap:'∩',emptyset:'∅',infty:'∞',
  rightarrow:'→',leftarrow:'←',Rightarrow:'⇒',Leftrightarrow:'⇔',forall:'∀',exists:'∃',therefore:'∴',because:'∵',
  angle:'∠',perp:'⊥',parallel:'∥',notparallel:'∦',cong:'≅',sim:'∼',propto:'∝',triangle:'△',degree:'°',
  sum:'∑',int:'∫',ldots:'…',cdots:'⋯',quad:' ',qquad:'  ',mathbbR:'ℝ',mathbbN:'ℕ',mathbbZ:'ℤ',mathbbQ:'ℚ',
  frown:'⌒',invisible:' '
};

const ADVANCED_LATEX = /\\(?:widehat|hat|overline|bar|overrightarrow|vec|underline|tilde|widetilde|dot|ddot|breve|check|overset|stackrel|begin|end|cases|matrix|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|array|aligned)\b/;

function xmlEscape(value) {
  return String(value ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}
function mathRun(value) {
  const text = String(value ?? '');
  if (!text) return '';
  return `<m:r><m:t${/^\s|\s$/.test(text) ? ' xml:space="preserve"' : ''}>${xmlEscape(text)}</m:t></m:r>`;
}
function mathArg(value) { return `<m:e>${value || mathRun(' ')}</m:e>`; }
function readRawGroup(src, state) {
  while (/\s/.test(src[state.i] || '')) state.i++;
  if (src[state.i] !== '{') return src[state.i++] || '';
  state.i++;
  let depth = 1, out = '';
  while (state.i < src.length && depth) {
    const ch = src[state.i++];
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth) out += ch;
  }
  return out;
}
function readOptionalGroup(src, state) {
  while (/\s/.test(src[state.i] || '')) state.i++;
  if (src[state.i] !== '[') return null;
  state.i++;
  let depth = 1, out = '';
  while (state.i < src.length && depth) {
    const ch = src[state.i++];
    if (ch === '[') depth++;
    else if (ch === ']') depth--;
    if (depth) out += ch;
  }
  return out;
}
function readGroupOmml(src, state) {
  while (/\s/.test(src[state.i] || '')) state.i++;
  if (src[state.i] === '{') {
    state.i++;
    return parseSequence(src, state, '}');
  }
  return parseAtom(src, state);
}
function splitTopLevelRows(body) {
  const rows = [];
  let depth = 0, start = 0;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{' && (i === 0 || body[i - 1] !== '\\')) depth++;
    else if (ch === '}' && (i === 0 || body[i - 1] !== '\\')) depth = Math.max(0, depth - 1);
    else if (ch === '\\' && body[i + 1] === '\\' && depth === 0) {
      rows.push(body.slice(start, i).trim());
      i++; start = i + 1;
    }
  }
  rows.push(body.slice(start).trim());
  return rows.filter((row, index) => row || index < rows.length - 1);
}
function splitTopLevelCells(row) {
  const cells = [];
  let depth = 0, start = 0;
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === '{' && (i === 0 || row[i - 1] !== '\\')) depth++;
    else if (ch === '}' && (i === 0 || row[i - 1] !== '\\')) depth = Math.max(0, depth - 1);
    else if (ch === '&' && depth === 0) { cells.push(row.slice(start, i).trim()); start = i + 1; }
  }
  cells.push(row.slice(start).trim());
  return cells;
}
function buildEquationArray(body) {
  const rows = splitTopLevelRows(body);
  return `<m:eqArr><m:eqArrPr><m:baseJc m:val="left"/></m:eqArrPr>${rows.map(row => {
    const cells = splitTopLevelCells(row);
    const joined = cells.map(x => parseLatexInner(x)).join(mathRun('    '));
    return mathArg(joined);
  }).join('')}</m:eqArr>`;
}
function buildMatrix(body, env) {
  const rows = splitTopLevelRows(body).map(splitTopLevelCells);
  const columnCount = Math.max(1, ...rows.map(row => row.length));
  const matrix = `<m:m><m:mPr><m:baseJc m:val="center"/><m:mcs><m:mc><m:mcPr><m:count m:val="${columnCount}"/><m:mcJc m:val="center"/></m:mcPr></m:mc></m:mcs></m:mPr>${rows.map(row => `<m:mr>${Array.from({length:columnCount},(_,i)=>mathArg(parseLatexInner(row[i] || ''))).join('')}</m:mr>`).join('')}</m:m>`;
  const delimiters = {pmatrix:['(',')'],bmatrix:['[',']'],Bmatrix:['{','}'],vmatrix:['|','|'],Vmatrix:['‖','‖']};
  const pair = delimiters[env];
  if (!pair) return matrix;
  return `<m:d><m:dPr><m:begChr m:val="${xmlEscape(pair[0])}"/><m:endChr m:val="${xmlEscape(pair[1])}"/><m:grow m:val="1"/></m:dPr>${mathArg(matrix)}</m:d>`;
}
function buildCases(body) {
  const array = buildEquationArray(body);
  return `<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=" "/><m:grow m:val="1"/></m:dPr>${mathArg(array)}</m:d>`;
}
function makeAccent(base, character) {
  return `<m:acc><m:accPr><m:chr m:val="${xmlEscape(character)}"/></m:accPr>${mathArg(base)}</m:acc>`;
}
function makeBar(base, position='top') {
  return `<m:bar><m:barPr><m:pos m:val="${position}"/></m:barPr>${mathArg(base)}</m:bar>`;
}
function makeDelimiter(open, close, body) {
  return `<m:d><m:dPr><m:begChr m:val="${xmlEscape(open)}"/><m:endChr m:val="${xmlEscape(close)}"/><m:grow m:val="1"/></m:dPr>${mathArg(body)}</m:d>`;
}
function parseAtom(src, state) {
  if (state.i >= src.length) return mathRun('');
  const ch = src[state.i++];
  if (ch === '{') return parseSequence(src, state, '}');
  if (ch === '(' || ch === '[') return mathRun(ch);
  if (ch !== '\\') return mathRun(ch);
  if (state.i >= src.length) return mathRun('\\');
  let name = '';
  if (/[A-Za-z]/.test(src[state.i])) while (/[A-Za-z]/.test(src[state.i] || '')) name += src[state.i++];
  else name = src[state.i++];

  if (name === 'left' || name === 'right') return parseAtom(src, state);
  if (name === 'begin') {
    const env = readRawGroup(src, state).trim();
    const ending = `\\end{${env}}`;
    const endAt = src.indexOf(ending, state.i);
    if (endAt < 0) throw new Error(`Môi trường LaTeX ${env} thiếu ${ending}.`);
    const body = src.slice(state.i, endAt);
    state.i = endAt + ending.length;
    if (env === 'cases') return buildCases(body);
    if (['matrix','pmatrix','bmatrix','Bmatrix','vmatrix','Vmatrix','array'].includes(env)) return buildMatrix(body, env);
    if (['aligned','align','gathered','eqnarray'].includes(env)) return buildEquationArray(body);
    // Unknown environments are retained as readable math text, not raw TeX commands.
    return parseLatexInner(body);
  }
  if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
    const numerator = readGroupOmml(src, state), denominator = readGroupOmml(src, state);
    return `<m:f><m:fPr/><m:num>${numerator}</m:num><m:den>${denominator}</m:den></m:f>`;
  }
  if (name === 'sqrt') {
    const degreeRaw = readOptionalGroup(src, state);
    const radicand = readGroupOmml(src, state);
    if (degreeRaw !== null) return `<m:rad><m:radPr/><m:deg>${parseLatexInner(degreeRaw)}</m:deg><m:e>${radicand}</m:e></m:rad>`;
    return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${radicand}</m:e></m:rad>`;
  }
  if (['widehat','hat'].includes(name)) return makeAccent(readGroupOmml(src,state), '̂');
  if (['vec','overrightarrow','rightarrow'].includes(name)) return makeAccent(readGroupOmml(src,state), '⃗');
  if (['tilde','widetilde'].includes(name)) return makeAccent(readGroupOmml(src,state), '̃');
  if (name === 'dot') return makeAccent(readGroupOmml(src,state), '̇');
  if (name === 'ddot') return makeAccent(readGroupOmml(src,state), '̈');
  if (name === 'breve') return makeAccent(readGroupOmml(src,state), '̆');
  if (name === 'check') return makeAccent(readGroupOmml(src,state), '̌');
  if (name === 'overline' || name === 'bar') return makeBar(readGroupOmml(src,state), 'top');
  if (name === 'underline') return makeBar(readGroupOmml(src,state), 'bot');
  if (name === 'overset' || name === 'stackrel') {
    const accentRaw = readRawGroup(src, state);
    const base = readGroupOmml(src, state);
    if (/^\\frown$/.test(accentRaw.trim())) return makeAccent(base, '⌒');
    if (/^\\smile$/.test(accentRaw.trim())) return makeAccent(base, '⌣');
    return `<m:limUpp>${mathArg(base)}<m:lim>${parseLatexInner(accentRaw)}</m:lim></m:limUpp>`;
  }
  if (name === 'text' || name === 'mathrm' || name === 'mathbf' || name === 'mathit') {
    const value = readRawGroup(src, state).replace(/\\([A-Za-z]+)/g, '$1');
    return mathRun(value);
  }
  if (name === '{') return mathRun('{');
  if (name === '}') return mathRun('}');
  if (name === '|') return mathRun('|');
  if (name === ',') return mathRun(' ');
  if (name === ';') return mathRun('  ');
  if (name === '!') return '';
  if (name === ' ') return mathRun(' ');
  return mathRun(SYMBOLS[name] || name);
}
function parseSequence(src, state, stopChar=null) {
  const out = [];
  while (state.i < src.length) {
    if (stopChar && src[state.i] === stopChar) { state.i++; break; }
    if (!stopChar && src[state.i] === '}') break;
    let base = parseAtom(src, state);
    let sub = null, sup = null;
    while (state.i < src.length && (src[state.i] === '_' || src[state.i] === '^')) {
      const op = src[state.i++];
      const value = readGroupOmml(src, state);
      if (op === '_') sub = value; else sup = value;
    }
    if (sub !== null && sup !== null) base = `<m:sSubSup>${mathArg(base)}<m:sub>${sub}</m:sub><m:sup>${sup}</m:sup></m:sSubSup>`;
    else if (sub !== null) base = `<m:sSub>${mathArg(base)}<m:sub>${sub}</m:sub></m:sSub>`;
    else if (sup !== null) base = `<m:sSup>${mathArg(base)}<m:sup>${sup}</m:sup></m:sSup>`;
    out.push(base);
  }
  return out.join('');
}
function parseLatexInner(source) {
  const s = String(source ?? '').replace(/\\\(/g,'').replace(/\\\)/g,'').trim();
  const state = {i:0};
  return parseSequence(s, state);
}
function toOmml(source) {
  const content = parseLatexInner(source);
  if (!content) throw new Error('Biểu thức LaTeX không có nội dung.');
  return `<m:oMath>${content}</m:oMath>`;
}

function replaceMathTokensInXml(xml, entries) {
  let output = String(xml || ''), replaced = 0;
  for (const [token, fragment] of entries) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match only the single Word run containing the token. The negative
    // lookahead prevents crossing into a previous or following <w:r>.
    const pattern = new RegExp(
      `<w:r\\b[^>]*>(?:(?!<w:r\\b)[\\s\\S])*?<w:t\\b[^>]*>${escaped}<\\/w:t>(?:(?!<w:r\\b)[\\s\\S])*?<\\/w:r>`
    );
    if (!pattern.test(output)) {
      throw new Error(`Không tìm thấy vị trí nhúng công thức Word cho mã ${token}.`);
    }
    output = output.replace(pattern, fragment);
    replaced++;
  }
  if (entries.some(([token]) => output.includes(token))) {
    throw new Error('Còn mã giữ chỗ công thức chưa được chuyển thành Word Equation.');
  }
  const root = output.match(/<w:document\b[^>]*>/);
  if (root && !/xmlns:m=/.test(root[0])) {
    output = output.replace(
      root[0],
      root[0].slice(0, -1) + ' xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math">'
    );
  }
  return { xml: output, replaced };
}

module.exports = { ADVANCED_LATEX, toOmml, replaceMathTokensInXml };
