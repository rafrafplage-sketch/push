// rafraf-chat — خدمات الدردشة متاع عقارات رفراف (Cloudflare Worker)
//   POST /up        رفع تصويرة ولا فيديو (يلزم الدخول) → يتخزّن في KV و يرجع رابط
//   GET  /m/{id}    يعرض التصويرة / الفيديو (يدعم Range باش الفيديو يخدم في الآيفون)
//   POST /notify    بعد كل رسالة: إشعار push + إيميل للطرف الآخر
//   POST /claim     مولى الإعلان يثبت المفتاح (من رابط الإيميل) → يولّي يشوف الرسائل
// Bindings:  KV  → MEDIA
// Secrets:   FIREBASE_SA (نفس JSON متاع rafraf-matches) ، MAIL_SECRET (نفس الكلمة اللي في Apps Script)
// اختياري للمكالمات: METERED_APP + METERED_KEY (metered.ca، ببلاش بلاش كارت) ولا TURN_KEY_ID + TURN_KEY_TOKEN (Cloudflare)

const API_KEY = 'AIzaSyCA0cr8o_nQi6wkZMayR-u7NgWmelwMTYQ';
const PROJECT = 'rafrafplage-push';
const PAGE = 'https://www.rafrafplage.tn/p/immo.html';
const ADMIN = 'bajioussema@gmail.com';
const ICON = 'https://www.rafrafplage.tn/favicon.ico';
const ORIGINS = ['https://www.rafrafplage.tn', 'https://rafrafplage.tn', 'https://push.rafrafplage.tn'];
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/`;
const MAX_IMG = 3 * 1024 * 1024, MAX_VID = 24 * 1024 * 1024, PART = 20 * 1024 * 1024, MAX_PARTS = 5, PER_DAY = 80, TTL = 60 * 60 * 24 * 120;

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), origin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': ORIGINS.includes(origin) ? origin : ORIGINS[0], 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    try {
      const m = /^\/m\/([A-Za-z0-9]{16,40})$/.exec(url.pathname);
      if (m && req.method === 'GET') return media(env, m[1], req);
      if (req.method !== 'POST') return new Response('rafraf-chat ok', { headers: cors });
      if (url.pathname === '/up') return json(await upload(env, req, url), cors);
      const b = await req.json().catch(() => ({}));
      if (url.pathname === '/notify') return json(await notify(env, b, ctx), cors);
      if (url.pathname === '/claim') return json(await claim(env, b), cors);
      if (url.pathname === '/ownermail') return json(await ownerMail(env, b), cors);
      if (url.pathname === '/ice') return json(await ice(env, b), cors);
      if (url.pathname === '/callpush') return json(await callpush(env, b, ctx), cors);
      if (url.pathname === '/pushtest') return json(await pushtest(env, b, ctx), cors);
      if (url.pathname === '/mailtest') return json(await mailtest(env, b), cors);
      if (url.pathname === '/maillog') { const u = await who(b.idToken); if (u.email !== ADMIN) return json({ ok: false, error: 'admin' }, cors); return json({ ok: true, log: JSON.parse((await env.MEDIA.get('mlog')) || '[]') }, cors); }
      return json({ ok: false, error: 'path' }, cors, 404);
    } catch (e) {
      return json({ ok: false, error: String(e.message || e).slice(0, 200) }, cors, 500);
    }
  }
};
const SENT = new Set();   // نفس السيرفر: ما نعاودوش الإيميل حتى قبل ما KV يتحدّث
const json = (o, h, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { ...h, 'Content-Type': 'application/json' } });
const rid = (n) => { const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', a = crypto.getRandomValues(new Uint8Array(n)); return Array.from(a, (x) => c[x % 62]).join(''); };

/* ---------- الدخول: نثبتو الـ ID token متاع Firebase ---------- */
async function who(tok) {
  if (!tok) throw new Error('login');
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: tok }) });
  const u = r.ok && ((await r.json()).users || [])[0];
  if (!u) throw new Error('login');
  return { uid: u.localId, email: u.email || '', name: u.displayName || '' };
}
const bearer = (req) => (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');

/* ---------- التصاور و الفيديوهات (KV) ---------- */
async function upload(env, req, url) {
  const u = await who(bearer(req));
  const type = req.headers.get('Content-Type') || '';
  const isVid = /^video\//.test(type), isImg = /^image\/(jpeg|png|webp|gif)$/.test(type), isAud = /^audio\/(webm|ogg|mp4|mpeg|aac|x-m4a)$/.test(type);
  if (!isVid && !isImg && !isAud) return { ok: false, error: 'type' };
  // فيديو كبير يجي أجزاء: ?of=N&part=n&id=… (كل جزء ≤ 20MB، حتى 100MB)
  const of = +url.searchParams.get('of') || 1, part = +url.searchParams.get('part') || 0;
  if (of > 1 && (!isVid || of > MAX_PARTS || part < 0 || part >= of)) return { ok: false, error: 'size' };
  let id = url.searchParams.get('id') || '';
  if (part === 0) {
    const day = new Date().toISOString().slice(0, 10), ck = 'n:' + u.uid + ':' + day;
    const n = +(await env.MEDIA.get(ck) || 0);
    if (n >= PER_DAY) return { ok: false, error: 'limit' };
    await env.MEDIA.put(ck, String(n + 1), { expirationTtl: 60 * 60 * 30 });
    id = rid(24);
    if (of > 1) await env.MEDIA.put('up:' + id, u.uid, { expirationTtl: 3600 });
  } else {
    if (!/^[A-Za-z0-9]{24}$/.test(id) || (await env.MEDIA.get('up:' + id)) !== u.uid) return { ok: false, error: 'part' };
  }
  const buf = await req.arrayBuffer();
  if (!buf.byteLength || buf.byteLength > (of > 1 ? PART : isVid ? MAX_VID : isAud ? 10 * 1024 * 1024 : MAX_IMG)) return { ok: false, error: 'size' };
  if (of === 1) {
    await env.MEDIA.put('m:' + id, buf, { expirationTtl: TTL, metadata: { t: type, u: u.uid } });
    return { ok: true, url: url.origin + '/m/' + id, type: isVid ? 'video' : isAud ? 'audio' : 'image' };
  }
  await env.MEDIA.put('p:' + id + ':' + part, buf, { expirationTtl: TTL });
  await env.MEDIA.put('s:' + id + ':' + part, String(buf.byteLength), { expirationTtl: TTL });
  if (part < of - 1) return { ok: true, id, part };
  // آخر جزء: نكتبو الوصف (أحجام الأجزاء الكل)
  const sizes = [];
  for (let k = 0; k < of; k++) { const z = +(await env.MEDIA.get('s:' + id + ':' + k) || 0); if (!z) return { ok: false, error: 'part' }; sizes.push(z); }
  await env.MEDIA.put('m:' + id, '', { expirationTtl: TTL, metadata: { t: type, u: u.uid, parts: sizes } });
  return { ok: true, url: url.origin + '/m/' + id, type: 'video' };
}
async function media(env, id, req) {
  const o = await env.MEDIA.getWithMetadata('m:' + id, 'arrayBuffer');
  if (o.value === null) return new Response('not found', { status: 404 });
  const md = o.metadata || {}, type = md.t || 'application/octet-stream';
  const h = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*' };
  const parts = Array.isArray(md.parts) ? md.parts : null;
  const len = parts ? parts.reduce((a, b) => a + b, 0) : o.value.byteLength;
  const r = /bytes=(\d*)-(\d*)/.exec(req.headers.get('Range') || '');
  let s = 0, e = len - 1;
  if (r) { s = r[1] === '' ? len - +r[2] : +r[1]; e = r[1] !== '' && r[2] !== '' ? +r[2] : len - 1; s = Math.max(0, s); e = Math.min(len - 1, e); }
  if (r && parts && e - s + 1 > 4 * 1024 * 1024) e = s + 4 * 1024 * 1024 - 1;   // قطعة 4MB في المرة (الآيفون يطلب الباقي وحدو)
  const head = r ? { ...h, 'Content-Range': `bytes ${s}-${e}/${len}`, 'Content-Length': String(e - s + 1) } : { ...h, 'Content-Length': String(len) };
  if (!parts) return new Response(r ? o.value.slice(s, e + 1) : o.value, { status: r ? 206 : 200, headers: head });
  // أجزاء: نبعثو كان اللي يلزم
  const { readable, writable } = new TransformStream();
  (async () => {
    const w = writable.getWriter();
    try {
      let off = 0;
      for (let k = 0; k < parts.length; k++) {
        const a = off, b = off + parts[k] - 1; off += parts[k];
        if (b < s || a > e) continue;
        const buf = await env.MEDIA.get('p:' + id + ':' + k, 'arrayBuffer');
        if (!buf) break;
        await w.write(new Uint8Array(buf.slice(Math.max(s, a) - a, Math.min(e, b) - a + 1)));
      }
    } catch (x) {}
    await w.close().catch(() => {});
  })();
  return new Response(readable, { status: r ? 206 : 200, headers: head });
}

/* ---------- Firestore بحساب الخدمة ---------- */
function b64url(buf) {
  const s = typeof buf === 'string' ? btoa(unescape(encodeURIComponent(buf))) : btoa(String.fromCharCode(...new Uint8Array(buf)));
  return s.replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}
async function saTok(env) {
  const c = await env.MEDIA.get('oauth', 'json');
  if (c && c.exp > Date.now() + 120e3) return c.tok;
  const sa = JSON.parse(env.FIREBASE_SA), now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600, scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/datastore' }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), (ch) => ch.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head + '.' + body));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + body + '.' + b64url(sig) });
  const j = await r.json();
  if (!j.access_token) throw new Error('oauth');
  await env.MEDIA.put('oauth', JSON.stringify({ tok: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 }));
  return j.access_token;
}
function val(v) {
  if (!v) return undefined;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return +v.integerValue;
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return Date.parse(v.timestampValue);
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = val(x); return o; }
  return undefined;
}
async function get(tok, path) {
  const r = await fetch(FS + path, { headers: { Authorization: 'Bearer ' + tok } });
  if (!r.ok) return null;
  const j = await r.json(), o = {};
  for (const [k, v] of Object.entries(j.fields || {})) o[k] = val(v);
  return o;
}
const sv = (s) => ({ stringValue: String(s) });
async function patch(tok, path, fields) {
  const mask = Object.keys(fields).map((k) => 'updateMask.fieldPaths=' + k).join('&');
  const r = await fetch(FS + path + '?' + mask, { method: 'PATCH', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
  return r.ok;
}

/* ---------- push لكل أجهزة الشخص (و نفسّخو التوكنات الميتة) ---------- */
async function pushTo(tok, uid, all, m, ctx) {
  const toks = all.slice(-5), dead = [];
  const res = await Promise.all(toks.map((t) => fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
    method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: { token: t, notification: { title: m.title, body: m.body }, data: { url: m.link, kind: 'chat', title: m.title, body: m.body, tag: m.tag, icon: ICON },
      webpush: { headers: { Urgency: 'high', TTL: '86400' }, notification: { icon: ICON, badge: ICON, dir: 'rtl', lang: 'ar', tag: m.tag, renotify: true, vibrate: [120, 60, 120] }, fcm_options: { link: m.link } } } })
  }).then(async (r) => { if (r.status === 404 || r.status === 400) { const e = await r.text(); if (/UNREGISTERED|INVALID_ARGUMENT|not a valid FCM/.test(e)) dead.push(t); } return r.ok; }).catch(() => false)));
  if (dead.length && uid) {
    const keep = all.filter((t) => !dead.includes(t));
    const p = patch(tok, 'pushTokens/' + uid, { t: { arrayValue: { values: keep.map(sv) } } });
    if (ctx && ctx.waitUntil) ctx.waitUntil(p); else await p;
  }
  return res.filter(Boolean).length;
}
// مكالمات: سيرفرات ICE (Cloudflare TURN ببلاش كان TURN_KEY_ID + TURN_KEY_TOKEN موجودين، وإلا STUN برك)
async function ice(env, b) {
  await who(b.idToken);
  const stun = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  const c = await env.MEDIA.get('ice', 'json');
  if (c && c.exp > Date.now()) return { ok: true, iceServers: c.s, turn: true };
  // Metered.ca (ببلاش، بلاش كارت): METERED_APP = اسم التطبيق (xxx.metered.live) + METERED_KEY
  if (env.METERED_APP && env.METERED_KEY) {
    try {
      const host = String(env.METERED_APP).replace(/^https?:\/\//, '').replace(/\.metered\.live.*$/, '');
      const r = await fetch(`https://${host}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(env.METERED_KEY)}`);
      const list = r.ok ? await r.json() : null;
      if (Array.isArray(list) && list.length) {
        const all = stun.concat(list.filter((x) => /^turns?:/.test([].concat(x.urls)[0] || '')));
        await env.MEDIA.put('ice', JSON.stringify({ s: all, exp: Date.now() + 6 * 3600e3 }), { expirationTtl: 7 * 3600 });
        return { ok: true, iceServers: all, turn: true };
      }
    } catch (e) {}
    if (!env.TURN_KEY_ID) return { ok: true, iceServers: stun, turn: false, error: 'metered' };
  }
  if (!env.TURN_KEY_ID || !env.TURN_KEY_TOKEN) return { ok: true, iceServers: stun, turn: false };
  const base = `https://rtc.live.cloudflare.com/v1/turn/keys/${env.TURN_KEY_ID}/credentials/`;
  const h = { Authorization: 'Bearer ' + env.TURN_KEY_TOKEN, 'Content-Type': 'application/json' };
  let list = null;
  try {
    let r = await fetch(base + 'generate-ice-servers', { method: 'POST', headers: h, body: JSON.stringify({ ttl: 86400 }) });
    if (r.ok) list = (await r.json()).iceServers;
    else { r = await fetch(base + 'generate', { method: 'POST', headers: h, body: JSON.stringify({ ttl: 86400 }) }); if (r.ok) { const j = await r.json(); list = j.iceServers ? [].concat(j.iceServers) : null; } }
  } catch (e) {}
  if (!list || !list.length) return { ok: true, iceServers: stun, turn: false, error: 'turn' };
  // نحيو بورت 53 (برشا متصفحات تحبسو)
  list = list.map((x) => ({ ...x, urls: [].concat(x.urls).filter((u) => !/:53(\?|$)/.test(u)) })).filter((x) => x.urls.length);
  await env.MEDIA.put('ice', JSON.stringify({ s: list, exp: Date.now() + 12 * 3600e3 }), { expirationTtl: 13 * 3600 });
  return { ok: true, iceServers: list, turn: true };
}
// إشعار «📞 يعيّط عليك» للطرف الآخر
async function callpush(env, b, ctx) {
  if (!/^[A-Za-z0-9]{20}_[A-Za-z0-9]{10,40}$/.test(b.chat || '')) return { ok: false, error: 'bad' };
  const [u, tok] = await Promise.all([who(b.idToken), saTok(env)]);
  const [c, call] = await Promise.all([get(tok, 'chats/' + b.chat), get(tok, 'calls/' + b.chat)]);
  if (!c || !call || call.from !== u.uid || call.st !== 'ring') return { ok: false, error: 'stale' };
  const toUid = call.to;
  if (toUid !== c.vuid && toUid !== c.ouid) return { ok: false, error: 'who' };
  let link = PAGE + '#inbox';
  if (toUid === c.ouid) { const k = await get(tok, 'adKeys/' + c.ad); if (k && k.key) link = PAGE + '#chat-' + c.ad + '-' + k.key; }
  const pt = await get(tok, 'pushTokens/' + toUid);
  const n = await pushTo(tok, toUid, (pt && pt.t) || [], { title: '📞 ' + (call.name || 'حد') + ' يعيّط عليك', body: (c.title || 'عقارات رفراف') + ' — حلّ الموقع باش تجاوب', tag: 'call-' + b.chat, link }, ctx);
  return { ok: true, push: n };
}
// تجربة: الشخص يسكّر الموقع، و بعد 20 ثانية يجيه إشعار
async function pushtest(env, b, ctx) {
  const [u, tok] = await Promise.all([who(b.idToken), saTok(env)]);
  const rk = 'pt:' + u.uid;
  if (await env.MEDIA.get(rk)) return { ok: false, error: 'wait' };
  await env.MEDIA.put(rk, '1', { expirationTtl: 60 });
  const pt = await get(tok, 'pushTokens/' + u.uid), all = (pt && pt.t) || [];
  if (!all.length) return { ok: false, error: 'no-token' };
  const run = new Promise((r) => setTimeout(r, 20000)).then(() => pushTo(tok, u.uid, all, { title: '✅ الإشعارات تخدم', body: 'هذا إشعار تجربة من عقارات رفراف', tag: 'pushtest', link: PAGE + '#inbox' }, null));
  ctx.waitUntil(run);
  return { ok: true, tokens: Math.min(all.length, 5) };
}

