'use strict';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function stripMarkdownForStructure(value) {
  return String(value ?? '')
    .replace(/^\s{0,3}#{1,6}\s+/, '')
    .replace(/^\s*\*\*(.*?)\*\*\s*$/, '$1')
    .replace(/^\s*\*(.*?)\*\s*$/, '$1')
    .replace(/^\s*__(.*?)__\s*$/, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '$1');
}
function formatInlinePreview(value) {
  let s = escapeHtml(value);
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');
  s = s.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, (match, label, rawUrl) => {
    try {
      const url = new URL(rawUrl.replace(/&amp;/g, '&'));
      if (!['http:', 'https:'].includes(url.protocol)) return match;
      return `<a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    } catch { return match; }
  });
  return s;
}
function sanitizeSvgPreview(source) {
  const allowed = new Set(['svg','g','line','polyline','polygon','circle','ellipse','rect','path','text','tspan','defs','marker']);
  const attrs = new Set(['viewBox','width','height','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','font-size','font-family','font-weight','text-anchor','dominant-baseline','transform','marker-end','marker-start','id','refX','refY','markerWidth','markerHeight','orient','xmlns']);
  if (/<\s*(?:script|foreignObject|image|iframe|audio|video)\b/i.test(source) || /\bon\w+\s*=|javascript:|https?:\/\//i.test(source)) return '';
  let cleaned = String(source).replace(/<!--[\s\S]*?-->/g, '');
  cleaned = cleaned.replace(/<\/?([A-Za-z][\w:-]*)([^>]*)>/g, (full, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase(); if (!allowed.has(tag)) return '';
    const closing = /^<\//.test(full); if (closing) return `</${tag}>`;
    let safe = '';
    rawAttrs.replace(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, key, a, b) => {
      const name = key; const value = a ?? b ?? '';
      if (!attrs.has(name) || /[<>"']/.test(value) || /url\s*\(|javascript:/i.test(value)) return '';
      safe += ` ${name}="${escapeHtml(value)}"`; return '';
    });
    return /\/\s*>$/.test(full) ? `<${tag}${safe}/>` : `<${tag}${safe}>`;
  });
  if (!/^\s*<svg\b/i.test(cleaned)) return '';
  if (!/viewBox=/i.test(cleaned)) cleaned = cleaned.replace(/<svg\b/i, '<svg viewBox="0 0 640 360"');
  return cleaned;
}
function renderMarkdownPreview(value) {
  const lines = String(value ?? '').replace(/\r/g, '').split('\n');
  const out = []; let i=0;
  const parseCells = line => line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(cell=>cell.trim());
  while (i < lines.length) {
    const raw = lines[i], line = raw.trim();
    if (!line) { out.push('<div class="md-spacer"></div>'); i++; continue; }
    const svgFence = line.match(/^```\s*svg\s*$/i);
    if (svgFence) {
      const svgLines=[]; i++;
      while (i<lines.length&&!/^\s*```\s*$/.test(lines[i])) svgLines.push(lines[i++]);
      if(i<lines.length)i++;
      const svg=sanitizeSvgPreview(svgLines.join('\n'));
      if(svg)out.push(`<div class="md-diagram" role="img" aria-label="Hình minh họa SVG">${svg}</div>`);
      else out.push('<div class="md-diagram-warning">Hình SVG không hợp lệ hoặc chứa thành phần không an toàn; vui lòng kiểm tra nội dung hình.</div>');
      continue;
    }
    if (line.startsWith('|') && i+1<lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i+1])) {
      const headers=parseCells(line); i+=2; const rows=[];
      while(i<lines.length&&lines[i].trim().startsWith('|')) rows.push(parseCells(lines[i++]));
      const head=`<thead><tr>${headers.map(cell=>`<th>${formatInlinePreview(cell)}</th>`).join('')}</tr></thead>`;
      const body=rows.map(row=>`<tr>${headers.map((_,j)=>`<td>${formatInlinePreview(row[j]??'')}</td>`).join('')}</tr>`).join('');
      out.push(`<div class="md-table-wrap"><table class="md-table">${head}<tbody>${body}</tbody></table></div>`); continue;
    }
    if (/^(?:---+|\*\*\*+|___+)\s*$/.test(line)) { out.push('<hr class="md-rule">'); i++; continue; }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) { const level=Math.min(4,heading[1].length);out.push(`<div class="md-heading md-h${level}">${formatInlinePreview(heading[2])}</div>`);i++;continue; }
    const bullet = line.match(/^[-*+]\s+(.*)$/);
    if (bullet) { out.push(`<div class="md-list">• ${formatInlinePreview(bullet[1])}</div>`); i++; continue; }
    const numbered = line.match(/^(\d+[.)])\s+(.*)$/);
    if (numbered) { out.push(`<div class="md-list">${formatInlinePreview(numbered[1])} ${formatInlinePreview(numbered[2])}</div>`); i++; continue; }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) { out.push(`<blockquote class="md-quote">${formatInlinePreview(quote[1])}</blockquote>`); i++; continue; }
    out.push(`<div>${formatInlinePreview(line)}</div>`); i++;
  }
  return out.join('');
}
const api = { escapeHtml, stripMarkdownForStructure, sanitizeSvgPreview, renderMarkdownPreview };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else if (typeof window !== 'undefined') window.MathExamMarkdown = api;
