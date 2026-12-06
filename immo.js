/* ============================================================
   عقارات رفراف — صفحة كراء و بيع (الزوار ينشرو، الأدمن يقبل)
   يتحط في صفحة Blogger:
   <div id="rf-immo"></div><script src="https://push.rafrafplage.tn/immo.js"></script>
   ============================================================ */
(function () {
  'use strict';
  if (window.__rfImmo) return; window.__rfImmo = 1;

  var FIREBASE = {
    apiKey: "AIzaSyCA0cr8o_nQi6wkZMayR-u7NgWmelwMTYQ",
    authDomain: "rafrafplage-push.firebaseapp.com",
    projectId: "rafrafplage-push",
    storageBucket: "rafrafplage-push.firebasestorage.app",
    messagingSenderId: "703324782475",
    appId: "1:703324782475:web:4480477b7fe3aec23c798e"
  };
  var FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var PAGE = 12;            // عدد الإعلانات في كل تحميل
  var MAX_PHOTOS = 8;
  var DAILY_LIMIT = 3;      // أقصى عدد إعلانات من نفس الجهاز في النهار

  /* ---------------- بيانات ثابتة ---------------- */
  var TYPES = {
    summer: { l: 'كراء صيفي', c: '#0096c7', ic: 'sun', units: ['night', 'week', 'month'] },
    yearly: { l: 'كراء بالشهر', c: '#6d5dfc', ic: 'key', units: ['month'] },
    house:  { l: 'بيع دار / شقة', c: '#0077b6', ic: 'home', units: ['total'] },
    land:   { l: 'بيع أرض', c: '#2a9d8f', ic: 'land', units: ['total', 'm2'] }
  };
  var UNITS = { night: 'لليلة', week: 'للأسبوع', month: 'للشهر', total: '', m2: 'للمتر²' };
  var SEA = { front: 'على البحر', near: 'قريب من البحر', far: 'بعيد على البحر' };
  var FEATS_HOUSE = ['مكيّف', 'واي فاي', 'مفروش', 'باركينغ', 'جنينة', 'ماء سخون', 'قريبة للحوانت', 'قريبة للجامع'];
  var FEATS_LAND = ['شهادة ملكية', 'رسم عقاري', 'فيها ضو و ماء', 'صالحة للبناء', 'على الطريق', 'فيها شجر'];

  /* ---------------- أيقونات ---------------- */
  var P = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 21 2M16 7l3 3M19 4l2 2"/>',
    home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    land: '<path d="M2 20h20M5 20l4-9 4 5 3-4 3 8"/><circle cx="17" cy="5" r="2"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    bed: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="2"/>',
    area: '<path d="M4 4h16v16H4z"/><path d="M4 9h3M4 14h3M9 4v3M14 4v3"/>',
    wave: '<path d="M2 12c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 7c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
    phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    camera: '<path d="M14.5 4h-5L7.5 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3.5z"/><circle cx="12" cy="13" r="3.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    sort: '<path d="M3 6h18M6 12h12M10 18h4"/>',
    bath: '<path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M6 12V5a2 2 0 0 1 3.5-1.3M7 20l-1 2M17 20l1 2"/>',
    kitchen: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M8 6h.01M12 6h.01M9 13v4"/>',
    tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'
  };
  function ic(n, s) { return '<svg class="rfi-ic" width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (P[n] || '') + '</svg>'; }
  var WA = '<svg class="rfi-ic" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zM20.5 3.5A11.8 11.8 0 0 0 1.9 17.7L.2 24l6.4-1.7A11.8 11.8 0 0 0 24 12c0-3.2-1.2-6.1-3.5-8.5z"/></svg>';

  /* ---------------- أدوات ---------------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function h(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }
  function num(n, plain) { var s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); return plain ? s.replace(/\u00a0/g, ' ') : '\u2066' + s + '\u2069'; }
  function priceTxt(a, short) {
    if (a.price == null || a.price === '') return 'السوم للنقاش';
    var u = UNITS[a.unit] || '';
    return num(a.price) + ' د.ت' + (u ? (short ? ' <small>' + u + '</small>' : ' ' + u) : '');
  }
  function ago(t) {
    if (!t) return '';
    var ms = t.toMillis ? t.toMillis() : (t.seconds ? t.seconds * 1000 : +t);
    var d = Math.floor((Date.now() - ms) / 86400000);
    if (d <= 0) return 'اليوم'; if (d === 1) return 'البارح'; if (d === 2) return 'قبل يومين';
    if (d < 11) return 'قبل ' + d + ' أيام'; if (d < 30) return 'قبل ' + d + ' يوم';
    var m = Math.floor(d / 30); return m <= 1 ? 'قبل شهر' : (m === 2 ? 'قبل شهرين' : 'قبل ' + m + ' أشهر');
  }
  function waNum(p) { var d = String(p || '').replace(/\D/g, '').replace(/^00/, ''); if (d.length === 8) d = '216' + d; return d; }
  function telNum(p) { var d = String(p || '').replace(/[^\d+]/g, ''); return d; }
  function toast(msg, ok) {
    var t = h('<div class="rfi-toast' + (ok === false ? ' bad' : '') + '">' + esc(msg) + '</div>');
    layer().appendChild(t); requestAnimationFrame(function () { t.classList.add('on'); });
    setTimeout(function () { t.classList.remove('on'); setTimeout(function () { t.remove(); }, 400); }, 2800);
  }
  var _layer;
  function layer() { if (!_layer) { _layer = h('<div class="rfi-layer" dir="rtl"></div>'); document.body.appendChild(_layer); } return _layer; }
  function rid(n) { var c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', a = new Uint8Array(n), o = ''; crypto.getRandomValues(a); for (var i = 0; i < n; i++) o += c[a[i] % 62]; return o; }
  // رابط سكريبت الإيميلات يتحط من اللوحة (⚙️) و يتسجّل في Firestore: config/mail
  function notify(kind, id) {
    if (!api.mailUrl) return;
    api.mailUrl().then(function (u) {
      if (u) fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ op: 'notify', kind: kind, id: id }), keepalive: true }).catch(function () {});
    }).catch(function () {});
  }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------------- طبقة البيانات ---------------- */
  var api = window.RFIMMO_MOCK || (function () {
    var F, db;
    function ready() {
      if (db) return Promise.resolve();
      return Promise.all([import(FB + 'firebase-app.js'), import(FB + 'firebase-firestore.js')]).then(function (m) {
        var A = m[0]; F = m[1];
        var app = A.getApps().filter(function (a) { return a.name === 'rfimmo'; })[0] || A.initializeApp(FIREBASE, 'rfimmo');
        db = F.getFirestore(app);
      });
    }
    function row(s) { var d = s.data(); d.id = s.id; return d; }
    return {
      list: function (after) {
        return ready().then(function () {
          var q = [F.collection(db, 'ads'), F.orderBy('approvedAt', 'desc')];
          if (after) q.push(F.startAfter(after));
          q.push(F.limit(PAGE));
          return F.getDocs(F.query.apply(null, q));
        }).then(function (r) { return { items: r.docs.map(row), next: r.docs.length === PAGE ? r.docs[r.docs.length - 1] : null }; });
      },
      get: function (id) { return ready().then(function () { return F.getDoc(F.doc(db, 'ads', id)); }).then(function (s) { return s.exists() ? row(s) : null; }); },
      photos: function (id) {
        return ready().then(function () { return F.getDocs(F.collection(db, 'ads', id, 'photos')); })
          .then(function (r) { return r.docs.sort(function (a, b) { return +a.id - +b.id; }).map(function (s) { return s.data().d; }); });
      },
      submit: function (data, photos, prog) {
        var ref;
        return ready().then(function () {
          ref = F.doc(F.collection(db, 'submissions'));
          data.created = F.serverTimestamp();
          return F.setDoc(ref, data);
        }).then(function () {
          var i = 0;
          function next() {
            if (i >= photos.length) return ref.id;
            prog((i + 1) / (photos.length + 1));
            return F.setDoc(F.doc(db, 'submissions', ref.id, 'photos', String(i)), { d: photos[i++] }).then(next);
          }
          prog(1 / (photos.length + 1));
          return next();
        });
      },
      mailUrl: function () {
        return ready().then(function () { return F.getDoc(F.doc(db, 'config', 'mail')); }).then(function (s) { var u = s.exists() ? s.data().url : ''; return /^https:\/\/script\.google\.com\//.test(u || '') ? u : ''; });
      },
      ad: function () {
        return ready().then(function () { return F.getDoc(F.doc(db, 'config', 'ad')); }).then(function (s) { return s.exists() ? s.data() : null; });
      },
      fix: function (id, key, data, photos, oldN) {
        return ready().then(function () {
          var b = F.writeBatch(db), upd = { hidden: false, fix: false, fixWhy: F.deleteField(), fixedAt: F.serverTimestamp() };
          ['price', 'unit', 'rooms', 'area', 'sea', 'feats', 'desc', 'name', 'deal', 'baths', 'kitchens', 'lat', 'lng', 'wa'].forEach(function (k) { upd[k] = F.deleteField(); });
          Object.keys(data).forEach(function (k) { upd[k] = data[k]; });
          b.set(F.doc(db, 'fixes', id), { key: key, at: F.serverTimestamp() });
          b.update(F.doc(db, 'ads', id), upd);
          (photos || []).forEach(function (d, i) { b.set(F.doc(db, 'ads', id, 'photos', String(i)), { d: d }); });
          for (var i = (photos || []).length; photos && photos.length && i < Math.min(oldN || 0, 8); i++) b.delete(F.doc(db, 'ads', id, 'photos', String(i)));
          return b.commit().then(function () { return id; });
        });
      },
      edit: function (data) {
        return ready().then(function () {
          var ref = F.doc(F.collection(db, 'edits'));
          data.created = F.serverTimestamp();
          return F.setDoc(ref, data).then(function () { return ref.id; });
        });
      },
      status: function (id) {
        return ready().then(function () { return F.getDoc(F.doc(db, 'ads', id)); }).then(function (s) {
          if (s.exists()) { var x = s.data(); return x.fix ? 'fix' : x.hidden ? 'hidden' : x.sold ? 'sold' : 'live'; }
          return F.getDoc(F.doc(db, 'submissions', id)).then(function (p) { return p.exists() ? 'pending' : 'gone'; });
        });
      }
    };
  })();

  /* ---------------- الصور: ضغط في الجهاز ---------------- */
  function loadImg(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { ok(im); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); };
      im.onerror = function () { no(new Error('img')); }; im.src = u;
    });
  }
  function loadAny(file) {
    var heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name || '');
    function bmp(f) { return window.createImageBitmap ? createImageBitmap(f, { resizeWidth: 1600, resizeQuality: 'high' }).catch(function () { return createImageBitmap(f); }) : Promise.reject(new Error('nobmp')); }
    function conv() {
      return heicLib().then(function (h2a) { return h2a({ blob: file, toType: 'image/jpeg', quality: 0.85 }); })
        .then(function (b) { b = Array.isArray(b) ? b[0] : b; return loadImg(b); });
    }
    return (heic ? conv().catch(function () { return loadImg(file); }) : loadImg(file))
      .catch(function () { return bmp(file); })
      .catch(function () { return heic ? Promise.reject(new Error('img')) : conv(); });
  }
  var _heic;
  function heicLib() {
    if (window.heic2any) return Promise.resolve(window.heic2any);
    if (_heic) return _heic;
    _heic = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
      s.onload = function () { window.heic2any ? ok(window.heic2any) : no(new Error('heic')); }; s.onerror = function () { _heic = null; no(new Error('heic')); };
      document.head.appendChild(s);
    });
    return _heic;
  }
  var canWebp = (function () { try { var c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
  function shrink(im, max, q, limit) {
    var w = im.naturalWidth || im.width, hh = im.naturalHeight || im.height, d, tries = 0;
    do {
      var s = Math.min(1, max / Math.max(w, hh)), c = document.createElement('canvas');
      c.width = Math.round(w * s); c.height = Math.round(hh * s);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      d = c.toDataURL(canWebp ? 'image/webp' : 'image/jpeg', q);
      q -= 0.1; if (q < 0.45) { max = Math.round(max * 0.8); q = 0.6; }
    } while (d.length > limit && ++tries < 8);
    return d;
  }

  /* ---------------- CSS ---------------- */
  var CSS = "@import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');\
.rfi,.rfi-layer{--b:#0077b6;--bd:#023e8a;--sky:#00b4d8;--sand:#f6e7cf;--gold:#f4a261;--ink:#0b2239;--mut:#64748b;--line:#e6edf3;--bg:#f5f9fc;--card:#fff;--r:20px;font-family:Tajawal,system-ui,-apple-system,'Segoe UI',sans-serif;color:var(--ink);direction:rtl;text-align:right;line-height:1.5;-webkit-tap-highlight-color:transparent}\
.rfi *,.rfi-layer *{box-sizing:border-box;font-family:inherit}\
.rfi img,.rfi-layer img{padding:0!important;border:0!important;box-shadow:none!important;margin:0!important;max-width:none;background:none}\
:where(.rfi,.rfi-layer) button{font-family:inherit;font-size:inherit;cursor:pointer;border:0;background:none;color:inherit;margin:0;line-height:1.3;text-transform:none;letter-spacing:normal}.rfi-btn[hidden]{display:none!important}\
.rfi-ic{flex:none;display:inline-block;vertical-align:middle}\
.rfi{max-width:1180px;margin:0 auto 40px;padding:0}\
.rfi-hero{position:relative;overflow:hidden;border-radius:28px;padding:34px 22px 92px;color:#fff;background:radial-gradient(120% 90% at 100% 0%,#48cae4 0%,rgba(72,202,228,0) 55%),linear-gradient(160deg,#0096c7 0%,#0077b6 40%,#023e8a 100%);isolation:isolate}\
.rfi-hero:before{content:'';position:absolute;inset:-40% -10% auto auto;width:340px;height:340px;border-radius:50%;background:radial-gradient(circle,#ffe8b8 0%,#ffd082 35%,rgba(255,208,130,0) 70%);opacity:.55;z-index:-1;filter:blur(2px)}\
.rfi-hero h1{font-size:clamp(28px,6.4vw,46px);font-weight:800;margin:10px 0 6px;letter-spacing:-.5px;line-height:1.15;color:#fff}\
.rfi-hero p{margin:0;font-size:clamp(15px,3.6vw,18px);opacity:.92;max-width:520px}\
.rfi-pill{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:6px 12px;border-radius:99px;font-size:13px;font-weight:700}\
.rfi-pill i{width:8px;height:8px;border-radius:50%;background:#7CFFB2;box-shadow:0 0 0 4px rgba(124,255,178,.25);animation:rfiPulse 1.8s infinite}\
@keyframes rfiPulse{50%{box-shadow:0 0 0 8px rgba(124,255,178,0)}}\
.rfi-waves{position:absolute;left:0;right:0;bottom:-2px;height:90px;z-index:-1}\
.rfi-waves svg{position:absolute;bottom:0;width:200%;height:100%;animation:rfiWave 14s linear infinite}\
.rfi-waves svg+svg{animation-duration:22s;opacity:.55;bottom:6px}\
@keyframes rfiWave{to{transform:translateX(50%)}}\
.rfi-cta{display:inline-flex;align-items:center;gap:8px;margin-top:20px;background:#fff!important;color:var(--bd)!important;font-weight:800!important;font-size:16px;padding:13px 20px!important;border-radius:16px!important;box-shadow:0 12px 30px -8px rgba(2,62,138,.6);transition:transform .2s}\
.rfi-cta:active{transform:scale(.97)}\
.rfi-cta .rfi-ic{background:var(--gold);color:#fff;border-radius:9px;padding:3px;width:24px;height:24px}\
.rfi-hstats{display:flex;gap:18px;margin-top:18px;font-size:13px;opacity:.95}\
.rfi-hstats b{display:block;font-size:22px;font-weight:800;line-height:1}\
.rfi-col{display:none}@media(min-width:900px){.rfi-hero{padding:46px 44px 110px}.rfi-col{display:block;position:absolute;left:70px;top:40px;width:330px;height:300px}.rfi-col div{position:absolute;width:230px;border-radius:20px;overflow:hidden;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 30px 50px -20px rgba(0,20,60,.55);padding:8px;animation:rfiFloat 6s ease-in-out infinite}.rfi-col div:nth-child(1){left:0;top:30px;transform:rotate(-7deg)}.rfi-col div:nth-child(2){left:100px;top:0;transform:rotate(5deg);animation-delay:-3s}.rfi-col img{width:100%!important;aspect-ratio:4/3;object-fit:cover;border-radius:14px!important;display:block}.rfi-col b{display:block;color:#fff;font-size:14px;padding:8px 4px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfi-col span{display:block;color:#ffe8b8;font-weight:800;font-size:15px;padding:0 4px 4px}}@keyframes rfiFloat{50%{translate:0 -10px}}.rfi-panel{position:relative;z-index:2;margin:-64px 12px 0;background:rgba(255,255,255,.88);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(255,255,255,.9);border-radius:24px;padding:14px;box-shadow:0 20px 50px -20px rgba(2,62,138,.35)}\
.rfi-search{display:flex;align-items:center;gap:10px;background:#fff;border:1.5px solid var(--line);border-radius:16px;padding:0 14px;transition:border-color .2s,box-shadow .2s}\
.rfi-search:focus-within{border-color:var(--b);box-shadow:0 0 0 4px rgba(0,119,182,.12)}\
.rfi-search .rfi-ic{color:var(--mut)}\
.rfi-search input{flex:1;border:0!important;outline:0;background:none!important;padding:13px 0!important;font-size:16px;color:var(--ink);box-shadow:none!important;margin:0;min-width:0}\
.rfi-chips{display:flex;gap:8px;overflow-x:auto;padding:12px 2px 2px;scrollbar-width:none;-webkit-overflow-scrolling:touch}\
.rfi-chips::-webkit-scrollbar{display:none}\
.rfi-chip{flex:none;display:inline-flex;align-items:center;gap:6px;padding:9px 14px!important;border-radius:99px!important;background:#fff!important;border:1.5px solid var(--line)!important;font-weight:700;font-size:14px;color:var(--ink)!important;transition:all .2s;white-space:nowrap}\
.rfi-chip .rfi-ic{color:var(--c,var(--b))}\
.rfi-chip em{font-style:normal;font-size:12px;background:var(--bg);border-radius:99px;padding:0 7px;color:var(--mut)}\
.rfi-chip.on{background:var(--c,var(--b))!important;border-color:transparent!important;color:#fff!important;box-shadow:0 8px 18px -8px var(--c,var(--b))}\
.rfi-chip.on .rfi-ic{color:#fff}.rfi-chip.on em{background:rgba(255,255,255,.25);color:#fff}\
.rfi-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:22px 14px 12px}\
.rfi-bar h2{margin:0;font-size:19px;font-weight:800;color:var(--ink)}\
.rfi-bar h2 span{color:var(--mut);font-weight:500;font-size:14px}\
.rfi-sel{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid var(--line);border-radius:12px;padding:0 10px;color:var(--mut)}\
.rfi-sel select{border:0!important;background:none!important;font:inherit;font-weight:700;color:var(--ink);padding:8px 0!important;outline:0;-webkit-appearance:none;appearance:none;margin:0}\
.rfi-tog{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:var(--mut);padding:8px 12px!important;border-radius:12px!important;border:1.5px solid var(--line)!important;background:#fff!important}\
.rfi-tog.on{color:#0096c7;border-color:#0096c7!important;background:#e6f7fc!important}\
.rfi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:18px;padding:0 12px}\
.rfi-card{position:relative;background:var(--card);border-radius:var(--r);overflow:hidden;box-shadow:0 1px 2px rgba(11,34,57,.06),0 10px 30px -14px rgba(11,34,57,.22);cursor:pointer;transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s;animation:rfiIn .5s both;text-align:right;display:block;width:100%;padding:0!important}\
.rfi-card:hover{transform:translateY(-4px);box-shadow:0 1px 2px rgba(11,34,57,.06),0 22px 40px -16px rgba(11,34,57,.35)}\
@keyframes rfiIn{from{opacity:0;transform:translateY(14px)}}\
.rfi-img{position:relative;aspect-ratio:4/3;background:linear-gradient(135deg,#dbeafe,#e0f2fe);overflow:hidden}\
.rfi-img img{width:100%!important;height:100%!important;object-fit:cover;display:block;transition:transform .6s}\
.rfi-card:hover .rfi-img img{transform:scale(1.05)}\
.rfi-img:after{content:'';position:absolute;inset:50% 0 0;background:linear-gradient(transparent,rgba(2,20,40,.55))}\
.rfi-tag{position:absolute;top:12px;right:12px;z-index:2;display:inline-flex;align-items:center;gap:5px;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);color:var(--c);font-weight:800;font-size:12.5px;padding:5px 10px;border-radius:99px}\
.rfi-feat{position:absolute;top:12px;left:12px;z-index:2;display:inline-flex;align-items:center;gap:4px;background:linear-gradient(135deg,#ffb703,#fb8500);color:#fff;font-weight:800;font-size:12px;padding:5px 10px;border-radius:99px;box-shadow:0 6px 14px -4px rgba(251,133,0,.6)}\
.rfi-price{position:absolute;bottom:12px;right:12px;z-index:2;color:#fff;font-weight:800;font-size:21px;text-shadow:0 2px 10px rgba(0,0,0,.35);line-height:1}\
.rfi-price small{font-size:13px;font-weight:600;opacity:.9}\
.rfi-nph{position:absolute;bottom:12px;left:12px;z-index:2;display:inline-flex;align-items:center;gap:4px;color:#fff;font-size:12px;font-weight:700;background:rgba(0,0,0,.35);padding:3px 8px;border-radius:99px}\
.rfi-sold{position:absolute;inset:0;z-index:3;display:grid;place-items:center;background:rgba(11,34,57,.45)}\
.rfi-sold span{transform:rotate(-8deg);border:3px solid #fff;color:#fff;font-weight:800;font-size:22px;padding:4px 18px;border-radius:10px;letter-spacing:.5px}\
.rfi-body{padding:14px 16px 16px}\
.rfi-body h3{margin:0 0 6px;font-size:17px;font-weight:800;line-height:1.35;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}\
.rfi-loc{display:flex;align-items:center;gap:4px;color:var(--mut);font-size:14px}\
.rfi-specs{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px;padding-top:12px;border-top:1px dashed var(--line)}\
.rfi-spec{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:700;color:#334155;background:var(--bg);border-radius:10px;padding:5px 9px}\
.rfi-spec .rfi-ic{color:var(--b)}\
.rfi-spec.sea{background:#e6f7fc;color:#0077b6}\
.rfi-time{margin-inline-start:auto;font-size:12px;color:#94a3b8;align-self:center}\
.rfi-sk{border-radius:var(--r);overflow:hidden;background:#fff;box-shadow:0 10px 30px -14px rgba(11,34,57,.15)}\
.rfi-sk div{background:linear-gradient(90deg,#eef3f7 25%,#f8fbfd 50%,#eef3f7 75%);background-size:200% 100%;animation:rfiSh 1.3s infinite}\
@keyframes rfiSh{to{background-position:-200% 0}}\
.rfi-empty{grid-column:1/-1;text-align:center;padding:50px 20px;color:var(--mut)}\
.rfi-empty b{display:block;color:var(--ink);font-size:18px;margin:12px 0 4px}\
.rfi-empty .ill{width:84px;height:84px;margin:0 auto;border-radius:28px;display:grid;place-items:center;background:linear-gradient(135deg,#e0f2fe,#fef3c7);color:var(--b)}\
.rfi-more{display:flex;margin:22px auto 0;align-items:center;gap:8px;background:#fff!important;border:1.5px solid var(--line)!important;padding:12px 22px!important;border-radius:14px!important;font-weight:800;color:var(--b)!important}\
.rfi-mine{margin:24px 12px 0;padding:16px;border-radius:20px;background:linear-gradient(135deg,#fff,#f0f9ff);border:1px solid var(--line)}\
.rfi-mine h4{margin:0 0 10px;font-size:15px;font-weight:800;display:flex;align-items:center;gap:6px}\
.rfi-mrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:14px}\
.rfi-st{font-size:12px;font-weight:800;padding:3px 10px;border-radius:99px;white-space:nowrap}\
.rfi-st.pending{background:#fef3c7;color:#b45309}.rfi-st.live{background:#dcfce7;color:#15803d}.rfi-st.gone{background:#fee2e2;color:#b91c1c}.rfi-st.sold{background:#e2e8f0;color:#334155}\
.rfi-fab{position:fixed;bottom:18px;left:18px;z-index:9990;display:none;align-items:center;gap:8px;background:linear-gradient(135deg,#0096c7,#023e8a)!important;color:#fff!important;font-weight:800;padding:14px 18px!important;border-radius:18px!important;box-shadow:0 14px 30px -8px rgba(2,62,138,.6)}\
.rfi-fab.on{display:inline-flex;animation:rfiIn .35s both}\
.rfi-trust{display:flex;align-items:center;gap:8px;margin:18px 12px 0;font-size:13px;color:var(--mut)}\
.rfi-trust .rfi-ic{color:#16a34a}\
.rfi-layer{position:relative;z-index:2147483000}\
.rfi-ov{position:fixed;inset:0;background:rgba(6,20,36,.55);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);opacity:0;transition:opacity .3s;display:flex;align-items:flex-end;justify-content:center}\
.rfi-ov.on{opacity:1}\
.rfi-sheet{position:relative;width:100%;max-width:640px;max-height:94vh;max-height:94dvh;background:#fff;border-radius:28px 28px 0 0;overflow:hidden;display:flex;flex-direction:column;transform:translateY(100%);transition:transform .38s cubic-bezier(.2,.9,.2,1)}\
.rfi-ov.on .rfi-sheet{transform:none}\
@media(min-width:760px){.rfi-ov{align-items:center}.rfi-sheet{border-radius:28px;max-height:90vh;transform:translateY(30px) scale(.97);opacity:0;transition:all .3s}.rfi-ov.on .rfi-sheet{opacity:1}}\
.rfi-scroll{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;flex:1}\
.rfi-close{position:absolute;top:12px;left:12px;z-index:5;width:38px;height:38px;border-radius:50%!important;display:grid!important;place-items:center;background:rgba(255,255,255,.92)!important;color:var(--ink)!important;box-shadow:0 4px 14px rgba(0,0,0,.15)}\
.rfi-grab{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:42px;height:5px;border-radius:9px;background:rgba(255,255,255,.8);z-index:5}\
.rfi-gal{position:relative;background:#0b2239}\
.rfi-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;aspect-ratio:4/3;max-height:62vh}\
.rfi-track::-webkit-scrollbar{display:none}\
.rfi-track img{flex:none;width:100%!important;height:100%!important;object-fit:cover;scroll-snap-align:center}\
.rfi-gnav{position:absolute;top:50%;transform:translateY(-50%);width:38px;height:38px;border-radius:50%!important;background:rgba(255,255,255,.85)!important;display:none!important;place-items:center;color:var(--ink)!important}\
@media(hover:hover){.rfi-gnav{display:grid!important}}\
.rfi-gnav.l{left:12px}.rfi-gnav.r{right:12px}\
.rfi-dots{position:absolute;bottom:12px;left:0;right:0;display:flex;justify-content:center;gap:6px}\
.rfi-dots i{width:7px;height:7px;border-radius:9px;background:rgba(255,255,255,.55);transition:all .25s}\
.rfi-dots i.on{width:20px;background:#fff}\
.rfi-cnt{position:absolute;bottom:12px;right:12px;background:rgba(0,0,0,.45);color:#fff;font-size:12px;font-weight:700;padding:3px 9px;border-radius:99px}\
.rfi-det{padding:20px 20px 8px}\
.rfi-det h2{margin:8px 0 4px;font-size:23px;font-weight:800;line-height:1.3;color:var(--ink)}\
.rfi-dprice{font-size:26px;font-weight:800;color:var(--b);margin:10px 0 2px}\
.rfi-dprice small{font-size:15px;color:var(--mut);font-weight:600}\
.rfi-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:18px 0}\
.rfi-fact{background:var(--bg);border-radius:16px;padding:12px}\
.rfi-fact .rfi-ic{color:var(--b)}\
.rfi-fact small{display:block;color:var(--mut);font-size:12px;margin-top:6px}\
.rfi-fact b{font-size:15px}\
.rfi-sec{margin:18px 0 8px;font-size:15px;font-weight:800}\
.rfi-desc{white-space:pre-line;color:#334155;font-size:15.5px;line-height:1.8;margin:0}\
.rfi-fl{display:flex;flex-wrap:wrap;gap:8px}\
.rfi-fl span{display:inline-flex;align-items:center;gap:5px;font-size:14px;font-weight:700;padding:7px 12px;border-radius:12px;background:#f0f9ff;color:#075985}\
.rfi-fl .rfi-ic{color:#16a34a}\
.rfi-owner{display:flex;align-items:center;gap:12px;margin:20px 0 6px;padding:14px;border-radius:18px;border:1px solid var(--line)}\
.rfi-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:18px;color:#fff;background:linear-gradient(135deg,#00b4d8,#0077b6)}\
.rfi-owner small{display:block;color:var(--mut);font-size:13px}\
.rfi-actions{position:sticky;bottom:0;display:flex;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:rgba(255,255,255,.94);backdrop-filter:blur(12px);border-top:1px solid var(--line)}\
.rfi-btn{flex:1;display:inline-flex!important;align-items:center;justify-content:center;gap:8px;padding:14px!important;border-radius:16px!important;font-weight:800;font-size:16px;transition:transform .15s,opacity .2s;text-decoration:none!important}\
.rfi-btn:active{transform:scale(.97)}\
.rfi-btn.wa{background:#25d366!important;color:#fff!important}\
.rfi-btn.call{background:var(--b)!important;color:#fff!important}\
.rfi-btn.ghost{flex:none;width:54px;background:var(--bg)!important;color:var(--ink)!important}\
.rfi-btn.pri{background:linear-gradient(135deg,#0096c7,#0077b6)!important;color:#fff!important;box-shadow:0 10px 22px -10px rgba(0,119,182,.8)}\
.rfi-btn.sec{flex:none;padding:14px 18px!important;background:var(--bg)!important;color:var(--ink)!important}\
.rfi-btn[disabled]{opacity:.55;pointer-events:none}\
.rfi-fh{padding:22px 20px 0}\
.rfi-fh h3{margin:0;font-size:21px;font-weight:800;color:var(--ink)}\
.rfi-fh p{margin:4px 0 0;color:var(--mut);font-size:14px}\
.rfi-steps{display:flex;gap:6px;margin:16px 0 4px}\
.rfi-steps i{flex:1;height:5px;border-radius:9px;background:var(--line);overflow:hidden;position:relative}\
.rfi-steps i:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#00b4d8,#0077b6);transform:scaleX(0);transform-origin:right;transition:transform .4s}\
.rfi-steps i.on:after{transform:none}\
.rfi-form{padding:8px 20px 20px}\
.rfi-step{display:none;animation:rfiIn .35s both}.rfi-step.on{display:block}\
.rfi-lab{display:block;font-weight:800;font-size:14px;margin:16px 0 8px;color:var(--ink)}\
.rfi-lab small{color:var(--mut);font-weight:500}\
.rfi-in{width:100%;border:1.5px solid var(--line)!important;border-radius:14px!important;padding:13px 14px!important;font:inherit;font-size:16px!important;background:#fff!important;color:var(--ink)!important;outline:0;transition:border-color .2s,box-shadow .2s;margin:0;box-shadow:none}\
.rfi-in:focus{border-color:var(--b)!important;box-shadow:0 0 0 4px rgba(0,119,182,.12)}\
textarea.rfi-in{min-height:110px;resize:vertical;line-height:1.7}\
.rfi-in.err{border-color:#ef4444!important;animation:rfiShake .35s}\
@keyframes rfiShake{25%{transform:translateX(5px)}75%{transform:translateX(-5px)}}\
.rfi-types{display:grid;grid-template-columns:1fr 1fr;gap:10px}\
.rfi-type{display:flex!important;flex-direction:column;align-items:flex-start;gap:8px;padding:14px!important;border-radius:18px!important;border:2px solid var(--line)!important;background:#fff!important;text-align:right;transition:all .2s;font-weight:800;font-size:15px}\
.rfi-type span{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 14%,#fff);color:var(--c)}\
.rfi-type.on{border-color:var(--c)!important;background:color-mix(in srgb,var(--c) 7%,#fff)!important;box-shadow:0 8px 20px -12px var(--c)}\
.rfi-row{display:flex;gap:10px}.rfi-row>*{flex:1;min-width:0}\
.rfi-seg{display:flex;background:var(--bg);border-radius:14px;padding:4px;gap:4px}\
.rfi-seg button{flex:1;padding:10px 6px!important;border-radius:11px!important;font-weight:700;font-size:14px;color:var(--mut)!important}\
.rfi-seg button.on{background:#fff!important;color:var(--b)!important;box-shadow:0 2px 8px rgba(0,0,0,.08)}\
.rfi-fchips{display:flex;flex-wrap:wrap;gap:8px}\
.rfi-fchips button{padding:8px 12px!important;border-radius:12px!important;border:1.5px solid var(--line)!important;font-weight:700;font-size:14px;background:#fff!important;color:#334155!important}\
.rfi-fchips button.on{border-color:var(--b)!important;background:#e0f2fe!important;color:var(--bd)!important}\
.rfi-drop{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:6px;width:100%;padding:26px 14px!important;border-radius:20px!important;border:2px dashed #9cc9e4!important;background:linear-gradient(135deg,#f0f9ff,#fff)!important;color:var(--b)!important;font-weight:800;text-align:center}\
.rfi-drop small{color:var(--mut);font-weight:500}\
.rfi-drop .big{width:52px;height:52px;border-radius:16px;background:var(--b);color:#fff;display:grid;place-items:center;box-shadow:0 10px 20px -8px rgba(0,119,182,.7)}\
.rfi-thumbs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}\
.rfi-th{position:relative;aspect-ratio:1;border-radius:14px;overflow:hidden;background:var(--bg);animation:rfiIn .3s both}\
.rfi-th img{width:100%!important;height:100%!important;object-fit:cover}\
.rfi-th button{position:absolute;top:4px;left:4px;width:24px;height:24px;border-radius:50%!important;background:rgba(0,0,0,.6)!important;color:#fff!important;display:grid!important;place-items:center}\
.rfi-th em{position:absolute;bottom:4px;right:4px;font-style:normal;font-size:11px;font-weight:800;background:var(--gold);color:#fff;padding:1px 7px;border-radius:99px}\
.rfi-th.busy:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#eef3f7 25%,#f8fbfd 50%,#eef3f7 75%);background-size:200% 100%;animation:rfiSh 1.3s infinite}\
.rfi-chk{display:flex!important;align-items:center;gap:10px;margin-top:12px;font-size:14px;font-weight:700;cursor:pointer}\
.rfi-chk input{width:20px;height:20px;accent-color:var(--b);margin:0}\
.rfi-note{display:flex;gap:10px;margin-top:16px;padding:12px 14px;border-radius:14px;background:#fffbeb;color:#92400e;font-size:13.5px}\
.rfi-card{cursor:pointer}.rfi-img:after{pointer-events:none}.rfi-sl{position:absolute;inset:0}.rfi-sl.big{position:relative;inset:auto}.rfi-sl-t{display:flex;width:100%;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain}.rfi-sl-t::-webkit-scrollbar{display:none}.rfi-sl-t img{flex:none;width:100%!important;height:100%!important;object-fit:cover;scroll-snap-align:center;scroll-snap-stop:always;display:block}.rfi-sl.big .rfi-sl-t{aspect-ratio:4/3;max-height:62vh;height:auto}.rfi-sl-a{position:absolute;top:50%;z-index:3;transform:translateY(-50%);width:34px;height:34px;border-radius:50%!important;background:rgba(255,255,255,.85)!important;color:#0b2239!important;display:grid!important;place-items:center;box-shadow:0 4px 12px rgba(0,0,0,.2);opacity:.92}.rfi-sl-a.r{right:10px}.rfi-sl-a.l{left:10px}.rfi-sl.big .rfi-sl-a{width:42px;height:42px}.rfi-sl .rfi-dots{z-index:3;bottom:44px}.rfi-sl.big .rfi-dots{bottom:14px}.rfi-cats{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px}.rfi-cat{display:flex!important;align-items:center;gap:12px;padding:14px!important;border-radius:18px!important;border:2px solid var(--line)!important;background:#fff!important;text-align:right;transition:all .2s}.rfi-cat span{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 12%,#fff);color:var(--c);flex:none}.rfi-cat b{font-size:19px;font-weight:800;color:var(--ink);flex:1}.rfi-cat em{font-style:normal;font-size:13px;font-weight:800;background:var(--bg);color:var(--mut);border-radius:99px;padding:2px 10px}.rfi-cat.on{border-color:var(--c)!important;background:var(--c)!important;box-shadow:0 12px 24px -12px var(--c)}.rfi-cat.on span{background:rgba(255,255,255,.2);color:#fff}.rfi-cat.on b{color:#fff}.rfi-cat.on em{background:rgba(255,255,255,.25);color:#fff}.rfi-tools{display:flex;gap:8px;align-items:center}.rfi-seg.sm{padding:3px}.rfi-seg.sm button{padding:7px 12px!important;font-size:13px}.rfi-ad{position:relative;display:flex!important;flex-direction:column;border-radius:var(--r);overflow:hidden;background:#fff;box-shadow:0 10px 30px -14px rgba(11,34,57,.22);text-decoration:none!important;color:var(--ink)!important}.rfi-ad img{width:100%!important;aspect-ratio:4/3;object-fit:cover;display:block}.rfi-ad b{display:block;padding:14px 16px;font-size:16px;font-weight:800}.rfi-adl{position:absolute;top:12px;left:12px;background:rgba(11,34,57,.7);color:#fff;font-size:11px;font-weight:800;padding:3px 9px;border-radius:99px;z-index:2}.rfi-ad.empty{align-items:center;justify-content:center;text-align:center;min-height:260px;padding:30px 20px;background:repeating-linear-gradient(135deg,#f8fbfd 0 14px,#f1f6fa 14px 28px);border:2px dashed #c7dbe8;box-shadow:none}.rfi-ad.empty div{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;background:linear-gradient(135deg,#ffb703,#fb8500);color:#fff;margin-bottom:6px}.rfi-ad.empty b{padding:6px 0 2px;font-size:18px}.rfi-ad.empty small{color:var(--mut);font-size:14px}.rfi-ad.empty em{font-style:normal;margin-top:12px;color:var(--b);font-weight:800}.rfi-gmap{border-radius:18px;overflow:hidden;border:1px solid var(--line);aspect-ratio:16/10;background:#e5edf3}.rfi-gmap iframe{width:100%;height:100%;border:0;display:block}.rfi-ov.full .rfi-sheet{max-height:none;height:100%;height:100dvh;border-radius:0}@media(min-width:760px){.rfi-ov.full .rfi-sheet{height:auto;max-height:92vh;border-radius:28px;min-height:620px}}.rfi-wz-top{position:sticky;top:0;z-index:4;background:rgba(255,255,255,.96);backdrop-filter:blur(10px);padding:18px 20px 12px 64px}.rfi-wz-top b{font-size:13px;color:var(--mut);font-weight:700}.rfi-wz-bar{height:6px;border-radius:9px;background:var(--line);margin-top:8px;overflow:hidden}.rfi-wz-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00b4d8,#0077b6);border-radius:9px;transition:width .4s cubic-bezier(.2,.8,.2,1)}.rfi-qh{margin:14px 0 4px;font-size:26px;font-weight:800;color:var(--ink);line-height:1.3}.rfi-qs{margin:0 0 18px;color:var(--mut);font-size:15px}.rfi-big{display:grid;gap:14px;margin-top:10px}.rfi-big button{display:flex!important;align-items:center;gap:16px;padding:20px!important;border-radius:22px!important;border:2px solid var(--line)!important;background:#fff!important;text-align:right;transition:all .2s}.rfi-big span{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 12%,#fff);color:var(--c);flex:none}.rfi-big b{display:block;font-size:22px;font-weight:800;color:var(--ink)}.rfi-big small{display:block;color:var(--mut);font-size:14px;margin-top:2px}.rfi-big button.on{border-color:var(--c)!important;background:color-mix(in srgb,var(--c) 7%,#fff)!important;box-shadow:0 12px 26px -14px var(--c)}.rfi-stp{display:flex;align-items:center;gap:12px;padding:14px;border:1.5px solid var(--line);border-radius:18px;margin-bottom:10px}.rfi-stp>span{width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:#e0f2fe;color:var(--b);flex:none}.rfi-stp>b{flex:1;font-size:16px}.rfi-stp b small{color:#ef4444}.rfi-stp div{display:flex;align-items:center;gap:6px}.rfi-stp button{width:42px;height:42px;border-radius:14px!important;background:var(--bg)!important;font-size:24px;font-weight:700;color:var(--b)!important}.rfi-stp em{font-style:normal;min-width:34px;text-align:center;font-size:22px;font-weight:800}.rfi-bigin{display:flex;align-items:center;gap:10px;border:2px solid var(--line);border-radius:18px;padding:0 18px;background:#fff}.rfi-bigin:focus-within{border-color:var(--b);box-shadow:0 0 0 4px rgba(0,119,182,.12)}.rfi-bigin .rfi-in{border:0!important;box-shadow:none!important;font-size:32px!important;font-weight:800;padding:16px 0!important;text-align:right}.rfi-bigin span{font-size:18px;font-weight:800;color:var(--mut)}.rfi-map{height:250px;border-radius:18px;overflow:hidden;border:1.5px solid var(--line);background:linear-gradient(135deg,#e0f2fe,#f0fdf4);cursor:pointer;position:relative;z-index:0}.rfi-map-msg{height:100%;display:grid;place-content:center;text-align:center;color:var(--b);font-weight:800;padding:20px}.rfi-maptools{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:13px;color:var(--mut)}.rfi-maptools button{display:inline-flex!important;align-items:center;gap:5px;padding:8px 12px!important;border-radius:12px!important;background:#e0f2fe!important;color:#075985!important;font-weight:800;font-size:13px;flex:none}.rfi-maptools .ok{color:#15803d;font-weight:800}.rfi-rec{font-size:12px;font-weight:800;background:#fef3c7;color:#b45309;padding:2px 8px;border-radius:99px;margin-inline-start:6px}.rfi-lab small.req{color:#ef4444}.rfi-prev{border-radius:22px;overflow:hidden;box-shadow:0 12px 32px -16px rgba(11,34,57,.35);border:1px solid var(--line)}.rfi-prev-i{position:relative;aspect-ratio:16/10;background:linear-gradient(135deg,#dbeafe,#e0f2fe)}.rfi-prev-i img{width:100%!important;height:100%!important;object-fit:cover}.rfi-prev-i:after{content:'';position:absolute;inset:50% 0 0;background:linear-gradient(transparent,rgba(2,20,40,.55))}.rfi-hint{display:flex;gap:6px;align-items:flex-start;margin-top:8px;font-size:13px;color:#15803d}.rfi-manage{display:flex;gap:8px;margin-top:14px}.rfi-manage button{flex:1;display:inline-flex!important;align-items:center;justify-content:center;gap:6px;padding:12px!important;border-radius:14px!important;font-weight:800;font-size:14px;background:#f1f5f9!important;color:#334155!important}.rfi-manage button.del{background:#fee2e2!important;color:#b91c1c!important}.rfi-ebtn{display:inline-flex!important;align-items:center;gap:4px;font-size:12px;font-weight:800;padding:4px 10px!important;border-radius:99px!important;background:#e0f2fe!important;color:#075985!important;margin-inline-start:auto}.rfi-hp{position:absolute!important;left:-9999px!important;height:1px;width:1px;opacity:0}#rf-immo,#rf-immo *,.rfi-layer,.rfi-layer *{word-break:normal!important;overflow-wrap:break-word!important;hyphens:none!important;letter-spacing:normal}.rfi-cat b,.rfi-cat em,.rfi-seg button,.rfi-big b,.rfi-tools select,.rfi-ebtn,.rfi-maptools button{white-space:nowrap!important}.rfi-cat b{min-width:max-content}.rfi-seg button{flex:1 0 auto!important;width:auto!important;min-width:max-content!important;max-width:none!important}.rfi-tools{flex-wrap:nowrap}@media(max-width:400px){.rfi-cat{padding:10px!important;gap:8px}.rfi-cat span{width:38px;height:38px;border-radius:12px}.rfi-cat span svg{width:20px;height:20px}.rfi-cat b{font-size:17px}.rfi-cat em{padding:2px 7px;font-size:12px}}@media(max-width:380px){.rfi-tools{flex-wrap:wrap!important;justify-content:flex-end}}.rfi-cats{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px}.rfi-cat{flex-direction:column;justify-content:center;text-align:center!important;gap:6px!important;padding:12px 6px!important;position:relative}.rfi-cat span{width:46px!important;height:46px!important}.rfi-cat b{flex:none!important;font-size:16px!important;min-width:0!important}.rfi-cat em{position:absolute;top:8px;left:8px;padding:1px 7px!important;font-size:11px!important}.rfi-schips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}.rfi-schips button{min-width:64px;padding:12px 14px!important;border-radius:14px!important;border:2px solid var(--line)!important;background:#fff!important;font-size:18px;font-weight:800;color:var(--ink)!important;white-space:nowrap!important}.rfi-schips button small{font-size:12px;font-weight:700}.rfi-schips button.on{border-color:var(--b)!important;background:var(--b)!important;color:#fff!important}.rfi-nego{display:inline-flex!important;align-items:center;gap:6px;margin-top:16px;padding:11px 18px!important;border-radius:14px!important;border:2px solid #ef4444!important;background:#fff!important;color:#dc2626!important;font-weight:800;font-size:15px;white-space:nowrap!important}.rfi-nego.on{background:#ef4444!important;color:#fff!important;box-shadow:0 10px 22px -10px #ef4444}.rfi-warn{margin-top:8px;font-size:13px;font-weight:700;color:#b45309;background:#fef3c7;border-radius:12px;padding:8px 12px}.rfi-map{height:min(62vh,460px)!important}.rfi-errbox{margin:4px 0 8px;padding:12px 14px;border-radius:14px;background:#fef2f2;border:1.5px solid #fca5a5;color:#b91c1c;font-weight:700;font-size:14px}.rfi-fixwhy{margin:4px 0 6px;padding:12px 14px;border-radius:14px;background:#fff7ed;border:1.5px solid #fdba74;color:#9a3412;font-size:14px;line-height:1.6}.rfi-gmap{aspect-ratio:4/3!important}.rfi-boost{margin-top:22px;text-align:center;background:linear-gradient(135deg,#eff6ff,#ecfeff);border:1.5px solid #bfdbfe;border-radius:20px;padding:16px}.rfi-boost b{display:block;font-size:17px;font-weight:800;color:var(--ink)}.rfi-boost small{display:block;margin-top:4px;color:#475569;font-size:14px;line-height:1.6}.rfi-boost div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}.rfi-boost a,.rfi-boost button{display:inline-flex!important;align-items:center;gap:6px;padding:10px 14px!important;border-radius:12px!important;font-weight:800;font-size:14px;text-decoration:none!important;background:#fff!important;color:#334155!important;border:1px solid var(--line)!important;white-space:nowrap!important}.rfi-boost a.fb{background:#1877f2!important;color:#fff!important;border-color:#1877f2!important}.rfi-boost a.wa{background:#25d366!important;color:#fff!important;border-color:#25d366!important}\
.rfi-done{text-align:center;padding:44px 24px 30px}\
.rfi-done .ok{width:96px;height:96px;margin:0 auto 18px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#34d399,#059669);color:#fff;box-shadow:0 18px 36px -12px rgba(5,150,105,.6);animation:rfiPop .6s cubic-bezier(.2,1.6,.4,1) both}\
.rfi-done .ok svg{stroke-dasharray:30;stroke-dashoffset:30;animation:rfiDraw .5s .35s forwards}\
@keyframes rfiPop{from{transform:scale(.3);opacity:0}}@keyframes rfiDraw{to{stroke-dashoffset:0}}\
.rfi-done h3{font-size:22px;font-weight:800;margin:0 0 8px;color:var(--ink)}\
.rfi-done p{color:var(--mut);margin:0 auto;max-width:360px}\
.rfi-prog{height:8px;border-radius:9px;background:var(--line);overflow:hidden;margin:18px 0 6px}\
.rfi-prog i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00b4d8,#0077b6);transition:width .3s;border-radius:9px}\
.rfi-confetti{position:absolute;inset:0;pointer-events:none;overflow:hidden}\
.rfi-confetti i{position:absolute;top:-10px;width:8px;height:12px;border-radius:2px;animation:rfiFall 1.6s ease-in forwards}\
@keyframes rfiFall{to{transform:translateY(420px) rotate(540deg);opacity:0}}\
.rfi-toast{pointer-events:none;position:fixed;top:calc(16px + env(safe-area-inset-top));left:50%;transform:translate(-50%,-30px);opacity:0;background:#0b2239;color:#fff;padding:12px 18px;border-radius:14px;font-weight:700;font-size:14px;transition:all .3s;z-index:2147483600;box-shadow:0 12px 30px -10px rgba(0,0,0,.5);max-width:90vw;text-align:center}\
.rfi-toast.on{transform:translate(-50%,0);opacity:1}.rfi-toast.bad{background:#b91c1c}\
@media(max-width:520px){.rfi-hero{border-radius:0 0 30px 30px;padding:28px 18px 92px}.rfi-grid{grid-template-columns:1fr;gap:16px}.rfi-panel{margin:-64px 10px 0}.rfi-thumbs{grid-template-columns:repeat(3,1fr)}}\
@media(prefers-reduced-motion:reduce){.rfi *,.rfi-layer *{animation:none!important;transition:none!important}}";

  /* ---------------- الحالة ---------------- */
  var S = { items: [], next: null, loading: false, cat: '', deal: '', q: '', sort: 'new', done: false, ad: null };
  var root;

  // منزل / أرض + كراء / بيع (يقرا زادة الإعلانات القديمة)
  function catOf(a) { return a.type === 'land' ? 'land' : a.type === 'other' ? 'other' : 'house'; }
  function dealOf(a) { return a.deal || (a.type === 'summer' || a.type === 'yearly' ? 'rent' : 'sale'); }
  var CATS = { house: { l: 'منزل', c: '#0077b6', ic: 'home' }, land: { l: 'أرض', c: '#2a9d8f', ic: 'land' }, other: { l: 'أخرى', c: '#e76f51', ic: 'grid' } };
  function tagOf(a) {
    var c = catOf(a), d = dealOf(a);
    return { l: (c === 'other' ? 'إعلان' : CATS[c].l) + (d === 'rent' ? ' للكراء' : ' للبيع'), c: c !== 'house' ? CATS[c].c : (d === 'rent' ? '#0096c7' : CATS.house.c), ic: CATS[c].ic };
  }
  function soldWord(a) { return dealOf(a) === 'rent' ? 'تكرات' : 'تباعت'; }

  function heroWaves() {
    var path = 'M0 40 C 150 80 350 0 500 40 C 650 80 850 0 1000 40 C 1150 80 1350 0 1500 40 C 1650 80 1850 0 2000 40 V120 H0 Z';
    return '<div class="rfi-waves"><svg viewBox="0 0 2000 120" preserveAspectRatio="none"><path d="' + path + '" fill="rgba(255,255,255,.18)"/></svg><svg viewBox="0 0 2000 120" preserveAspectRatio="none"><path d="' + path + '" fill="rgba(255,255,255,.12)"/></svg></div>';
  }

  function render() {
    root.innerHTML =
      '<section class="rfi-hero">' +
        '<span class="rfi-pill"><i></i> إعلانات جديدة كل يوم</span>' +
        '<h1>عقارات رفراف</h1>' +
        '<p>ديار و أراضي للكراء و البيع في رفراف. انشر إعلانك بلاش في دقيقتين.</p>' +
        '<button class="rfi-cta" data-post>' + ic('plus', 18) + ' انشر إعلانك مجاناً</button>' +
        '<div class="rfi-hstats"><div><b data-n="total">—</b>إعلان منشور</div><div><b data-n="house">—</b>منزل</div><div><b data-n="land">—</b>أرض</div></div>' +
        '<div class="rfi-col" data-col></div>' + heroWaves() +
      '</section>' +
      '<div class="rfi-panel">' +
        '<label class="rfi-search">' + ic('search', 20) + '<input type="search" placeholder="لوّج: فيلا، أرض، قريب من الشط…" enterkeyhint="search"></label>' +
        '<div class="rfi-cats">' +
          ['house', 'land', 'other'].map(function (k) {
            return '<button class="rfi-cat" data-c="' + k + '" style="--c:' + CATS[k].c + '"><span>' + ic(CATS[k].ic, 26) + '</span><b>' + CATS[k].l + '</b><em data-n="c-' + k + '">0</em></button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="rfi-bar"><h2>الإعلانات <span data-count></span></h2>' +
        '<div class="rfi-tools">' +
          '<div class="rfi-seg sm" data-deal><button class="on" data-v="">الكل</button><button data-v="rent">كراء</button><button data-v="sale">بيع</button></div>' +
          '<label class="rfi-sel">' + ic('sort', 16) + '<select data-sort><option value="new">الأحدث</option><option value="low">الأرخص</option><option value="high">الأغلى</option></select></label>' +
        '</div></div>' +
      '<div class="rfi-grid" data-grid></div>' +
      '<div data-morewrap></div>' +
      '<div data-mine></div>' +
      '<div class="rfi-trust">' + ic('shield', 18) + ' كل إعلان يتراجع قبل ما يتنشر. ما تبعث حتى فلوس قبل ما تشوف البلاصة بعينيك.</div>';

    $$('[data-post]', root).forEach(function (b) { b.onclick = function () { openForm(); }; });
    $$('.rfi-cat', root).forEach(function (b) {
      b.onclick = function () {
        S.cat = S.cat === b.getAttribute('data-c') ? '' : b.getAttribute('data-c');
        $$('.rfi-cat', root).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-c') === S.cat); });
        draw();
      };
    });
    $$('[data-deal] button', root).forEach(function (b) {
      b.onclick = function () { S.deal = b.getAttribute('data-v'); $$('[data-deal] button', root).forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); };
    });
    var inp = $('.rfi-search input', root), tm;
    inp.oninput = function () { clearTimeout(tm); tm = setTimeout(function () { S.q = inp.value.trim(); draw(); }, 200); };
    $('[data-sort]', root).onchange = function () { S.sort = this.value; draw(); };
    skeleton();
    renderMine();
    if (api.ad) api.ad().then(function (ad) { S.ad = ad; if (S.done) draw(); }).catch(function () {});
  }

  function skeleton() {
    var g = $('[data-grid]', root), s = '';
    for (var i = 0; i < 6; i++) s += '<div class="rfi-sk"><div style="aspect-ratio:4/3"></div><div style="height:18px;margin:16px;border-radius:8px;width:70%"></div><div style="height:14px;margin:0 16px 18px;border-radius:8px;width:45%"></div></div>';
    g.innerHTML = s;
  }

  function counts() {
    var c = { all: 0, house: 0, land: 0, other: 0 };
    S.items.forEach(function (a) { if (!a.sold) { c.all++; c[catOf(a)]++; } });
    var more = S.next ? '+' : '';
    $('[data-n="total"]', root).textContent = c.all + more;
    $('[data-n="house"]', root).textContent = c.house + more;
    $('[data-n="land"]', root).textContent = c.land + more;
    $('[data-n="c-house"]', root).textContent = c.house;
    $('[data-n="c-land"]', root).textContent = c.land;
    $('[data-n="c-other"]', root).textContent = c.other;
  }

  function filtered() {
    var q = S.q.toLowerCase();
    var list = S.items.filter(function (a) {
      if (S.cat && catOf(a) !== S.cat) return false;
      if (S.deal && dealOf(a) !== S.deal) return false;
      if (q) {
        var t = [a.title, a.place, a.desc, tagOf(a).l, (a.feats || []).join(' ')].join(' ').toLowerCase();
        return q.split(/\s+/).every(function (w) { return t.indexOf(w) >= 0; });
      }
      return true;
    });
    var pv = function (a) { return a.price == null ? (S.sort === 'low' ? Infinity : -1) : a.price; };
    list.sort(function (a, b) {
      if (!!a.sold !== !!b.sold) return a.sold ? 1 : -1;
      if (S.sort === 'low') return pv(a) - pv(b);
      if (S.sort === 'high') return pv(b) - pv(a);
      if (!!a.featured !== !!b.featured) return a.featured ? -1 : 1;
      return 0;
    });
    return list;
  }

  function specsHtml(a) {
    var s = '';
    if (a.rooms) s += '<span class="rfi-spec" dir="ltr">' + ic('bed', 15) + 'S+' + a.rooms + '</span>';
    if (a.baths) s += '<span class="rfi-spec">' + ic('bath', 15) + a.baths + ' حمّام</span>';
    if (a.area) s += '<span class="rfi-spec">' + ic('area', 15) + num(a.area) + ' م²</span>';
    if (a.sea && a.sea !== 'far') s += '<span class="rfi-spec sea">' + ic('wave', 15) + SEA[a.sea] + '</span>';
    if (a.lat != null) s += '<span class="rfi-spec">' + ic('pin', 15) + 'خريطة</span>';
    return s;
  }

  function cardHtml(a, i) {
    var T = tagOf(a);
    return '<div class="rfi-card" role="button" tabindex="0" data-id="' + esc(a.id) + '" style="--c:' + T.c + ';animation-delay:' + Math.min(i, 8) * 50 + 'ms">' +
      '<div class="rfi-img">' + sliderHtml(a.thumbs && a.thumbs.length ? a.thumbs : [a.thumb]) +
        '<span class="rfi-tag">' + ic(T.ic, 14) + T.l + '</span>' +
        (a.featured && !a.sold ? '<span class="rfi-feat">' + ic('star', 12) + ' مميّز</span>' : '') +
        '<span class="rfi-price">' + priceTxt(a, true) + '</span>' +
        (a.nPhotos > 1 ? '<span class="rfi-nph">' + ic('camera', 13) + a.nPhotos + '</span>' : '') +
        (a.sold ? '<div class="rfi-sold"><span>' + soldWord(a) + '</span></div>' : '') +
      '</div>' +
      '<div class="rfi-body"><h3>' + esc(a.title) + '</h3>' +
        '<div class="rfi-loc">' + ic('pin', 15) + esc(a.place || 'رفراف') + '</div>' +
        '<div class="rfi-specs">' + specsHtml(a) + '<span class="rfi-time">' + ago(a.approvedAt || a.created) + '</span></div></div></div>';
  }

  // مكان الإعلان (يتبدّل من اللوحة: config/ad)
  function adHtml() {
    var ad = S.ad;
    if (ad && ad.on === false) return '';
    if (ad && ad.img) {
      return '<a class="rfi-ad" target="_blank" rel="noopener sponsored" href="' + esc(/^https?:\/\//.test(ad.link || '') ? ad.link : '#') + '">' +
        '<img loading="lazy" alt="" src="' + esc(ad.img) + '"><span class="rfi-adl">إعلان</span>' +
        (ad.text ? '<b>' + esc(ad.text) + '</b>' : '') + '</a>';
    }
    return '<a class="rfi-ad empty" href="mailto:contact@rafrafplage.tn?subject=' + encodeURIComponent('إعلان في صفحة العقارات') + '">' +
      '<span class="rfi-adl">مساحة إعلانية</span><div>' + ic('star', 30) + '</div><b>أعلن هنا في رفراف بلاج</b><small>محلّك، خدمتك، ولا مشروعك يوصل لآلاف الزوار</small><em>اتصل بينا ←</em></a>';
  }

  function draw() {
    var g = $('[data-grid]', root), list = filtered();
    $('[data-count]', root).textContent = '(' + list.length + ')';
    if (!list.length) {
      g.innerHTML = '<div class="rfi-empty"><div class="ill">' + ic(S.items.length ? 'search' : 'home', 38) + '</div><b>' +
        (S.items.length ? 'ما لقينا حتى إعلان' : 'مازال ما فماش إعلانات') + '</b>' +
        (S.items.length ? 'بدّل البحث ولا النوع' : 'كون أول واحد ينشر إعلانو في رفراف 🌊') + '</div>' + adHtml();
    } else {
      var cards = list.map(cardHtml), pos = Math.min(3, cards.length);
      cards.splice(pos, 0, adHtml());
      g.innerHTML = cards.join('');
    }
    $$('.rfi-card', g).forEach(function (c) {
      c.onclick = function () { openAd(c.getAttribute('data-id')); };
      c.onkeydown = function (e) { if (e.key === 'Enter') openAd(c.getAttribute('data-id')); };
      bindSlider($('.rfi-sl', c));
    });
    var mw = $('[data-morewrap]', root);
    mw.innerHTML = S.next ? '<button class="rfi-more">' + ic('plus', 16) + ' زيد إعلانات</button>' : '';
    if (S.next) $('.rfi-more', mw).onclick = function () { this.disabled = true; this.textContent = '…'; load(); };
    counts();
    var col = $('[data-col]', root);
    if (col && !col.children.length) col.innerHTML = S.items.filter(function (a) { return a.thumb && !a.sold; }).slice(0, 2).reverse().map(function (a) {
      return '<div><img alt="" src="' + esc(a.thumb) + '"><b>' + esc(a.title) + '</b><span>' + priceTxt(a) + '</span></div>';
    }).join('');
  }

  function load() {
    if (S.loading) return; S.loading = true;
    return api.list(S.next).then(function (r) {
      S.items = S.items.concat(r.items.filter(function (a) { return !a.hidden; })); S.next = r.next; S.loading = false; S.done = true; draw();
    }).catch(function (e) {
      S.loading = false; console.error('[rf-immo]', e);
      $('[data-grid]', root).innerHTML = '<div class="rfi-empty"><div class="ill">' + ic('wave', 38) + '</div><b>ما نجمناش نحمّلو الإعلانات</b>ثبّت في الكونكسيون وعاود.<br><br><button class="rfi-more" data-retry>عاود</button></div>';
      $('[data-retry]', root).onclick = function () { skeleton(); load(); };
    });
  }

  /* ---------------- نافذة (sheet) ---------------- */
  var openSheets = [];
  function sheet(html, opts) {
    opts = opts || {};
    var ov = h('<div class="rfi-ov' + (opts.full ? ' full' : '') + '"><div class="rfi-sheet" role="dialog" aria-modal="true">' + (opts.grab ? '<i class="rfi-grab"></i>' : '') +
      '<button class="rfi-close" aria-label="سكّر">' + ic('x', 20) + '</button><div class="rfi-scroll">' + html + '</div>' + (opts.foot || '') + '</div></div>');
    layer().appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('on'); }); });
    var closed = false;
    function close(fromPop) {
      if (closed) return; closed = true;
      if (opts.onClose && opts.onClose() === false) { closed = false; return; }
      ov.classList.remove('on');
      openSheets = openSheets.filter(function (x) { return x !== api2; });
      if (!openSheets.length) document.documentElement.style.overflow = '';
      setTimeout(function () { ov.remove(); }, 380);
      if (!fromPop && history.state && history.state.rfi) history.back();
    }
    var api2 = { el: ov, close: close };
    openSheets.push(api2);
    try { history.pushState({ rfi: 1 }, '', opts.hash || location.href); } catch (e) {}
    $('.rfi-close', ov).onclick = function () { close(); };
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    return api2;
  }
  window.addEventListener('popstate', function () {
    var s = openSheets[openSheets.length - 1]; if (s) s.close(true);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var s = openSheets[openSheets.length - 1]; if (s) s.close(); } });

  /* ---------------- سلايدر التصاور ---------------- */
  var SL = [];
  function sliderHtml(imgs, big) {
    imgs = imgs.filter(Boolean);
    var n = imgs.length, dots = '';
    for (var i = 0; i < n; i++) dots += '<i' + (i ? '' : ' class="on"') + '></i>';
    return '<div class="rfi-sl' + (big ? ' big' : '') + '" data-n="' + n + '"><div class="rfi-sl-t">' +
      imgs.map(function (s, i) { return '<img alt="" ' + (i && !big ? 'loading="lazy" ' : '') + 'src="' + esc(s) + '">'; }).join('') + '</div>' +
      (n > 1 ? '<button type="button" class="rfi-sl-a r" data-d="-1" aria-label="السابقة">' + ic('right', 18) + '</button><button type="button" class="rfi-sl-a l" data-d="1" aria-label="التالية">' + ic('left', 18) + '</button><div class="rfi-dots">' + dots + '</div>' : '') +
      '</div>';
  }
  function slIdx(s) { var w = s.t.clientWidth || 1; return Math.round(Math.abs(s.t.scrollLeft) / w); }
  function slGo(s, i) {
    var n = s.t.children.length; if (n < 2) return;
    i = (i + n) % n;
    var rtl = getComputedStyle(s.t).direction === 'rtl';
    s.t.scrollTo({ left: (rtl ? -1 : 1) * i * s.t.clientWidth, behavior: 'smooth' });
  }
  function bindSlider(el, onCount) {
    if (!el || el._sl) return;
    var s = { el: el, t: $('.rfi-sl-t', el), vis: true, hold: 0 };
    el._sl = s; SL.push(s);
    $$('.rfi-sl-a', el).forEach(function (b) {
      b.onclick = function (e) { e.stopPropagation(); s.hold = Date.now(); slGo(s, slIdx(s) + (+b.getAttribute('data-d'))); };
    });
    s.t.addEventListener('scroll', function () {
      var k = slIdx(s);
      $$('.rfi-dots i', el).forEach(function (d, j) { d.classList.toggle('on', j === k); });
      if (onCount) onCount(k);
    }, { passive: true });
    ['touchstart', 'pointerdown', 'wheel'].forEach(function (ev) { s.t.addEventListener(ev, function () { s.hold = Date.now(); }, { passive: true }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { s.vis = e[0].isIntersecting; }, { threshold: 0.6 }).observe(el);
  }
  setInterval(function () {
    if (document.visibilityState === 'hidden') return;
    SL = SL.filter(function (s) { return document.body.contains(s.el); });
    SL.forEach(function (s, i) {
      if (!s.vis || Date.now() - s.hold < 7000 || s.t.children.length < 2) return;
      setTimeout(function () { slGo(s, slIdx(s) + 1); }, (i % 4) * 300);
    });
  }, 3800);

  /* ---------------- الخريطة ---------------- */
  var RAFRAF = [37.1905, 10.1836];
  var _leaf;
  function leaflet() {
    if (window.L && window.L.map) return Promise.resolve(window.L);
    if (_leaf) return _leaf;
    _leaf = new Promise(function (ok, no) {
      var c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(c);
      var s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      s.onload = function () { ok(window.L); }; s.onerror = function () { _leaf = null; no(new Error('leaflet')); };
      document.head.appendChild(s);
    });
    return _leaf;
  }
  function parseMapLink(u) {
    var m = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(u) || /[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/.exec(u) || /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(u) || /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/.exec(u);
    return m ? [+m[1], +m[2]] : null;
  }
  function gmaps(a) { return 'https://www.google.com/maps/search/?api=1&query=' + a.lat + ',' + a.lng; }

  /* ---------------- تفاصيل الإعلان ---------------- */
  function openAd(id) {
    var a = S.items.filter(function (x) { return x.id === id; })[0];
    if (a) return showAd(a);
    api.get(id).then(function (r) { if (r && !r.hidden) showAd(r); else toast(r ? 'الإعلان هذا قاعد يتصلّح، يرجع قريب' : 'الإعلان هذا ما عادش موجود', false); });
  }

  function showAd(a) {
    var T = tagOf(a), cat = catOf(a);
    var facts = '<div class="rfi-fact">' + ic(T.ic, 20) + '<small>النوع</small><b>' + T.l + '</b></div>';
    if (a.rooms) facts += '<div class="rfi-fact">' + ic('bed', 20) + '<small>التقسيم</small><b dir="ltr">S+' + a.rooms + '</b></div>';
    if (a.baths) facts += '<div class="rfi-fact">' + ic('bath', 20) + '<small>الحمّامات</small><b>' + a.baths + '</b></div>';
    if (a.kitchens) facts += '<div class="rfi-fact">' + ic('kitchen', 20) + '<small>الكوجينة</small><b>' + a.kitchens + '</b></div>';
    if (a.area) facts += '<div class="rfi-fact">' + ic('area', 20) + '<small>المساحة</small><b>' + num(a.area) + ' م²</b></div>';
    if (a.sea) facts += '<div class="rfi-fact">' + ic('wave', 20) + '<small>البحر</small><b>' + SEA[a.sea] + '</b></div>';
    var feats = (a.feats || []).map(function (f) { return '<span>' + ic('check', 15) + esc(f) + '</span>'; }).join('');
    var name = a.name || 'صاحب الإعلان';
    var foot = '<div class="rfi-actions">' +
      (a.wa !== false ? '<a class="rfi-btn wa" target="_blank" rel="noopener" href="https://wa.me/' + waNum(a.phone) + '?text=' + encodeURIComponent('سلام، شفت إعلانك في رفراف بلاج: ' + a.title) + '">' + WA + ' واتساب</a>' : '') +
      '<a class="rfi-btn call" href="tel:' + esc(telNum(a.phone)) + '">' + ic('phone', 19) + ' اتصل</a>' +
      '<button class="rfi-btn ghost" data-share aria-label="شارك">' + ic('share', 20) + '</button></div>';
    var n = Math.max(1, a.nPhotos || 1);
    var first = (a.thumbs && a.thumbs.length ? a.thumbs : [a.thumb]);
    var map = a.lat != null ?
      '<div class="rfi-sec">البلاصة على الخريطة</div><div class="rfi-gmap"><iframe loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=' + a.lat + ',' + a.lng + '&z=16&output=embed"></iframe></div>' +
      '<a class="rfi-btn sec" style="width:100%;margin-top:10px" target="_blank" rel="noopener" href="' + gmaps(a) + '">' + ic('pin', 18) + ' افتح في Google Maps</a>' : '';
    var html =
      '<div class="rfi-gal">' + sliderHtml(first, true) + '<span class="rfi-cnt" dir="ltr">1 / ' + n + '</span>' +
        (a.sold ? '<div class="rfi-sold"><span>' + soldWord(a) + '</span></div>' : '') +
      '</div>' +
      '<div class="rfi-det">' +
        '<span class="rfi-tag" style="position:static;--c:' + T.c + ';background:color-mix(in srgb,' + T.c + ' 12%,#fff)">' + ic(T.ic, 14) + T.l + '</span>' +
        '<h2>' + esc(a.title) + '</h2>' +
        '<div class="rfi-loc">' + ic('pin', 16) + esc(a.place || 'رفراف') + ' · ' + ic('clock', 14) + ' ' + ago(a.approvedAt || a.created) + '</div>' +
        '<div class="rfi-dprice">' + priceTxt(a, true) + '</div>' +
        '<div class="rfi-facts">' + facts + '</div>' +
        (feats ? '<div class="rfi-sec">المميزات</div><div class="rfi-fl">' + feats + '</div>' : '') +
        (a.desc ? '<div class="rfi-sec">التفاصيل</div><p class="rfi-desc">' + esc(a.desc) + '</p>' : '') +
        map +
        '<div class="rfi-owner"><div class="rfi-av">' + esc(name.trim().charAt(0) || '؟') + '</div><div><b>' + esc(name) + '</b><small dir="ltr" style="text-align:right">' + esc(a.phone) + '</small></div></div>' +
      '</div>';
    var hash = location.pathname + location.search + '#ad-' + a.id;
    var sh = sheet(html, { foot: foot, grab: true, hash: hash, onClose: function () { if (location.hash.indexOf('#ad-') === 0) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} } });
    var el = sh.el;
    function bind() { var g = $('.rfi-gal .rfi-sl', el); bindSlider(g, function (k) { var c = $('.rfi-cnt', el); if (c) c.textContent = (k + 1) + ' / ' + g._sl.t.children.length; }); }
    bind();
    $('[data-share]', el).onclick = function () {
      var url = location.origin + location.pathname + '#ad-' + a.id;
      if (navigator.share) navigator.share({ title: a.title, text: a.title + ' — ' + priceTxt(a).replace(/<[^>]+>/g, ''), url: url }).catch(function () {});
      else { try { navigator.clipboard.writeText(url); toast('تنسخ الرابط ✓'); } catch (e) { prompt('انسخ الرابط', url); } }
    };
    if (a.nPhotos) api.photos(a.id).then(function (ph) {
      if (!ph.length) return;
      var g = $('.rfi-gal .rfi-sl', el); g.outerHTML = sliderHtml(ph, true);
      $('.rfi-cnt', el).textContent = '1 / ' + ph.length; bind();
    }).catch(function () {});
  }

  /* ---------------- فورم النشر: أسئلة وحدة بوحدة ---------------- */
  function openForm(E) {
    if (!(E && E.ad)) E = null;
    var today = new Date().toISOString().slice(0, 10), lim = store('rfi_lim') || {};
    if (!E && lim.d === today && lim.n >= DAILY_LIMIT) return toast('وصلت للحد: ' + DAILY_LIMIT + ' إعلانات في النهار. عاود غدوة 🙏', false);

    var A = E ? E.ad : {};
    var F = E ? {
      cat: catOf(A), deal: dealOf(A), unit: A.unit || '', rooms: A.rooms || 0, baths: A.baths || 0, kitchens: A.kitchens || 0,
      area: A.area || '', price: A.price != null ? A.price : '', nego: A.price == null, place: A.place || '', lat: A.lat, lng: A.lng,
      sea: A.sea || '', feats: (A.feats || []).slice(), desc: A.desc || '', photos: [], name: A.name || '', phone: A.phone || '',
      wa: A.wa !== false, email: '', title: A.title || '', titleTouched: true
    } : { cat: '', deal: '', unit: '', rooms: 0, baths: 0, kitchens: 0, area: '', price: '', nego: false, place: '', sea: '', feats: [], desc: '', photos: [], name: '', phone: '', wa: true, email: '', title: '' };

    function steps() {
      var s = ['cat']; if (F.cat !== 'land') s.push('deal');
      s.push(F.cat === 'other' ? 'what' : 'size', 'price', 'place', 'extra'); if (!E || A.fix) s.push('photos'); s.push('contact', 'review'); return s;
    }
    var foot = '<div class="rfi-actions"><button class="rfi-btn sec" data-back>رجوع</button><button class="rfi-btn pri" data-next>التالي</button></div>';
    var busy = false, cur = 0;
    var sh = sheet('<div class="rfi-wz"><div class="rfi-wz-top"><b data-wt></b><div class="rfi-wz-bar"><i data-wp></i></div></div><form class="rfi-form" novalidate autocomplete="on" onsubmit="return false"><input class="rfi-hp" name="website" tabindex="-1" autocomplete="off"><div data-q></div></form></div>',
      { foot: foot, full: true, onClose: function () { if (busy) { toast('استنّى شوية، قاعد يتبعث…'); return false; } } });
    var el = sh.el, Q = $('[data-q]', el);

    function autoTitle() {
      if (F.cat === 'other') return F.title;
      if (F.cat === 'land') return 'أرض' + (F.area ? ' ' + num(+F.area, true) + ' م²' : '') + (F.deal === 'rent' ? ' للكراء' : ' للبيع') + (F.place ? ' في ' + F.place : '');
      var k = F.deal === 'rent' ? (F.unit === 'month' ? ' للكراء بالشهر' : ' للكراء') : ' للبيع';
      return 'منزل' + (F.rooms ? ' S+' + F.rooms : '') + k + (F.place ? ' في ' + F.place : '');
    }
    function units() { return F.cat === 'land' ? ['total', 'm2'] : F.deal === 'rent' ? ['night', 'week', 'month'] : ['total']; }
    function stepper(k, label, icon) {
      return '<div class="rfi-stp"><span>' + ic(icon, 22) + '</span><b>' + label + ' <small class="req">*</small></b><div><button type="button" data-st="' + k + '" data-d="-1">−</button><em data-sv="' + k + '">' + F[k] + '</em><button type="button" data-st="' + k + '" data-d="1">+</button></div></div>';
    }
    function bigChoice(key, opts) {
      return '<div class="rfi-big">' + opts.map(function (o) {
        return '<button type="button" data-pick="' + key + '" data-v="' + o[0] + '" class="' + (F[key] === o[0] ? 'on' : '') + '" style="--c:' + o[3] + '"><span>' + ic(o[2], 30) + '</span><div><b>' + o[1] + '</b><small>' + o[4] + '</small></div></button>';
      }).join('') + '</div>';
    }
    var VIEWS = {
      cat: function () { return ['شنوّة تحب تنشر؟', 'اختار نوع العقار', bigChoice('cat', [['house', 'منزل', 'home', '#0077b6', 'دار، شقة، فيلا، ستوديو'], ['land', 'أرض', 'land', '#2a9d8f', 'أرض للبناء ولا للفلاحة'], ['other', 'إعلان آخر', 'grid', '#e76f51', 'كرهبة، ريستو، محل، حاجة أخرى']])]; },
      deal: function () { return ['للكراء ولا للبيع؟', '', bigChoice('deal', [['rent', 'للكراء', 'key', '#0096c7', 'كراء صيفي ولا بالشهر'], ['sale', 'للبيع', 'tag', '#0077b6', 'بيع نهائي']])]; },
      size: function () {
        if (F.cat === 'land') return ['قداش مساحة الأرض؟', 'بالمتر المربع', '<div class="rfi-bigin"><input class="rfi-in" name="area" inputmode="numeric" maxlength="8" placeholder="500" value="' + esc(F.area) + '"><span>م²</span></div>'];
        return ['شنوّة فيها الدار؟', 'الخانات اللي فيها * إجبارية',
          '<span class="rfi-lab" style="margin-top:0">التقسيم <small class="req">*</small></span><div class="rfi-schips" data-s>' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" dir="ltr" data-v="' + n + '"' + (Math.min(F.rooms, 5) === n ? ' class="on"' : '') + '>S+' + n + (n === 5 ? '<small> و أكثر</small>' : '') + '</button>'; }).join('') + '</div>' +
          '<label class="rfi-lab">المساحة <small>(م²، اختياري)</small></label><input class="rfi-in" name="area" inputmode="numeric" maxlength="7" placeholder="120" value="' + esc(F.area) + '">'];
      },
      what: function () {
        F.titleTouched = true;
        return ['شنوّة تحب تعلن عليه؟', 'اكتب عنوان قصير و واضح',
          '<label class="rfi-lab" style="margin-top:0">العنوان <small class="req">*</small></label><input class="rfi-in" name="title" maxlength="80" placeholder="مثلاً: كرهبة Polo 2015، ريستو للكراء…" value="' + esc(F.title) + '">'];
      },
      price: function () {
        var us = units(); if (us.indexOf(F.unit) < 0) F.unit = us[0];
        return ['قدّاش السوم؟', 'بالدينار التونسي' + (F.cat === 'land' ? ' (إجباري)' : ''),
          '<div class="rfi-bigin"><input class="rfi-in" name="price" inputmode="numeric" placeholder="0" dir="ltr" value="' + (F.price !== '' ? num(+F.price, true) : '') + '"' + (F.nego ? ' disabled' : '') + '><span>د.ت</span></div>' +
          (us.length > 1 ? '<div class="rfi-seg" data-units style="margin-top:12px">' + us.map(function (u) { return '<button type="button" data-u="' + u + '"' + (u === F.unit ? ' class="on"' : '') + '>' + (UNITS[u] || 'السوم الكل') + '</button>'; }).join('') + '</div>' : '') +
          (F.cat !== 'land' ? '<button type="button" class="rfi-nego' + (F.nego ? ' on' : '') + '" data-nego>' + ic(F.nego ? 'check' : 'tag', 17) + ' السوم للنقاش</button>' : '')];
      },
      place: function () {
        var need = F.cat === 'land';
        return ['وين البلاصة؟', need ? 'حدّد الأرض على الخريطة (إجباري)' : 'الخريطة اختيارية أما تعاون الناس يلقاوها',
          '<label class="rfi-lab">الحومة / البلاصة <small>(اختياري)</small></label><input class="rfi-in" name="place" maxlength="60" placeholder="مثلاً: رفراف الشاطئ، قدّام الحمّام" value="' + esc(F.place) + '">' +
          '<span class="rfi-lab">' + ic('pin', 16) + ' على الخريطة ' + (need ? '<small class="req">*</small>' : '<small>(اختياري)</small>') + '</span>' +
          '<div class="rfi-map" data-map><div class="rfi-map-msg">' + ic('pin', 26) + '<br>اضغط باش تحل الخريطة</div></div>' +
          '<div class="rfi-maptools"><button type="button" data-gps>' + ic('pin', 16) + ' بلاصتي توا</button><span data-mapst>' + (F.lat != null ? '✓ تحدّدت' : 'اضغط على الخريطة باش تحط العلامة') + '</span></div>' +
          '<input class="rfi-in" name="maplink" dir="ltr" placeholder="ولا الصق رابط Google Maps هنا" style="margin-top:8px;font-size:14px!important">' +
          (F.cat === 'house' ? '<span class="rfi-lab">قداش بعيد على البحر؟ <small>(اختياري)</small></span><div class="rfi-seg" data-sea><button type="button" data-v="front"' + (F.sea === 'front' ? ' class="on"' : '') + '>على البحر</button><button type="button" data-v="near"' + (F.sea === 'near' ? ' class="on"' : '') + '>قريب</button><button type="button" data-v="far"' + (F.sea === 'far' ? ' class="on"' : '') + '>بعيد</button></div>' : '')];
      },
      extra: function () {
        var list = F.cat === 'land' ? FEATS_LAND : F.cat === 'house' ? FEATS_HOUSE : [];
        return ['زيد تفاصيل', 'اختياري، أما الإعلان الكامل يتباع/يتكرا أسرع',
          (list.length ? '<span class="rfi-lab">المميزات</span><div class="rfi-fchips" data-feats>' + list.map(function (f) { return '<button type="button"' + (F.feats.indexOf(f) >= 0 ? ' class="on"' : '') + '>' + esc(f) + '</button>'; }).join('') + '</div>' : '') +
          '<label class="rfi-lab">وصف</label><textarea class="rfi-in" name="desc" maxlength="1500" placeholder="' + (F.cat === 'other' ? 'احكي على الحاجة: الحالة، العام، الشروط…' : 'احكي على البلاصة: الحالة، شنوّة قريب، شروط الكراء…') + '">' + esc(F.desc) + '</textarea>'];
      },
      photos: function () {
        if (E) return ['تحب تبدّل التصاور؟', 'اختياري. كان تزيد تصاور جدد، يعوّضو القدام الكل. ما تزيد شي = يقعدو القدام.',
          '<input type="file" accept="image/*" multiple hidden data-file>' +
          '<button type="button" class="rfi-drop" data-pickf><span class="big">' + ic('camera', 26) + '</span>زيد تصاور جدد<small>حتى ' + MAX_PHOTOS + '</small></button><div class="rfi-thumbs" data-thumbs></div>'];
        return ['زيد التصاور', 'تصويرة وحدة على الأقل، حتى ' + MAX_PHOTOS + '. يتقلّبو وحدهم في الإعلان.',
          '<input type="file" accept="image/*" multiple hidden data-file>' +
          '<button type="button" class="rfi-drop" data-pickf><span class="big">' + ic('camera', 26) + '</span>زيد تصاور<small>التصاور يتصغّرو وحدهم باش يطلعو بالخف</small></button>' +
          '<div class="rfi-thumbs" data-thumbs></div>'];
      },
      contact: function () {
        return ['كيفاش يكلموك؟', 'النومرو يظهر في الإعلان',
          '<label class="rfi-lab">إسمك <small class="req">*</small></label><input class="rfi-in" name="name" maxlength="40" autocomplete="name" placeholder="محمد بن علي" value="' + esc(F.name) + '">' +
          '<div class="rfi-warn">⚠️ اكتب إسمك الحقيقي. الأسماء المزيفة ما تتقبلش و الإعلان يترفض.</div>' +
          '<label class="rfi-lab">نومرو التليفون <small class="req">*</small></label><input class="rfi-in" name="phone" type="tel" maxlength="20" autocomplete="tel" dir="ltr" placeholder="98 123 456" style="text-align:right" value="' + esc(F.phone) + '">' +
          '<label class="rfi-chk"><input type="checkbox" name="wa"' + (F.wa ? ' checked' : '') + '> ' + WA.replace('width="20" height="20"', 'width="18" height="18" style="color:#25d366"') + ' عندي واتساب على النومرو هذا</label>' +
          (E ? '' : '<label class="rfi-lab">إيميلك <span class="rfi-rec">⭐ مستحسن</span></label><input class="rfi-in" name="email" type="email" maxlength="100" autocomplete="email" dir="ltr" placeholder="you@gmail.com" style="text-align:right" value="' + esc(F.email) + '">' +
          '<div class="rfi-hint">' + ic('check', 15) + ' يوصلك إيميل كي يتنشر إعلانك، و فيه رابط باش تبدّلو ولا تفسخو من بعد. ما يظهرش للناس.</div>')];
      },
      review: function () {
        if (!F.titleTouched) F.title = autoTitle();
        var T = tagOf({ type: F.cat, deal: F.cat === 'land' ? 'sale' : F.deal });
        var p = { price: F.nego || F.price === '' ? null : +F.price, unit: F.unit, rooms: F.cat === 'house' ? F.rooms : 0, area: +F.area || 0, sea: F.sea, lat: F.lat };
        return [E ? 'راجع التبديل' : 'آخر خطوة: راجع إعلانك', 'تنجم تبدّل العنوان',
          (E && !A.fix ? '<div class="rfi-manage"><button type="button" data-act="sold">' + ic('check', 17) + ' ' + (F.deal === 'rent' ? 'تكرات' : 'تباعت') + '</button><button type="button" data-act="delete" class="del">' + ic('x', 17) + ' فسّخ إعلاني</button></div>' : '') +
          '<div class="rfi-prev"><div class="rfi-prev-i" style="--c:' + T.c + '">' + (F.photos[0] && F.photos[0].t ? '<img alt="" src="' + F.photos[0].t + '">' : (A.thumb ? '<img alt="" src="' + esc(A.thumb) + '">' : '')) +
          '<span class="rfi-tag">' + ic(T.ic, 14) + T.l + '</span><span class="rfi-price">' + priceTxt(p, true) + '</span></div>' +
          '<div class="rfi-body"><label class="rfi-lab" style="margin-top:0">عنوان الإعلان</label><input class="rfi-in" name="title" maxlength="80" value="' + esc(F.title) + '">' +
          '<div class="rfi-loc" style="margin-top:10px">' + ic('pin', 15) + esc(F.place) + '</div><div class="rfi-specs">' + specsHtml(p) + '</div></div></div>' +
          '<div class="rfi-note">' + ic('shield', 18) + '<div>' + (E ? (A.fix ? 'كي تبعث، إعلانك يرجع يظهر طول.' : 'التبديل يتراجع قبل ما يتطبّق.') : 'الإعلان يتراجع و يتنشر بين <b>24 و 48 ساعة</b>. الإعلانات الكاذبة تتفسخ.') + '</div></div>'];
      }
    };

    function save() {
      var f = $('form', el).elements;
      ['area', 'price'].forEach(function (k) { if (f[k] && !f[k].disabled) F[k] = f[k].value.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, ''); });
      ['place', 'desc', 'name', 'phone', 'email'].forEach(function (k) { if (f[k]) F[k] = f[k].value.trim(); });
      if (f.title) { if (f.title.value.trim() !== F.title) F.titleTouched = true; F.title = f.title.value.trim(); }
      if (f.wa) F.wa = f.wa.checked;
    }
    function bad(n, msg) { var e = $('form', el).elements[n]; if (e) { e.classList.remove('err'); void e.offsetWidth; e.classList.add('err'); e.focus && e.focus(); } toast(msg, false); return false; }
    function valid(k) {
      save();
      if (k === 'cat' && !F.cat) return toast('اختار شنوّة تحب تنشر', false), false;
      if (k === 'what' && F.title.length < 6) return bad('title', 'اكتب عنوان أطول شوية (6 حروف على الأقل)');
      if (k === 'deal' && !F.deal) return toast('اختار كراء ولا بيع', false), false;
      if (k === 'size') {
        if (F.cat === 'land') { if (!(+F.area > 0)) return bad('area', 'اكتب مساحة الأرض'); }
        else {
          if (F.rooms < 1) return toast('اختار التقسيم: S+1، S+2…', false), false;
        }
      }
      if (k === 'price' && !F.nego && !(+F.price > 0)) return bad('price', F.cat === 'land' ? 'السوم إجباري للأرض' : 'اكتب السوم ولا اختار «للنقاش»');
      if (k === 'place') {
        if (F.cat === 'land' && F.lat == null) return toast('حدّد الأرض على الخريطة 📍', false), false;
      }
      if (k === 'photos') {
        if (!F.photos.length && !E) return toast('زيد تصويرة وحدة على الأقل 📷', false), false;
        if (F.photos.some(function (p) { return !p.d; })) return toast('استنّى التصاور يكملو…'), false;
      }
      if (k === 'contact') {
        var letters = (F.name.match(/[A-Za-z؀-ۿ]/g) || []).length;
        if (letters < 3 || /[0-9@<>{}]/.test(F.name)) return bad('name', 'اكتب إسمك الحقيقي (حروف برك)');
        if (/(.)\1\1/.test(F.name.replace(/\s/g, '')) || /^(test\w*|abc\w*|admin|user|name|nom|xx+|aa+|qwe\w*|azer\w*|asd\w*|إسم|اسم|الاسم|إسمي|اسمي|فلان|فلتان|انا|أنا|لا|مجهول|شخص)$/i.test(F.name.trim())) return bad('name', 'الإسم هذا يبان مزيف. اكتب إسمك الحقيقي');
        var d = F.phone.replace(/[\s.\-()]/g, '');
        var ok = /^(\+216|00216)?[2-579]\d{7}$/.test(d) || /^(\+|00)[1-9]\d{7,14}$/.test(d);
        if (!ok) return bad('phone', 'نومرو التليفون موش صحيح (8 أرقام)');
        if (F.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(F.email)) return bad('email', 'الإيميل موش صحيح');
      }
      if (k === 'review' && F.title.length < 6) return bad('title', 'العنوان قصير برشا');
      return true;
    }

    function show(i) {
      var S2 = steps(); cur = Math.max(0, Math.min(i, S2.length - 1));
      var k = S2[cur], v = VIEWS[k]();
      $('[data-wt]', el).textContent = 'سؤال ' + (cur + 1) + ' من ' + S2.length;
      $('[data-wp]', el).style.width = Math.round((cur + 1) / S2.length * 100) + '%';
      Q.innerHTML = '<div class="rfi-step on">' + (E && A.fix ? '<div class="rfi-fixwhy">🛠 <b>المطلوب تصليحو:</b> ' + esc(A.fixWhy || 'راجع المعلومات') + '</div>' : '') + '<h3 class="rfi-qh">' + v[0] + '</h3>' + (v[1] ? '<p class="rfi-qs">' + v[1] + '</p>' : '') + v[2] + '</div>';
      $('[data-back]', el).style.visibility = cur === 0 ? 'hidden' : '';
      var last = k === 'review', auto = k === 'cat' || k === 'deal';
      $('[data-next]', el).innerHTML = last ? ic('check', 18) + (E ? ' ابعث التبديل' : ' انشر الإعلان') : (k === 'extra' && !F.feats.length && !F.desc ? 'تخطّى' : 'التالي');
      $('.rfi-scroll', el).scrollTop = 0;
      wire(k);
    }
    function wire(k) {
      $$('[data-pick]', Q).forEach(function (b) {
        b.onclick = function () {
          var key = b.getAttribute('data-pick'); F[key] = b.getAttribute('data-v');
          if (key === 'cat' && F.cat === 'land') F.deal = 'sale';
          $$('[data-pick]', Q).forEach(function (x) { x.classList.toggle('on', x === b); });
          setTimeout(function () { show(cur + 1); }, 220);
        };
      });
      $$('[data-st]', Q).forEach(function (b) {
        b.onclick = function () {
          var key = b.getAttribute('data-st'); F[key] = Math.max(0, Math.min(20, F[key] + (+b.getAttribute('data-d'))));
          $('[data-sv="' + key + '"]', Q).textContent = F[key];
        };
      });
      var f = $('form', el).elements;
      ['price', 'area'].forEach(function (n) {
        if (f[n]) f[n].addEventListener('input', function () { var v = this.value.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, ''); this.value = n === 'price' ? (v ? num(+v, true) : '') : v; });
      });
      var ng = $('[data-nego]', Q);
      if (ng) ng.onclick = function () { F.nego = !F.nego; ng.classList.toggle('on', F.nego); ng.innerHTML = ic(F.nego ? 'check' : 'tag', 17) + ' السوم للنقاش'; f.price.disabled = F.nego; if (F.nego) { f.price.value = ''; F.price = ''; f.price.classList.remove('err'); } else f.price.focus(); };
      $$('[data-s] button', Q).forEach(function (b) { b.onclick = function () { F.rooms = +b.getAttribute('data-v'); $$('[data-s] button', Q).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      $$('[data-units] button', Q).forEach(function (b) { b.onclick = function () { F.unit = b.getAttribute('data-u'); $$('[data-units] button', Q).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      $$('[data-sea] button', Q).forEach(function (b) { b.onclick = function () { F.sea = F.sea === b.getAttribute('data-v') ? '' : b.getAttribute('data-v'); $$('[data-sea] button', Q).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === F.sea); }); }; });
      $$('[data-feats] button', Q).forEach(function (b) {
        b.onclick = function () { var t = b.textContent, i = F.feats.indexOf(t); if (i >= 0) F.feats.splice(i, 1); else F.feats.push(t); b.classList.toggle('on', i < 0); $('[data-next]', el).textContent = 'التالي'; };
      });
      if (f.desc) f.desc.oninput = function () { $('[data-next]', el).textContent = 'التالي'; };
      $$('.rfi-in', Q).forEach(function (x) { x.addEventListener('input', function () { x.classList.remove('err'); }); });
      if (k === 'place') wireMap();
      if (k === 'photos') wirePhotos();
      $$('.rfi-manage button', Q).forEach(function (b) {
        b.onclick = function () {
          var act = b.getAttribute('data-act');
          if (!confirm(act === 'delete' ? 'تحب تفسخ الإعلان من الموقع؟' : 'نعلّمو الإعلان «' + b.textContent.trim() + '»؟')) return;
          send({ ad: A.id, key: E.key, action: act });
        };
      });
    }

    function wireMap() {
      var box = $('[data-map]', Q), st = $('[data-mapst]', Q), map, mk;
      function setPt(lat, lng, fly) {
        F.lat = Math.round(lat * 1e5) / 1e5; F.lng = Math.round(lng * 1e5) / 1e5;
        st.textContent = '✓ تحدّدت البلاصة'; st.className = 'ok';
        if (map) { if (mk) mk.setLatLng([F.lat, F.lng]); else mk = window.L.marker([F.lat, F.lng], { draggable: true }).addTo(map).on('dragend', function (e) { var p = e.target.getLatLng(); setPt(p.lat, p.lng); }); if (fly) map.setView([F.lat, F.lng], 17); }
      }
      function open() {
        if (map) return Promise.resolve();
        box.innerHTML = '<div class="rfi-map-msg">…</div>';
        return leaflet().then(function (L) {
          box.innerHTML = '';
          map = L.map(box, { zoomControl: true, attributionControl: true }).setView(F.lat != null ? [F.lat, F.lng] : RAFRAF, F.lat != null ? 17 : 14);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
          if (F.lat != null) setPt(F.lat, F.lng);
          map.on('click', function (e) { setPt(e.latlng.lat, e.latlng.lng); });
          setTimeout(function () { map.invalidateSize(); }, 200);
        }).catch(function () { box.innerHTML = '<div class="rfi-map-msg">ما نجمناش نحلّو الخريطة. الصق رابط Google Maps تحت.</div>'; });
      }
      box.onclick = function () { open(); };
      if (F.lat != null || F.cat === 'land') open();
      $('[data-gps]', Q).onclick = function () {
        if (!navigator.geolocation) return toast('التليفون ما يعطيش البلاصة', false);
        st.textContent = 'قاعد نلوّج…';
        navigator.geolocation.getCurrentPosition(function (p) { open().then(function () { setPt(p.coords.latitude, p.coords.longitude, true); }); },
          function () { st.textContent = 'ما عطاش البلاصة. اضغط على الخريطة.'; }, { enableHighAccuracy: true, timeout: 12000 });
      };
      $('form', el).elements.maplink.oninput = function () {
        var p = parseMapLink(this.value);
        if (p) open().then(function () { setPt(p[0], p[1], true); });
        else if (/goo\.gl|maps\.app/.test(this.value)) st.textContent = 'الرابط القصير ما يتقراش. حلّو و انسخ الرابط الطويل، ولا اضغط على الخريطة.';
      };
    }

    function wirePhotos() {
      var fileIn = $('[data-file]', Q);
      $('[data-pickf]', Q).onclick = function () { fileIn.click(); };
      function drawThumbs() {
        var w = $('[data-thumbs]', Q); if (!w) return;
        w.innerHTML = F.photos.map(function (p, i) {
          return '<div class="rfi-th' + (p.d ? '' : ' busy') + '">' + (p.d ? '<img alt="" src="' + p.d + '">' : '') + (i === 0 && p.d ? '<em>الواجهة</em>' : '') + '<button type="button" data-rm="' + i + '">' + ic('x', 14) + '</button></div>';
        }).join('');
        $$('[data-rm]', w).forEach(function (b) { b.onclick = function () { F.photos.splice(+b.getAttribute('data-rm'), 1); drawThumbs(); }; });
        var pk = $('[data-pickf]', Q); if (pk) pk.style.display = F.photos.length >= MAX_PHOTOS ? 'none' : '';
      }
      fileIn.onchange = function () {
        var files = Array.prototype.slice.call(fileIn.files).slice(0, MAX_PHOTOS - F.photos.length);
        fileIn.value = '';
        files.forEach(function (f) {
          var p = { d: '' }; F.photos.push(p);
          loadAny(f).then(function (im) {
            p.d = shrink(im, 1400, 0.74, 600000);
            p.t = shrink(im, 480, 0.55, 45000);
          }).catch(function () { F.photos.splice(F.photos.indexOf(p), 1); toast('تصويرة ما نجمناش نقراوها. جرّب وحدة أخرى، ولا اعمل منها screenshot و زيدها', false); }).then(drawThumbs);
        });
        drawThumbs();
      };
      drawThumbs();
    }

    $('[data-back]', el).onclick = function () { save(); show(cur - 1); };
    $('[data-next]', el).onclick = function () {
      var k = steps()[cur];
      if (!valid(k)) return;
      if (k !== 'review') return show(cur + 1);
      submit();
    };

    function build() {
      var d = { type: F.cat, deal: F.cat === 'land' ? 'sale' : F.deal, title: F.title.slice(0, 80), place: (F.place || 'رفراف').slice(0, 60), phone: F.phone.slice(0, 20), wa: F.wa, name: F.name.slice(0, 40) };
      if (!F.nego && +F.price > 0) { d.price = Math.min(+F.price, 99999999); d.unit = F.unit; }
      if (F.cat === 'house') { d.rooms = F.rooms; if (F.sea) d.sea = F.sea; }
      if (+F.area > 0) d.area = Math.min(+F.area, 9999999);
      if (F.lat != null) { d.lat = F.lat; d.lng = F.lng; }
      if (F.feats.length) d.feats = F.feats.slice(0, 12);
      if (F.desc) d.desc = F.desc.slice(0, 1500);
      return d;
    }

    function panel(html) {
      var sc = $('.rfi-scroll', el), p = $('.rfi-pan', sc);
      $('.rfi-wz', el).style.display = 'none';
      if (!p) { p = document.createElement('div'); p.className = 'rfi-pan'; sc.appendChild(p); }
      p.innerHTML = html; sc.scrollTop = 0; return p;
    }
    function unpanel() {
      var p = $('.rfi-pan', el); if (p) p.remove();
      $('.rfi-wz', el).style.display = ''; $('.rfi-actions', el).style.display = '';
    }
    // نثبتو نفس الشروط اللي في السيرفر قبل ما نبعثو، باش نقولو بالضبط شنوّة الغلطة و وين
    var LIM = 700000, TLIM = 60000;
    function check(d, photos) {
      var t = (d.title || '').length, ph = (d.phone || '').length;
      if (t < 6 || t > 80) return [F.cat === 'other' ? 'what' : 'review', 'title', t < 6 ? 'عنوان الإعلان قصير برشا (6 حروف على الأقل)' : 'عنوان الإعلان طويل برشا'];
      if (ph < 8 || ph > 20) return ['contact', 'phone', 'نومرو التليفون موش صحيح'];
      if ((d.name || '').length > 40) return ['contact', 'name', 'الإسم طويل برشا'];
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return ['contact', 'email', 'الإيميل موش صحيح'];
      if ((d.place || '').length > 60) return ['place', 'place', 'إسم البلاصة طويل برشا'];
      if (d.price != null && !(d.price >= 0 && d.price <= 99999999)) return ['price', 'price', 'السوم موش معقول'];
      if (d.area != null && !(d.area >= 0 && d.area <= 9999999)) return ['size', 'area', 'المساحة موش معقولة'];
      if ((d.desc || '').length > 1500) return ['extra', 'desc', 'الوصف طويل برشا'];
      if (F.cat === 'land' && d.lat == null) return ['place', 'maplink', 'حدّد الأرض على الخريطة'];
      if (photos) {
        if (!E && !photos.length) return ['photos', null, 'زيد تصويرة وحدة على الأقل'];
        for (var i = 0; i < photos.length; i++) if (!photos[i] || photos[i].length > LIM) return ['photos', null, 'التصويرة رقم ' + (i + 1) + ' كبيرة برشا. نحّيها و زيد وحدة أخرى'];
        if ((d.thumbs || []).some(function (x) { return !x || x.length > TLIM; })) return ['photos', null, 'وحدة من التصاور ما تقراتش مليح. نحّيها و زيدها من جديد'];
      }
      return null;
    }
    function goFix(c) {
      unpanel();
      var i = steps().indexOf(c[0]); show(i < 0 ? steps().length - 1 : i);
      var box = h('<div class="rfi-errbox">⚠️ ' + esc(c[2]) + '</div>'), st = $('.rfi-step', Q); st.insertBefore(box, st.querySelector('.rfi-qh'));
      if (c[1]) setTimeout(function () { bad(c[1], c[2]); }, 50); else toast(c[2], false);
    }
    function preflight(d, photos) {
      var c = check(d, photos); if (!c) return true;
      panel('<div class="rfi-done"><div class="ok" style="background:#f59e0b;animation:none">' + ic('x', 44) + '</div><h3>فما حاجة لازمها تتصلّح</h3><p>' + esc(c[2]) + '</p><button class="rfi-btn pri" style="margin-top:24px;width:100%" data-fixit>صلّحها توا</button></div>');
      $('.rfi-actions', el).style.display = 'none';
      $('[data-fixit]', el).onclick = function () { goFix(c); };
      return false;
    }
    function done(title, msg, extra) {
      var conf = '', cols = ['#00b4d8', '#0077b6', '#f4a261', '#2a9d8f', '#ffb703', '#ef476f'];
      for (var i = 0; i < 36; i++) conf += '<i style="left:' + (Math.random() * 100) + '%;background:' + cols[i % 6] + ';animation-delay:' + (Math.random() * .5) + 's"></i>';
      var sc = panel('<div class="rfi-done" style="position:relative"><div class="rfi-confetti">' + conf + '</div><div class="ok"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>' +
        '<h3>' + title + '</h3><p>' + msg + '</p>' + (extra || '') + '<button class="rfi-btn pri" style="margin-top:24px;width:100%" data-ok>باهي</button></div>');
      $('[data-ok]', sc).onclick = function () { sh.close(); };
      var pu = location.origin + location.pathname, cp = $('[data-copy]', sc), ns = $('[data-nshare]', sc);
      if (cp) cp.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(pu) : Promise.reject()).then(function () { toast('تنسخ الرابط ✓'); }, function () { prompt('انسخ الرابط:', pu); }); };
      if (ns) { if (navigator.share) ns.onclick = function () { navigator.share({ title: 'عقارات رفراف', text: 'ديار و أراضي للكراء و البيع في رفراف', url: pu }).catch(function () {}); }; else ns.remove(); }
    }
    function fail(e) {
      busy = false; console.error('[rf-immo]', e);
      var code = (e && (e.code || e.message)) || '', msg;
      if (code === 'permission-denied') msg = E ? 'الرابط هذا موش صالح للإعلان هذا، ولا الإعلان تبدّل. حلّ الرابط اللي في آخر إيميل.' : 'السيرفر رفض الإعلان، والمشكل موش منك: معلوماتك صحيحة. جرّب بعد شوية، ولا كلّمنا في contact@rafrafplage.tn.';
      else if (/resource-exhausted|too large|exceeds|size/i.test(code)) msg = 'التصاور كبار برشا. نحّي شوية تصاور ولا بدّلهم و عاود.';
      else if (/unavailable|network|offline|deadline|failed to fetch/i.test(code)) msg = 'الكونكسيون طاحت. ثبّت في الإنترنت و اضغط «عاود».';
      else msg = 'صار مشكل وقت البعث. اضغط «عاود».';
      var big = /resource-exhausted|too large|exceeds|size/i.test(code);
      panel('<div class="rfi-done"><div class="ok" style="background:#ef4444;animation:none">' + ic('x', 44) + '</div><h3>ما تبعثش 😕</h3><p>' + msg + '</p>' +
        '<div style="display:flex;gap:10px;margin-top:24px"><button class="rfi-btn pri" style="flex:1" data-retry>عاود</button><button class="rfi-btn sec" style="flex:1" data-back2>' + (big ? 'بدّل التصاور' : 'رجوع للفورم') + '</button></div>' +
        '<small style="display:block;margin-top:14px;color:#94a3b8;direction:ltr">' + esc(String(code).slice(0, 80)) + '</small></div>');
      $('[data-retry]', el).onclick = function () { submit(); };
      $('[data-back2]', el).onclick = function () { if (big) goFix(['photos', null, 'نحّي شوية تصاور ولا بدّلهم']); else { unpanel(); show(steps().length - 1); } };
    }
    function sending(msg) {
      busy = true;
      panel('<div class="rfi-done"><div class="ok" style="background:linear-gradient(135deg,#00b4d8,#0077b6);animation:none">' + ic('camera', 40) + '</div><h3>' + msg + '</h3><p>ما تسكّرش الصفحة</p><div class="rfi-prog"><i></i></div></div>');
      $('.rfi-actions', el).style.display = 'none';
    }
    function send(payload) {
      sending('قاعد نبعثو…');
      api.edit(payload).then(function (id) {
        busy = false; notify('edit', id);
        done({ edit: 'وصلنا التبديل ✓', so