/* ---------- مولى الإعلان يثبت روحو ---------- */
async function claim(env, b) {
  const u = await who(b.idToken);
  if (!/^[A-Za-z0-9]{20}$/.test(b.ad || '') || !/^[A-Za-z0-9]{24}$/.test(b.key || '')) return { ok: false, error: 'bad' };
  const tok = await saTok(env);
  const k = await get(tok, 'adKeys/' + b.ad);
  if (!k || k.key !== b.key) return { ok: false, error: 'key' };
  await patch(tok, 'owners/' + b.ad, { uid: sv(u.uid), email: sv(u.email), at: { timestampValue: new Date().toISOString() } });
  await patch(tok, 'ads/' + b.ad, { ouid: sv(u.uid) }); // الدردشة تبان كان للإعلانات اللي فيها إيميل (chat يحطو الأدمن كي يقبل)
  // المحادثات اللي بدات قبل ما يتسجّل
  const q = { structuredQuery: { from: [{ collectionId: 'chats' }], where: { fieldFilter: { field: { fieldPath: 'ad' }, op: 'EQUAL', value: sv(b.ad) } }, limit: 200 } };
  const r = await fetch(FS.replace(/documents\/$/, 'documents:runQuery'), { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(q) });
  const rows = r.ok ? (await r.json()).filter((x) => x.document) : [];
  for (const x of rows) await patch(tok, 'chats/' + x.document.name.split('/').pop(), { ouid: sv(u.uid) });
  return { ok: true, chats: rows.length };
}

