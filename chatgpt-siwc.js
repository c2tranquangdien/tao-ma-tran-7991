'use strict';

// Sign in with ChatGPT for an open-source local desktop client.
// OAuth is performed in the system browser with loopback + PKCE. Tokens must
// only be persisted by the caller through Electron safeStorage.
const crypto = require('node:crypto');
const http = require('node:http');
const https = require('node:https');
const { URL, URLSearchParams } = require('node:url');

const AUTH_BASE = 'https://auth.openai.com';
const RESOURCE = 'https://api.openai.com/v1';
const ISSUER = 'https://auth.openai.com';
const PLAN_SCOPE = 'chatgpt.tokens.use.direct';
const REQUESTED_SCOPE = 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct';
const HOST_LABEL = 'Phan Mem Tao Ma Tran Pro';
let discoveryCache = null;
let discoveryAt = 0;
const refreshFlights = new Map();

function b64url(buf) { return Buffer.from(buf).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function randomToken(bytes = 32) { return b64url(crypto.randomBytes(bytes)); }
function parseJwt(token) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('ID token không đúng định dạng JWT.');
  const decode = part => JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
  return { header: decode(parts[0]), payload: decode(parts[1]), signingInput: `${parts[0]}.${parts[1]}`, signature: Buffer.from(parts[2].replace(/-/g, '+').replace(/_/g, '/'), 'base64') };
}
function httpRequest(urlValue, options = {}, body = null, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlValue);
    const transport = url.protocol === 'http:' ? http : https;
    const req = transport.request(url, { method: options.method || 'GET', headers: options.headers || {}, timeout: timeoutMs }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(Buffer.from(c)));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        if (res.statusCode < 200 || res.statusCode >= 300) {
          let detail = text.slice(0, 1200);
          try { const parsed = JSON.parse(text); detail = parsed.error_description || parsed.error?.message || parsed.message || parsed.error || detail; } catch {}
          const e = new Error(`HTTP ${res.statusCode}: ${detail}`); e.status = res.statusCode; reject(e); return;
        }
        if (!text) { resolve({}); return; }
        try { resolve(JSON.parse(text)); } catch { resolve({ raw: text }); }
      });
    });
    req.on('timeout', () => req.destroy(new Error('Yêu cầu OAuth quá thời gian chờ.')));
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}
async function getDiscovery() {
  if (discoveryCache && Date.now() - discoveryAt < 6 * 60 * 60 * 1000) return discoveryCache;
  const data = await httpRequest(`${AUTH_BASE}/.well-known/openid-configuration`);
  if (!data.jwks_uri || !data.token_endpoint || !data.authorization_endpoint) throw new Error('OpenID configuration của OpenAI thiếu endpoint bắt buộc.');
  discoveryCache = data; discoveryAt = Date.now(); return data;
}
async function verifyIdToken(idToken, { nonce, clientId, expectedSubject = '' } = {}) {
  const jwt = parseJwt(idToken);
  if (jwt.header.alg !== 'RS256' || !jwt.header.kid) throw new Error('ID token sử dụng thuật toán hoặc khóa không được hỗ trợ.');
  const discovery = await getDiscovery();
  const jwks = await httpRequest(discovery.jwks_uri);
  const jwk = (jwks.keys || []).find(k => k.kid === jwt.header.kid && (!k.alg || k.alg === 'RS256'));
  if (!jwk) throw new Error('Không tìm thấy khóa ký ID token của OpenAI.');
  const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  const valid = crypto.verify('RSA-SHA256', Buffer.from(jwt.signingInput), key, jwt.signature);
  if (!valid) throw new Error('Chữ ký ID token không hợp lệ.');
  const p = jwt.payload;
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
  if (p.iss !== ISSUER) throw new Error('Issuer ID token không hợp lệ.');
  if (!aud.includes(clientId)) throw new Error('Audience ID token không khớp client ID đã đăng ký.');
  if (aud.length>1 && p.azp!==clientId) throw new Error('Authorized party trong ID token không khớp client ID đã đăng ký.');
  if (!p.sub || (expectedSubject && p.sub !== expectedSubject)) throw new Error('Tài khoản ChatGPT trả về không khớp hồ sơ đã chọn.');
  if (!Number.isFinite(Number(p.exp)) || Number(p.exp) <= now) throw new Error('ID token đã hết hạn.');
  if (p.nbf && Number(p.nbf) > now + 30) throw new Error('ID token chưa đến thời điểm hợp lệ.');
  if (nonce && p.nonce !== nonce) throw new Error('Nonce ID token không khớp phiên đăng nhập hiện tại.');
  return { subject: p.sub, email: String(p.email || ''), name: String(p.name || p.preferred_username || ''), picture: String(p.picture || ''), issuer: p.iss, audience: p.aud, idTokenPayload: p };
}
function safeRecord(record) {
  if (!record || typeof record !== 'object') return null;
  return { ...record, scopes: Array.isArray(record.scopes) ? record.scopes : String(record.scope || '').split(/\s+/).filter(Boolean) };
}
function publicStatus(record) {
  const r = safeRecord(record);
  if (!r) return { signedIn: false, canUsePlan: false, email: '', name: '', status: 'disconnected' };
  const scopes = new Set(r.scopes || []);
  const canUsePlan = scopes.has(PLAN_SCOPE) && !!r.refresh_token;
  return { signedIn: true, canUsePlan, email: r.email || '', name: r.name || '', picture: r.picture || '', status: canUsePlan ? 'connected-plan' : 'connected-identity', expiresAt: Number(r.expires_at || 0) || null, earliestRefreshAt: r.earliest_refresh_at || null };
}
async function signIn({ currentRecord, hostId, saveRecord, openExternal, timeoutMs = 300000 }) {
  const current = safeRecord(currentRecord);
  const stableHostId = hostId || `urn:uuid:${crypto.randomUUID()}`;
  const state = randomToken(32), nonce = randomToken(32), verifier = randomToken(48);
  const challenge = b64url(crypto.createHash('sha256').update(verifier).digest());
  let callbackResolve, callbackSettled = false, timer = null;
  const callbackResult = new Promise((resolve, reject) => {
    callbackResolve = {
      resolve: value => { if (!callbackSettled) { callbackSettled = true; resolve(value); } },
      reject: error => { if (!callbackSettled) { callbackSettled = true; reject(error); } }
    };
  });
  // Attach a handler immediately so an early loopback error cannot become an unhandled rejection.
  callbackResult.catch(() => {});
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url || '/', 'http://127.0.0.1');
    if (u.pathname !== '/auth/callback') { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
    const returnedState = u.searchParams.get('state') || '';
    if (returnedState !== state) { res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('OAuth state validation failed. You may close this tab.'); callbackResolve.reject(new Error('State OAuth không khớp. Hãy thử đăng nhập lại.')); return; }
    const error = u.searchParams.get('error');
    if (error) {
      const desc = u.searchParams.get('error_description') || error;
      res.writeHead(error === 'access_denied' ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>ChatGPT sign-in</title><h2>Đăng nhập ChatGPT chưa hoàn tất</h2><p>Bạn có thể đóng trang này và quay lại phần mềm.</p>');
      callbackResolve.reject(new Error(error === 'access_denied' ? 'Thầy đã hủy hoặc chưa cấp quyền trong trang ChatGPT.' : `Đăng nhập ChatGPT gặp lỗi: ${desc}`)); return;
    }
    const code = u.searchParams.get('code');
    const issuedClientId = u.searchParams.get('client_id') || '';
    if (!code) { res.writeHead(400); res.end('Missing authorization code.'); callbackResolve.reject(new Error('OpenAI không trả về authorization code.')); return; }
    if (current && issuedClientId && issuedClientId !== current.client_id) { res.writeHead(400); res.end('Client registration mismatch.'); callbackResolve.reject(new Error('Client ID trả về không khớp hồ sơ ChatGPT đã chọn.')); return; }
    if (!current && !issuedClientId) { res.writeHead(400); res.end('Missing issued client ID.'); callbackResolve.reject(new Error('Đăng ký lần đầu không trả về client ID được cấp.')); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('<!doctype html><html lang="vi"><meta charset="utf-8"><title>Đã kết nối ChatGPT</title><body style="font:16px Segoe UI,Arial;padding:32px;color:#193b5b"><h2>Đã xác thực với ChatGPT</h2><p>Thầy có thể đóng trang này và quay lại Phần mềm tạo ma trận Pro.</p></body></html>');
    callbackResolve.resolve({ code, clientId: current?.client_id || issuedClientId, scopesFromCallback: (u.searchParams.get('scope') || '').split(/\s+/).filter(Boolean) });
  });
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const address = server.address();
    const redirectUri = `http://127.0.0.1:${address.port}/auth/callback`;
    const clientId = current?.client_id || 'dynamic_agent_client';
    const params = new URLSearchParams({ client_id: clientId, response_type: 'code', redirect_uri: redirectUri, scope: REQUESTED_SCOPE, resource: RESOURCE, state, nonce, code_challenge_method: 'S256', code_challenge: challenge, ext_agent_host_id: stableHostId });
    if (!current) params.set('agent_name_hint', HOST_LABEL);
    else {
      if (current.id_token) params.set('id_token_hint', current.id_token);
      if (current.email) params.set('login_hint', current.email);
      if (!new Set(current.scopes || []).has(PLAN_SCOPE)) params.set('prompt', 'consent');
    }
    const authorizeUrl = `${AUTH_BASE}/api/accounts/authorize?${params.toString()}`;
    const authUrl = new URL(authorizeUrl);
    if (authUrl.origin !== AUTH_BASE) throw new Error('Địa chỉ đăng nhập OpenAI không hợp lệ.');
    timer = setTimeout(() => callbackResolve.reject(new Error('Đã quá 5 phút nhưng chưa hoàn tất đăng nhập ChatGPT.')), timeoutMs);
    timer.unref?.();
    await openExternal(authUrl.href);
    const callback = await callbackResult;
    const tokenClientId = callback.clientId;
    const form = new URLSearchParams({ grant_type: 'authorization_code', client_id: tokenClientId, code: callback.code, code_verifier: verifier, redirect_uri: redirectUri, resource: RESOURCE });
    const token = await httpRequest(`${AUTH_BASE}/api/accounts/oauth/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } }, form.toString(), 45000);
    if (!token.access_token || !token.id_token) throw new Error('Token endpoint không trả về access token và ID token cần thiết.');
    const identity = await verifyIdToken(token.id_token, { nonce, clientId: tokenClientId, expectedSubject: current?.subject || '' });
    // The token response is authoritative for granted permissions. Never infer plan-use permission from the authorization callback alone.
    const scopes = String(token.scope || '').split(/\s+/).filter(Boolean);
    const record = {
      client_id: tokenClientId, ext_agent_host_id: stableHostId, subject: identity.subject,
      email: identity.email || current?.email || '', name: identity.name || current?.name || '', picture: identity.picture || current?.picture || '',
      issuer: identity.issuer, id_token: token.id_token, access_token: token.access_token,
      refresh_token: token.refresh_token || current?.refresh_token || '', token_type: token.token_type || 'Bearer',
      expires_at: Date.now() + Math.max(60, Number(token.expires_in) || 3600) * 1000,
      earliest_refresh_at: token.earliest_refresh_at ?? current?.earliest_refresh_at ?? null,
      scopes, saved_at: new Date().toISOString()
    };
    await saveRecord(record, stableHostId);
    return { status: publicStatus(record), planScopeGranted: scopes.includes(PLAN_SCOPE), hostId: stableHostId };
  } finally {
    if (timer) clearTimeout(timer);
    try { server.close(); } catch {}
  }
}
function timestampMs(value) {
  if (value == null || value === '') return 0;
  if (typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(String(value))) {
    const n = Number(value); return n > 1e12 ? n : n * 1000;
  }
  const parsed = Date.parse(String(value)); return Number.isFinite(parsed) ? parsed : 0;
}
async function refreshRecordOnce(r, saveRecord) {
  const now = Date.now(), expiry = Number(r.expires_at || 0), earliest = timestampMs(r.earliest_refresh_at);
  if (expiry > now + 90_000) return r;
  if (earliest > now) {
    throw new Error(`Phiên ChatGPT chưa đến thời điểm được phép làm mới token (${new Date(earliest).toLocaleString('vi-VN')}). Hãy thử lại sau; phần mềm không gửi yêu cầu refresh sớm hơn giới hạn OpenAI.`);
  }
  if (!r.refresh_token) throw new Error('Phiên ChatGPT đã hết hạn và không có refresh token. Hãy bấm “Kết nối lại ChatGPT”.');
  const form = new URLSearchParams({ grant_type: 'refresh_token', client_id: r.client_id, refresh_token: r.refresh_token, resource: RESOURCE });
  let token;
  try {
    token = await httpRequest(`${AUTH_BASE}/api/accounts/oauth/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } }, form.toString(), 45000);
  } catch (error) {
    const message = String(error?.message || error);
    if (/invalid_grant|invalid_token|refresh token.*(invalid|revoked|expired)/i.test(message)) {
      throw new Error('Phiên đăng nhập ChatGPT đã bị thu hồi hoặc không còn hợp lệ. Hãy chọn “Tiếp tục với ChatGPT” để đăng nhập lại; phần mềm không tự chuyển sang tài khoản/API khác.');
    }
    throw error;
  }
  if (!token.access_token) throw new Error('OpenAI không cấp access token mới. Hãy kết nối lại tài khoản ChatGPT.');
  const next = {
    ...r,
    access_token: token.access_token,
    refresh_token: token.refresh_token || r.refresh_token,
    id_token: token.id_token || r.id_token,
    expires_at: Date.now() + Math.max(60, Number(token.expires_in) || 3600) * 1000,
    earliest_refresh_at: token.earliest_refresh_at ?? r.earliest_refresh_at ?? null,
    scopes: String(token.scope || (r.scopes || []).join(' ')).split(/\s+/).filter(Boolean),
    saved_at: new Date().toISOString()
  };
  if (token.id_token) {
    const identity = await verifyIdToken(token.id_token, { clientId: r.client_id, expectedSubject: r.subject });
    next.email = identity.email || r.email; next.name = identity.name || r.name; next.picture = identity.picture || r.picture;
  }
  await saveRecord(next, next.ext_agent_host_id);
  return next;
}
async function refreshRecord(record, saveRecord) {
  const r = safeRecord(record);
  if (!r) throw new Error('Chưa kết nối tài khoản ChatGPT.');
  const key = `${r.client_id || ''}|${r.subject || ''}`;
  if (refreshFlights.has(key)) return refreshFlights.get(key);
  const task = refreshRecordOnce(r, saveRecord).finally(() => refreshFlights.delete(key));
  refreshFlights.set(key, task);
  return task;
}
async function disconnect(record) {
  const r = safeRecord(record); if (!r) return { remoteRevoked: true };
  let remoteRevoked = false;
  try {
    const discovery = await getDiscovery();
    if (discovery.revocation_endpoint && r.refresh_token) {
      const form = new URLSearchParams({ token: r.refresh_token, token_type_hint: 'refresh_token', client_id: r.client_id });
      await httpRequest(discovery.revocation_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } }, form.toString(), 20000);
      remoteRevoked = true;
    }
  } catch { remoteRevoked = false; }
  return { remoteRevoked };
}
async function listModels(record, saveRecord = async () => {}) {
  const r = await refreshRecord(record, saveRecord);
  if (!(r.scopes || []).includes(PLAN_SCOPE)) throw new Error('Tài khoản đã đăng nhập nhưng chưa cấp quyền dùng gói ChatGPT cho ứng dụng. Hãy bấm Kết nối lại và chấp thuận quyền sử dụng ChatGPT plan.');
  const data = await httpRequest(`${RESOURCE}/models`, { method: 'GET', headers: { Authorization: `Bearer ${r.access_token}`, Accept: 'application/json' } }, null, 45000);
  const rows = Array.isArray(data.models) ? data.models : (Array.isArray(data.data) ? data.data : []);
  return rows.filter(x => x && x.slug && x.visibility === 'list').map(x => ({ id: String(x.slug), displayName: String(x.display_name || x.slug) })).filter(x => x.id);
}
function requestStreamingResponse(accessToken, body, timeoutMs = 180000) {
  return new Promise((resolve, reject) => {
    const url = new URL(`${RESOURCE}/responses`);
    const req = https.request(url, { method: 'POST', headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', Accept: 'text/event-stream' }, timeout: timeoutMs }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(Buffer.from(chunk)));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        if (res.statusCode < 200 || res.statusCode >= 300) {
          let detail = raw.slice(0, 1400); try { const d = JSON.parse(raw); detail = d.error?.message || d.message || detail; } catch {}
          const e = new Error(`ChatGPT plan trả HTTP ${res.statusCode}: ${detail}`); e.status = res.statusCode; reject(e); return;
        }
        const events = [];
        for (const block of raw.split(/\r?\n\r?\n/)) {
          const dataLine = block.split(/\r?\n/).find(line => line.startsWith('data:'));
          if (!dataLine) continue;
          const payload = dataLine.slice(5).trim(); if (!payload || payload === '[DONE]') continue;
          try { events.push({ event: block.split(/\r?\n/).find(line => line.startsWith('event:'))?.slice(6).trim() || '', data: JSON.parse(payload) }); } catch {}
        }
        resolve({ raw, events });
      });
    });
    req.on('timeout', () => { const e = new Error('Yêu cầu ChatGPT plan quá thời gian chờ.'); e.code = 'CHATGPT_TIMEOUT'; req.destroy(e); });
    req.on('error', reject); req.write(JSON.stringify(body)); req.end();
  });
}
async function generate({ record, saveRecord, model, system, prompt, webSearch = false, reasoningEffort = 'medium', timeoutMs = 180000, extractCitations, searchFallback, formatSearchContext }) {
  let r = await refreshRecord(record, saveRecord);
  if (!(r.scopes || []).includes(PLAN_SCOPE)) throw new Error('Đã đăng nhập ChatGPT nhưng chưa được cấp quyền sử dụng gói ChatGPT trong ứng dụng. Hãy mở Kết nối ChatGPT và chấp thuận quyền sử dụng gói; hoặc chuyển về chế độ OpenAI API key.');
  const instructions = String(system || 'Bạn là trợ lý giáo dục. Trả lời chính xác, trung thực và có căn cứ.');
  const originalPrompt = String(prompt || '');
  const chosenModel = model || 'gpt-6.2-sol';
  const effort = ['low', 'medium', 'high', 'xhigh', 'max'].includes(reasoningEffort) ? reasoningEffort : 'medium';
  const run = async (inputPrompt, enableProviderSearch) => {
    const body = { model: chosenModel, instructions, input: [{ role: 'user', content: inputPrompt }], store: false, stream: true };
    if (/^gpt-6(?:\.|-|$)/i.test(chosenModel)) body.reasoning = { effort };
    // `auto` permits the model to use web search when supported; requiring the tool
    // caused hard failures on connected plans/workspaces where that tool is unavailable.
    if (enableProviderSearch) { body.tools = [{ type: 'web_search', search_context_size: 'medium' }]; body.tool_choice = 'auto'; }
    const streamed = await requestStreamingResponse(r.access_token, body, timeoutMs);
    let textOut = '', finalResponse = null, incompleteResponse = null, failure = null;
    for (const item of streamed.events) {
      const data = item.data || {};
      const type = data.type || item.event;
      if (type === 'response.output_text.delta' && typeof data.delta === 'string') textOut += data.delta;
      if (type === 'response.completed') finalResponse = data.response || data;
      if (type === 'response.incomplete') incompleteResponse = data.response || data;
      if (type === 'response.failed' || type === 'error') failure = data.error?.message || data.message || data.response?.error?.message || 'ChatGPT plan không hoàn tất phản hồi.';
    }
    if (failure) throw new Error(failure);
    if (incompleteResponse) throw new Error(incompleteResponse.incomplete_details?.reason === 'max_output_tokens' ? 'ChatGPT đã dừng vì chạm giới hạn đầu ra; hãy giảm độ dài yêu cầu hoặc chia thành nhiều phần.' : 'Phản hồi ChatGPT chưa hoàn tất; phần mềm không sử dụng nội dung bị ngắt giữa chừng.');
    if (!finalResponse) throw new Error('Luồng ChatGPT kết thúc mà không có sự kiện response.completed; kết quả chưa được xác nhận hoàn tất.');
    const finalText = finalResponse.output_text || (finalResponse.output || []).flatMap(x => x.content || []).filter(x => x.type === 'output_text').map(x => x.text).join('\n');
    if (finalText) textOut = finalText;
    if (!textOut.trim()) throw new Error('ChatGPT plan không trả nội dung hoàn chỉnh. Hãy thử lại hoặc chọn mô hình khác.');
    const citationInfo = finalResponse && extractCitations ? extractCitations(finalResponse) : { searched: false, citations: [], queries: [] };
    return { text: textOut, finalResponse, citationInfo };
  };

  let first = null, firstError = null;
  try { first = await run(originalPrompt, webSearch); }
  catch (e) { firstError = e; }
  const isUnsupportedSearch = firstError && ( [400, 404, 405, 422, 501].includes(firstError.status) || /web[_ -]?search|tool.{0,20}(not|unsupported|available)|unknown tool/i.test(firstError.message || '') );
  if (!webSearch) {
    if (firstError) throw firstError;
    return { text: first.text, provider: 'openai', authMode: 'chatgpt-plan', model: first.finalResponse?.model || chosenModel, searched: false, citations: [], queries: [], endpoint: 'v1/responses (Sign in with ChatGPT)', usingChatGPTPlan: true };
  }
  if (first && first.citationInfo?.searched) {
    return { text: first.text, provider: 'openai', authMode: 'chatgpt-plan', model: first.finalResponse?.model || chosenModel, searched: true, searchProvider: 'ChatGPT web_search', citations: first.citationInfo.citations || [], queries: first.citationInfo.queries || [], endpoint: 'v1/responses (Sign in with ChatGPT)', usingChatGPTPlan: true };
  }
  // A missing search event is not treated as a completed web search.
  if (!first && firstError && !isUnsupportedSearch) throw firstError;
  if (typeof searchFallback !== 'function') {
    if (firstError) throw firstError;
    throw new Error('ChatGPT plan không xác nhận được web_search và chưa có công cụ tìm kiếm dự phòng.');
  }
  let search;
  try { search = await searchFallback(originalPrompt, { limit: 8, timeoutMs: Math.min(timeoutMs, 20000) }); }
  catch (e) { throw new Error(`ChatGPT plan chưa chạy được web_search; tìm kiếm dự phòng cũng thất bại: ${e.message}`); }
  if (!search?.results?.length) throw new Error('Công cụ tìm kiếm dự phòng không trả nguồn có thể kiểm tra.');
  const sourceText = typeof formatSearchContext === 'function' ? formatSearchContext(search.results) : search.results.map((x, i) => `${i + 1}. ${x.title}\n${x.url}\n${x.snippet || ''}`).join('\n\n');
  const groundedPrompt = `${originalPrompt}\n\nKẾT QUẢ TRA CỨU INTERNET (được thu thập độc lập bởi ${search.searchProvider || 'công cụ dự phòng'}):\n${sourceText}\n\nYêu cầu: tổng hợp dựa trên các nguồn được cung cấp; gắn URL vào luận điểm; phân biệt dữ liệu trong nguồn với suy luận; nêu rõ khi nguồn mâu thuẫn hoặc thiếu. Không nói rằng bạn đã tự chạy web_search. Không tạo thêm nguồn hoặc URL không có trong danh sách.`;
  const grounded = await run(groundedPrompt, false);
  return { text: grounded.text, provider: 'openai', authMode: 'chatgpt-plan', model: grounded.finalResponse?.model || chosenModel, searched: true, searchProvider: search.searchProvider || 'Internet fallback', citations: search.citations || [], queries: search.queries || [originalPrompt], endpoint: 'v1/responses (ChatGPT plan + independent web search)', usingChatGPTPlan: true, searchFallback: true };
}

module.exports = { signIn, publicStatus, refreshRecord, disconnect, listModels, generate, PLAN_SCOPE, HOST_LABEL };
