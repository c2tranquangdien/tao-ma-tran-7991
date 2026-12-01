'use strict';

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || '').trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function normalizeCitation(value, provider = '') {
  if (!value || typeof value !== 'object') return null;
  const url = safeHttpUrl(value.url || value.uri || value.link || value.web?.uri);
  if (!url) return null;
  const title = String(value.title || value.displayName || value.web?.title || url).trim().slice(0, 300);
  return { title: title || url, url, provider };
}

function uniqueCitations(items, provider = '') {
  const seen = new Set();
  const result = [];
  for (const item of items || []) {
    const citation = normalizeCitation(item, provider);
    if (!citation || seen.has(citation.url)) continue;
    seen.add(citation.url);
    result.push(citation);
  }
  return result;
}

function extractOpenAI(data = {}) {
  const citations = [];
  const queries = [];
  let searched = false;
  for (const item of data.output || []) {
    if (item?.type === 'web_search_call') {
      searched = true;
      const qs = item.action?.queries || item.queries || [];
      if (Array.isArray(qs)) queries.push(...qs.filter(x => typeof x === 'string'));
    }
    for (const block of item?.content || []) {
      for (const annotation of block?.annotations || []) {
        if (annotation?.type === 'url_citation') citations.push(annotation);
      }
    }
  }
  for (const source of data.sources || []) citations.push(source);
  const normalized = uniqueCitations(citations, 'OpenAI Web Search');
  return { searched: searched || normalized.length > 0, citations: normalized, queries: [...new Set(queries)] };
}

function extractGemini(data = {}) {
  const citations = [];
  const queries = [];
  let searched = false;
  const steps = data.steps || data.interaction?.steps || [];
  for (const step of steps) {
    if (step?.type === 'google_search_call' || step?.type === 'google_search_result') searched = true;
    const args = step?.arguments || step?.args || step?.result || {};
    const qs = args.queries || args.searchQueries || step?.queries || [];
    if (Array.isArray(qs)) queries.push(...qs.filter(x => typeof x === 'string'));
    const blocks = step?.content || step?.output?.content || [];
    for (const block of (Array.isArray(blocks) ? blocks : [])) {
      for (const annotation of block?.annotations || []) {
        if (annotation?.type === 'url_citation') citations.push(annotation);
      }
    }
  }
  const output = data.output;
  if (Array.isArray(output)) {
    for (const item of output) {
      if (item?.type === 'google_search_call' || item?.type === 'google_search_result') searched = true;
      for (const block of item?.content || []) {
        for (const annotation of block?.annotations || []) {
          if (annotation?.type === 'url_citation') citations.push(annotation);
        }
      }
    }
  }
  const grounding = data.candidates?.[0]?.groundingMetadata || data.groundingMetadata || {};
  const webQueries = grounding.webSearchQueries || [];
  if (Array.isArray(webQueries)) queries.push(...webQueries.filter(x => typeof x === 'string'));
  if (webQueries.length) searched = true;
  for (const chunk of grounding.groundingChunks || []) {
    if (chunk?.web) citations.push(chunk.web);
  }
  const normalized = uniqueCitations(citations, 'Google Search');
  return { searched: searched || normalized.length > 0, citations: normalized, queries: [...new Set(queries)] };
}


