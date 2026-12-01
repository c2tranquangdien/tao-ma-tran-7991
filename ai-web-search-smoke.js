'use strict';
const assert=require('node:assert/strict');
const Web=require('../src/ai-web-search.js');
const openai=Web.extractOpenAI({output:[
 {type:'web_search_call',action:{queries:['Thông tư mới Bộ GDĐT']}},
 {type:'message',content:[{type:'output_text',text:'Đã tìm thấy.',annotations:[{type:'url_citation',title:'Bộ GDĐT',url:'https://moet.gov.vn/van-ban/abc'}]}]}
]});
assert.equal(openai.searched,true);
assert.deepEqual(openai.queries,['Thông tư mới Bộ GDĐT']);
assert.equal(openai.citations.length,1);
assert.equal(openai.citations[0].title,'Bộ GDĐT');
const gemini=Web.extractGemini({steps:[
 {type:'google_search_call',arguments:{queries:['GDPT 2018']}},
 {type:'model_output',content:[{type:'text',text:'Kết quả.',annotations:[{type:'url_citation',title:'Cổng thông tin',url:'https://moet.gov.vn/'}]}]}
]});
assert.equal(gemini.searched,true);
assert.equal(gemini.citations.length,1);
const legacy=Web.extractGemini({candidates:[{groundingMetadata:{webSearchQueries:['chương trình giáo dục'],groundingChunks:[{web:{uri:'https://vbpl.vn/',title:'CSDL văn bản'}}]}}]});
assert.equal(legacy.searched,true);
assert.equal(legacy.citations[0].url,'https://vbpl.vn/');
assert.equal(Web.normalizeCitation({url:'javascript:alert(1)',title:'unsafe'}),null,'Non-HTTP(S) citations are rejected');
assert.equal(Web.uniqueCitations([{url:'https://example.com'},{url:'https://example.com'}]).length,1,'Duplicate citations are removed');
assert.match(Web.sourceMarkdown(openai.citations),/\[Bộ GDĐT\]\(https:\/\/moet\.gov\.vn/);

const ddg=Web.parseDuckDuckGo(`<div class="result results_links results_links_deep web-result"><div class="result__title"><a class="result__a" href="https://moet.gov.vn/van-ban/abc">Bộ Giáo dục &amp; Đào tạo</a></div><a class="result__snippet">Văn bản hướng dẫn kiểm tra, đánh giá.</a></div>`);
assert.equal(ddg.length,1,'DuckDuckGo HTML parser finds a result link');
assert.equal(ddg[0].url,'https://moet.gov.vn/van-ban/abc');
assert.equal(ddg[0].title,'Bộ Giáo dục & Đào tạo');
const bing=Web.parseBingRss(`<rss><channel><item><title>Văn bản Bộ GDĐT</title><link>https://moet.gov.vn/van-ban/xyz</link><description>Thông tin chính thức</description></item></channel></rss>`);
assert.equal(bing.length,1,'Bing RSS parser finds a result link');
assert.equal(bing[0].url,'https://moet.gov.vn/van-ban/xyz');


const fs=require('node:fs');
const path=require('node:path');
const mainSource=fs.readFileSync(path.join(__dirname,'..','src','main.js'),'utf8');
const appSource=fs.readFileSync(path.join(__dirname,'..','src','app.js'),'utf8');
const markdownSource=fs.readFileSync(path.join(__dirname,'..','src','markdown-format.js'),'utf8');
assert.match(mainSource,/body\.tools=\[\{type:'web_search'/,'OpenAI explicit web research calls Responses web_search');
assert.match(mainSource,/body\.tool_choice='auto'/,'OpenAI web search is optional so unsupported tool availability does not block the answer');
assert.match(mainSource,/AIWebSearch\.searchInternet\(prompt/,'OpenAI falls back to independent Internet search when no web-search event is returned');
assert.match(mainSource,/tools:\[\{type:'google_search'\}\]/,'Gemini Interactions uses Google Search');
assert.match(mainSource,/independent web search/,'Gemini falls back to independent search if grounding is unavailable');
assert.match(appSource,/webSearch:true/,'Dedicated AI research action explicitly enables web search');
assert.match(appSource,/searchFallback/,'ChatGPT plan and in-app AI use independent web search fallback');
assert.match(appSource,/function formatAIWebSources/,'AI-generated exam/outline text appends provider citations');
assert.ok(appSource.includes('markdownToWordBlocks') && appSource.includes('$1 – $2') && appSource.includes('https?:\\/\\/'),'Word export preserves citation title and URL');
assert.match(markdownSource,/target="_blank" rel="noopener noreferrer"/,'Research citations render as safe clickable links');
console.log('AI web-search smoke test: PASS (OpenAI/Gemini tools, citation parsing/rendering, DOCX source links, URL allowlist and duplicate suppression)');