/* ---------- إيميل عن طريق Apps Script (op: chat) ---------- */
async function sendMail(env, tok, m) {
  const cfg = await get(tok, 'config/mail');
  if (!cfg || !/^https:\/\/script\.google\.com\//.test(cfg.url || '')) return { ok: false, error: 'no-script-url' };
  if (!env.MAIL_SECRET) return { ok: false, error: 'no-MAIL_SECRET' };
  try {
    const r = await fetch(cfg.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ op: 'chat', secret: env.MAIL_SECRET, ...m }), redirect: 'follow' });
    const t = await r.text();
    try { return JSON.parse(t); } catch (e) { return { ok: false, error: 'script-' + r.status + (/<html/i.test(t) ? '-html' : '') }; }
  } catch (e) { return { ok: false, error: 'script-net' }; }
}
// مولى الإعلان حط نفس الإيميل متاع الإعلان: نبعثولو رابط سرّي (بالمفتاح) على الإيميل هذاكا، ما نحلّولوش الرسائل طول
async function ownerMail(env, b) {
  await who(b.idToken);
  if (!/^[A-Za-z0-9]{20}$/.test(b.ad || '')) return { ok: false, error: 'bad' };
  const tok = await saTok(env);
  const k = await get(tok, 'adKeys/' + b.ad), em = String(b.email || '').trim().toLowerCase();
  if (!k || !k.email || !k.key || String(k.email).trim().toLowerCase() !== em) return { ok: true, owner: false };
  const rk = 'own:' + b.ad;
  if (await env.MEDIA.get(rk)) return { ok: true, owner: true, sent: false };
  const a = await get(tok, 'ads/' + b.ad);
  const j = await sendMail(env, tok, { kind: 'access', to: k.email, from: 'عقارات رفراف', title: (a && a.title) || '', text: '🔑 هذا رابط رسائل إعلانك. اضغط على الزر باش تدخل لرسائلك و تجاوب. الرابط خاص بيك، ما تعطيهش لحد.', link: PAGE + '#chat-' + b.ad + '-' + k.key, owner: true });
  if (j.ok) await env.MEDIA.put(rk, '1', { expirationTtl: 600 });
  return { ok: true, owner: true, sent: !!j.ok };
}
// تجربة من اللوحة: الأدمن برك
async function mailtest(env, b) {
  const u = await who(b.idToken);
  if (u.email !== ADMIN) return { ok: false, error: 'admin' };
  const tok = await saTok(env);
  return sendMail(env, tok, { to: ADMIN, from: 'تجربة', title: 'تجربة إيميل الدردشة', text: 'كان وصلك الإيميل هذا، إيميلات الدردشة تخدم ✅', link: PAGE + '#inbox', owner: true });
}