function decodeHtml(value) {
  return String(value || '').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) || 0));
}
function stripHtml(value) {
  return decodeHtml(String(value || '').replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')).trim();
}
function parseDuckDuckGo(html, provider = 'DuckDuckGo') {
  const results = [];
  const blocks = String(html || '').match(/<div[^>]+class=["'][^"']*result[^"']*["'][\s\S]*?(?=<div[^>]+class=["'][^"']*result|$)/gi) || [];
  for (const block of blocks) {
    const link = block.match(/<a[^>]+class=["'][^"']*result__a[^"']*["'][^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i)
      || block.match(/<a[^>]+href=["']([^"']+)["'][^>]+class=["'][^"']*result__a[^"']*["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!link) continue;
    let url = decodeHtml(link[1]);
    try {
      if (url.startsWith('//')) url = `https:${url}`;
      const parsed = new URL(url);
      const redirect = parsed.searchParams.get('uddg');
      if (redirect) url = redirect;
    } catch {}
    const title = stripHtml(link[2]);
    const snippetMatch = block.match(/class=["'][^"']*result__snippet[^"']*["'][^>]*>([\s\S]*?)<\//i);
    const snippet = stripHtml(snippetMatch?.[1] || '');
    const citation = normalizeCitation({ title, url }, provider);
    if (citation && !results.some(x => x.url === citation.url)) results.push({ ...citation, snippet });
    if (results.length >= 8) break;
  }
  return results;
}
function parseBingRss(xml, provider = 'Bing RSS') {
  const results = [];
  for (const match of String(xml || '').matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const block = match[1];
    const title = stripHtml(block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '');
    const url = decodeHtml(block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
    const snippet = stripHtml(block.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || '');
    const citation = normalizeCitation({ title, url }, provider);
    if (citation && !results.some(x => x.url === citation.url)) results.push({ ...citation, snippet });
    if (results.length >= 8) break;
  }
  return results;
}
async function getText(url, timeoutMs = 12000) {
  if (typeof fetch !== 'function') throw new Error('Phiên bản Node.js hiện tại không có fetch. Hãy dùng Node.js 22 trở lên.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET', redirect: 'follow', signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36',
        'Accept': 'text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8', 'Accept-Language': 'vi,en;q=0.8' }
    });
    if (!response.ok) { const error = new Error(`HTTP ${response.status} từ công cụ tìm kiếm.`); error.status = response.status; throw error; }
    return await response.text();
  } finally { clearTimeout(timer); }
}
async function searchInternet(query, { limit = 8, timeoutMs = 12000 } = {}) {
  const q = String(query || '').replace(/\s+/g, ' ').trim().slice(0, 700);
  if (!q) throw new Error('Câu truy vấn Internet đang trống.');
  const count = Math.max(1, Math.min(8, Number(limit) || 8));
  const errors = [];
  try {
    const html = await getText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, timeoutMs);
    const results = parseDuckDuckGo(html).slice(0, count);
    if (results.length) return { searched: true, searchProvider: 'DuckDuckGo', queries: [q], results, citations: results.map(({ title, url, provider }) => ({ title, url, provider })) };
    errors.push('DuckDuckGo không trả kết quả có liên kết.');
  } catch (e) { errors.push(`DuckDuckGo: ${e.message}`); }
  try {
    const xml = await getText(`https://www.bing.com/search?format=rss&q=${encodeURIComponent(q)}`, timeoutMs);
    const results = parseBingRss(xml).slice(0, count);
    if (results.length) return { searched: true, searchProvider: 'Bing RSS', queries: [q], results, citations: results.map(({ title, url, provider }) => ({ title, url, provider })) };
    errors.push('Bing RSS không trả kết quả có liên kết.');
  } catch (e) { errors.push(`Bing: ${e.message}`); }
  const error = new Error(`Không thể tra cứu Internet bằng công cụ dự phòng. ${errors.join(' | ')}`);
  error.code = 'WEB_SEARCH_UNAVAILABLE';
  throw error;
}
function searchContext(results = []) {
  return (results || []).map((r, i) => `${i + 1}. ${r.title}\nURL: ${r.url}\nTóm tắt từ kết quả tìm kiếm: ${r.snippet || '(không có mô tả)'} `).join('\n\n');
}

function sourceMarkdown(citations = []) {
  return uniqueCitations(citations).map(c => `- [${c.title}](${c.url})`).join('\n');
}

module.exports = { safeHttpUrl, normalizeCitation, uniqueCitations, extractOpenAI, extractGemini, sourceMarkdown, decodeHtml, stripHtml, parseDuckDuckGo, parseBingRss, searchInternet, searchContext };