/* ---------- إشعار بعد كل رسالة (push طول، الإيميل في الخلفية) ---------- */
async function notify(env, b, ctx) {
  if (!/^[A-Za-z0-9]{20}_[A-Za-z0-9]{10,40}$/.test(b.chat || '')) return { ok: false, error: 'bad' };
  const [u, tok] = await Promise.all([who(b.idToken), saTok(env)]);
  const c = await get(tok, 'chats/' + b.chat);
  if (!c || c.lastFrom !== u.uid || Date.now() - c.lastAt > 120e3) return { ok: false, error: 'stale' };
  const fromVisitor = u.uid === c.vuid;
  if (!fromVisitor && u.uid !== c.ouid) return { ok: false, error: 'who' };
  const toUid = fromVisitor ? c.ouid : c.vuid;
  const sender = fromVisitor ? (c.vname || 'زائر') : 'مولى الإعلان';
  const text = (c.lastText || '📷').slice(0, 120);
  const [k, pt] = await Promise.all([fromVisitor ? get(tok, 'adKeys/' + c.ad) : null, toUid ? get(tok, 'pushTokens/' + toUid) : null]);
  let email, link;
  if (fromVisitor) {
    email = (k && k.email) || '';
    link = k && k.key ? PAGE + '#chat-' + c.ad + '-' + k.key : PAGE + '#inbox';   // بالمفتاح: يخدم من أي تليفون بلاش إسم و إيميل
  } else { email = c.vemail || ''; link = PAGE + '#inbox'; }
  const out = { push: 0, mail: false };
  // push: كل رسالة، لكل أجهزتو في نفس الوقت (tag واحد للمحادثة: الإشعار الجديد يعوّض القديم و يرن)
  const toks = ((pt && pt.t) || []).slice(-5);
  const title = '💬 ' + sender + ' — ' + (c.title || 'عقارات رفراف');
  out.push = await pushTo(tok, toUid, (pt && pt.t) || [], { title, body: text, tag: 'chat-' + b.chat, link }, ctx);
  // الإيميل و السجل في الخلفية: ما نستناوهمش
  const later = (async () => {
    // إيميل في أول رسالة برك (لكل طرف في المحادثة)، البقية push
    const ek = 'e1:' + b.chat + ':' + (fromVisitor ? 'o' : 'v');
    if (!email) out.mailErr = 'no-email';
    else if (SENT.has(ek) || await env.MEDIA.get(ek)) out.mailErr = 'first-only';
    else {
      // نحجزو قبل ما نبعثو: الرسائل اللي تجي ورا بعضها ما يبعثوش إيميل ثاني
      SENT.add(ek); await env.MEDIA.put(ek, '1', { expirationTtl: TTL });
      const j = await sendMail(env, tok, { to: email, from: sender, title: c.title || '', text: 'جاتك رسالة جديدة 💬 حلّ الموقع باش تقراها و تجاوب.', link, owner: fromVisitor });
      out.mail = j.ok === true; if (!out.mail) { out.mailErr = j.error || 'fail'; SENT.delete(ek); await env.MEDIA.delete(ek).catch(() => {}); }
    }
    try {
      const mask = (e) => e ? e.replace(/^(.).*?(.)?@/, (m, a, b) => a + '***' + (b || '') + '@') : '';
      const log = JSON.parse((await env.MEDIA.get('mlog')) || '[]');
      log.unshift({ at: Date.now(), title: (c.title || '').slice(0, 40), dir: fromVisitor ? 'زائر ← مولى الإعلان' : 'مولى الإعلان ← زائر', to: mask(email), push: out.push + '/' + toks.length, mail: out.mail, err: out.mailErr || '' });
      await env.MEDIA.put('mlog', JSON.stringify(log.slice(0, 25)), { expirationTtl: 60 * 60 * 24 * 14 });
    } catch (e) {}
  })();
  if (ctx && ctx.waitUntil) ctx.waitUntil(later); else await later;
  return { ok: true, push: out.push, of: toks.length };
}
