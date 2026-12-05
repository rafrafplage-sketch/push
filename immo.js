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
  var PAGE = 24;            // عدد الإعلانات في كل تحميل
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
  var FEATS_HOUSE = ['مكيّف', 'واي فاي', 'مفروش', 'باركينغ', 'فيستا على البحر', 'جنينة', 'تيراس', 'ماء سخون', 'آلة غسيل', 'شواية'];
  var FEATS_LAND = ['رسم عقاري', 'فيها ضو و ماء', 'صالحة للبناء', 'على الطريق', 'فيها شجر'];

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
    sort: '<path d="M3 6h18M6 12h12M10 18h4"/>'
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
      edit: function (data) {
        return ready().then(function () {
          var ref = F.doc(F.collection(db, 'edits'));
          data.created = F.serverTimestamp();
          return F.setDoc(ref, data).then(function () { return ref.id; });
        });
      },
      status: function (id) {
        return ready().then(function () { return F.getDoc(F.doc(db, 'ads', id)); }).then(function (s) {
          if (s.exists()) return s.data().sold ? 'sold' : 'live';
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
  var canWebp = (function () { try { var c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').indexOf('data:image/webp') === 0; } catch (e) { return false; } })();
  function shrink(im, max, q, limit) {
    var w = im.naturalWidth, hh = im.naturalHeight, d, tries = 0;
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
.rfi-hint{display:flex;gap:6px;align-items:flex-start;margin-top:8px;font-size:13px;color:#15803d}.rfi-manage{display:flex;gap:8px;margin-top:14px}.rfi-manage button{flex:1;display:inline-flex!important;align-items:center;justify-content:center;gap:6px;padding:12px!important;border-radius:14px!important;font-weight:800;font-size:14px;background:#f1f5f9!important;color:#334155!important}.rfi-manage button.del{background:#fee2e2!important;color:#b91c1c!important}.rfi-ebtn{display:inline-flex!important;align-items:center;gap:4px;font-size:12px;font-weight:800;padding:4px 10px!important;border-radius:99px!important;background:#e0f2fe!important;color:#075985!important;margin-inline-start:auto}.rfi-hp{position:absolute!important;left:-9999px!important;height:1px;width:1px;opacity:0}\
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
.rfi-toast{pointer-events:none;position:fixed;bottom:24px;left:50%;transform:translate(-50%,30px);opacity:0;background:#0b2239;color:#fff;padding:12px 18px;border-radius:14px;font-weight:700;font-size:14px;transition:all .3s;z-index:2147483600;box-shadow:0 12px 30px -10px rgba(0,0,0,.5);max-width:90vw;text-align:center}\
.rfi-toast.on{transform:translate(-50%,0);opacity:1}.rfi-toast.bad{background:#b91c1c}\
@media(max-width:520px){.rfi-hero{border-radius:0 0 30px 30px;padding:28px 18px 92px}.rfi-grid{grid-template-columns:1fr;gap:16px}.rfi-panel{margin:-64px 10px 0}.rfi-thumbs{grid-template-columns:repeat(3,1fr)}}\
@media(prefers-reduced-motion:reduce){.rfi *,.rfi-layer *{animation:none!important;transition:none!important}}";

  /* ---------------- الحالة ---------------- */
  var S = { items: [], next: null, loading: false, type: 'all', q: '', sort: 'new', sea: false, done: false };
  var root;

  function heroWaves() {
    var path = 'M0 40 C 150 80 350 0 500 40 C 650 80 850 0 1000 40 C 1150 80 1350 0 1500 40 C 1650 80 1850 0 2000 40 V120 H0 Z';
    return '<div class="rfi-waves"><svg viewBox="0 0 2000 120" preserveAspectRatio="none"><path d="' + path + '" fill="rgba(255,255,255,.18)"/></svg><svg viewBox="0 0 2000 120" preserveAspectRatio="none"><path d="' + path + '" fill="rgba(255,255,255,.12)"/></svg></div>';
  }

  function render() {
    var chips = '<button class="rfi-chip on" data-t="all" style="--c:#0b2239">' + ic('grid', 16) + ' الكل <em data-n="all">0</em></button>';
    Object.keys(TYPES).forEach(function (k) {
      chips += '<button class="rfi-chip" data-t="' + k + '" style="--c:' + TYPES[k].c + '">' + ic(TYPES[k].ic, 16) + ' ' + TYPES[k].l + ' <em data-n="' + k + '">0</em></button>';
    });
    root.innerHTML =
      '<section class="rfi-hero">' +
        '<span class="rfi-pill"><i></i> إعلانات جديدة كل يوم</span>' +
        '<h1>عقارات رفراف</h1>' +
        '<p>كراء صيفي على البحر، كراء بالشهر، ديار و أراضي للبيع في رفراف. انشر إعلانك بلاش في دقيقة.</p>' +
        '<button class="rfi-cta" data-post>' + ic('plus', 18) + ' انشر إعلانك مجاناً</button>' +
        '<div class="rfi-hstats"><div><b data-n="total">—</b>إعلان منشور</div><div><b data-n="summer2">—</b>كراء صيفي</div><div><b data-n="sale">—</b>للبيع</div></div>' +
        '<div class="rfi-col" data-col></div>' + heroWaves() +
      '</section>' +
      '<div class="rfi-panel">' +
        '<label class="rfi-search">' + ic('search', 20) + '<input type="search" placeholder="لوّج: فيلا، أرض، قريب من الشط…" enterkeyhint="search"></label>' +
        '<div class="rfi-chips">' + chips + '</div>' +
      '</div>' +
      '<div class="rfi-bar"><h2>الإعلانات <span data-count></span></h2>' +
        '<div style="display:flex;gap:8px;align-items:center">' +
          '<button class="rfi-tog" data-sea>' + ic('wave', 16) + ' قريب من البحر</button>' +
          '<label class="rfi-sel">' + ic('sort', 16) + '<select data-sort><option value="new">الأحدث</option><option value="low">الأرخص</option><option value="high">الأغلى</option></select></label>' +
        '</div></div>' +
      '<div class="rfi-grid" data-grid></div>' +
      '<div data-morewrap></div>' +
      '<div data-mine></div>' +
      '<div class="rfi-trust">' + ic('shield', 18) + ' كل إعلان يتراجع قبل ما يتنشر. ما تبعث حتى فلوس قبل ما تشوف البلاصة بعينيك.</div>';

    var fab = h('<button class="rfi-fab" data-post>' + ic('plus', 20) + ' انشر إعلان</button>');
    layer().appendChild(fab);

    $$('[data-post]', root).concat([fab]).forEach(function (b) { b.onclick = openForm; });
    $$('.rfi-chip', root).forEach(function (b) {
      b.onclick = function () {
        $$('.rfi-chip', root).forEach(function (x) { x.classList.toggle('on', x === b); });
        S.type = b.getAttribute('data-t'); draw();
      };
    });
    var inp = $('.rfi-search input', root), tm;
    inp.oninput = function () { clearTimeout(tm); tm = setTimeout(function () { S.q = inp.value.trim(); draw(); }, 200); };
    $('[data-sort]', root).onchange = function () { S.sort = this.value; draw(); };
    $('[data-sea]', root).onclick = function () { S.sea = !S.sea; this.classList.toggle('on', S.sea); draw(); };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { fab.classList.toggle('on', !e[0].isIntersecting); }).observe($('.rfi-cta', root));
    }
    skeleton();
    renderMine();
  }

  function skeleton() {
    var g = $('[data-grid]', root), s = '';
    for (var i = 0; i < 6; i++) s += '<div class="rfi-sk"><div style="aspect-ratio:4/3"></div><div style="height:18px;margin:16px;border-radius:8px;width:70%"></div><div style="height:14px;margin:0 16px 18px;border-radius:8px;width:45%"></div></div>';
    g.innerHTML = s;
  }

  function counts() {
    var c = { all: 0, summer: 0, yearly: 0, house: 0, land: 0 };
    S.items.forEach(function (a) { if (!a.sold) { c.all++; c[a.type] = (c[a.type] || 0) + 1; } });
    Object.keys(c).forEach(function (k) { var e = $('[data-n="' + k + '"]', root); if (e) e.textContent = c[k]; });
    var more = S.next ? '+' : '';
    $('[data-n="total"]', root).textContent = c.all + more;
    $('[data-n="summer2"]', root).textContent = c.summer + more;
    $('[data-n="sale"]', root).textContent = (c.house + c.land) + more;
  }

  function filtered() {
    var q = S.q.toLowerCase();
    var list = S.items.filter(function (a) {
      if (S.type !== 'all' && a.type !== S.type) return false;
      if (S.sea && !(a.sea === 'front' || a.sea === 'near')) return false;
      if (q) {
        var t = [a.title, a.place, a.desc, (TYPES[a.type] || {}).l, (a.feats || []).join(' ')].join(' ').toLowerCase();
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

  function cardHtml(a, i) {
    var T = TYPES[a.type] || TYPES.house;
    var specs = '';
    if (a.rooms) specs += '<span class="rfi-spec">' + ic('bed', 15) + a.rooms + ' بيوت</span>';
    if (a.area) specs += '<span class="rfi-spec">' + ic('area', 15) + num(a.area) + ' م²</span>';
    if (a.sea && a.sea !== 'far') specs += '<span class="rfi-spec sea">' + ic('wave', 15) + SEA[a.sea] + '</span>';
    specs += '<span class="rfi-time">' + ago(a.approvedAt || a.created) + '</span>';
    return '<button class="rfi-card" data-id="' + esc(a.id) + '" style="--c:' + T.c + ';animation-delay:' + Math.min(i, 8) * 50 + 'ms">' +
      '<div class="rfi-img">' + (a.thumb ? '<img loading="lazy" alt="" src="' + esc(a.thumb) + '">' : '') +
        '<span class="rfi-tag">' + ic(T.ic, 14) + T.l + '</span>' +
        (a.featured && !a.sold ? '<span class="rfi-feat">' + ic('star', 12) + ' مميّز</span>' : '') +
        '<span class="rfi-price">' + priceTxt(a, true) + '</span>' +
        (a.nPhotos > 1 ? '<span class="rfi-nph">' + ic('camera', 13) + a.nPhotos + '</span>' : '') +
        (a.sold ? '<div class="rfi-sold"><span>' + (a.type === 'summer' || a.type === 'yearly' ? 'تكرات' : 'تباعت') + '</span></div>' : '') +
      '</div>' +
      '<div class="rfi-body"><h3>' + esc(a.title) + '</h3>' +
        '<div class="rfi-loc">' + ic('pin', 15) + esc(a.place || 'رفراف') + '</div>' +
        '<div class="rfi-specs">' + specs + '</div></div></button>';
  }

  function draw() {
    var g = $('[data-grid]', root), list = filtered();
    $('[data-count]', root).textContent = '(' + list.length + ')';
    if (!list.length) {
      g.innerHTML = '<div class="rfi-empty"><div class="ill">' + ic(S.items.length ? 'search' : 'home', 38) + '</div><b>' +
        (S.items.length ? 'ما لقينا حتى إعلان' : 'مازال ما فماش إعلانات') + '</b>' +
        (S.items.length ? 'بدّل البحث ولا النوع' : 'كون أول واحد ينشر إعلانو في رفراف 🌊') + '</div>';
    } else g.innerHTML = list.map(cardHtml).join('');
    $$('.rfi-card', g).forEach(function (c) { c.onclick = function () { openAd(c.getAttribute('data-id')); }; });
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
      S.items = S.items.concat(r.items); S.next = r.next; S.loading = false; S.done = true; draw();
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
    var ov = h('<div class="rfi-ov"><div class="rfi-sheet" role="dialog" aria-modal="true">' + (opts.grab ? '<i class="rfi-grab"></i>' : '') +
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

  /* ---------------- تفاصيل الإعلان ---------------- */
  function openAd(id) {
    var a = S.items.filter(function (x) { return x.id === id; })[0];
    if (a) return showAd(a);
    api.get(id).then(function (r) { if (r) showAd(r); else toast('الإعلان هذا ما عادش موجود', false); });
  }

  function showAd(a) {
    var T = TYPES[a.type] || TYPES.house;
    var facts = '<div class="rfi-fact">' + ic(T.ic, 20) + '<small>النوع</small><b>' + T.l + '</b></div>';
    if (a.rooms) facts += '<div class="rfi-fact">' + ic('bed', 20) + '<small>البيوت</small><b>' + a.rooms + '</b></div>';
    if (a.area) facts += '<div class="rfi-fact">' + ic('area', 20) + '<small>المساحة</small><b>' + num(a.area) + ' م²</b></div>';
    if (a.sea) facts += '<div class="rfi-fact">' + ic('wave', 20) + '<small>البحر</small><b>' + SEA[a.sea] + '</b></div>';
    var feats = (a.feats || []).map(function (f) { return '<span>' + ic('check', 15) + esc(f) + '</span>'; }).join('');
    var name = a.name || 'صاحب الإعلان';
    var foot = '<div class="rfi-actions">' +
      (a.wa !== false ? '<a class="rfi-btn wa" target="_blank" rel="noopener" href="https://wa.me/' + waNum(a.phone) + '?text=' + encodeURIComponent('سلام، شفت إعلانك في رفراف بلاج: ' + a.title) + '">' + WA + ' واتساب</a>' : '') +
      '<a class="rfi-btn call" href="tel:' + esc(telNum(a.phone)) + '">' + ic('phone', 19) + ' اتصل</a>' +
      '<button class="rfi-btn ghost" data-share aria-label="شارك">' + ic('share', 20) + '</button></div>';
    var n = Math.max(1, a.nPhotos || 1), dots = '';
    for (var i = 0; i < n; i++) dots += '<i' + (i ? '' : ' class="on"') + '></i>';
    var html =
      '<div class="rfi-gal"><div class="rfi-track">' + (a.thumb ? '<img alt="" src="' + esc(a.thumb) + '">' : '<div style="flex:none;width:100%;display:grid;place-items:center;color:#fff">' + ic(T.ic, 60) + '</div>') + '</div>' +
        (n > 1 ? '<button class="rfi-gnav r" data-d="-1">' + ic('right', 20) + '</button><button class="rfi-gnav l" data-d="1">' + ic('left', 20) + '</button><div class="rfi-dots">' + dots + '</div><span class="rfi-cnt" dir="ltr">1 / ' + n + '</span>' : '') +
        (a.sold ? '<div class="rfi-sold"><span>' + (a.type === 'summer' || a.type === 'yearly' ? 'تكرات' : 'تباعت') + '</span></div>' : '') +
      '</div>' +
      '<div class="rfi-det">' +
        '<span class="rfi-tag" style="position:static;--c:' + T.c + ';background:color-mix(in srgb,' + T.c + ' 12%,#fff)">' + ic(T.ic, 14) + T.l + '</span>' +
        '<h2>' + esc(a.title) + '</h2>' +
        '<div class="rfi-loc">' + ic('pin', 16) + esc(a.place || 'رفراف') + ' · ' + ic('clock', 14) + ' ' + ago(a.approvedAt || a.created) + '</div>' +
        '<div class="rfi-dprice">' + priceTxt(a, true) + '</div>' +
        '<div class="rfi-facts">' + facts + '</div>' +
        (feats ? '<div class="rfi-sec">المميزات</div><div class="rfi-fl">' + feats + '</div>' : '') +
        (a.desc ? '<div class="rfi-sec">التفاصيل</div><p class="rfi-desc">' + esc(a.desc) + '</p>' : '') +
        '<div class="rfi-owner"><div class="rfi-av">' + esc(name.trim().charAt(0) || '؟') + '</div><div><b>' + esc(name) + '</b><small dir="ltr" style="text-align:right">' + esc(a.phone) + '</small></div></div>' +
      '</div>';
    var hash = location.pathname + location.search + '#ad-' + a.id;
    var sh = sheet(html, { foot: foot, grab: true, hash: hash, onClose: function () { if (location.hash.indexOf('#ad-') === 0) try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} } });
    var el = sh.el, track = $('.rfi-track', el);
    $('[data-share]', el).onclick = function () {
      var url = location.origin + location.pathname + '#ad-' + a.id;
      if (navigator.share) navigator.share({ title: a.title, text: a.title + ' — ' + priceTxt(a).replace(/<[^>]+>/g, ''), url: url }).catch(function () {});
      else { try { navigator.clipboard.writeText(url); toast('تنسخ الرابط ✓'); } catch (e) { prompt('انسخ الرابط', url); } }
    };
    if (n > 1) {
      $$('.rfi-gnav', el).forEach(function (b) { b.onclick = function () { track.scrollBy({ left: -(+b.getAttribute('data-d')) * track.clientWidth, behavior: 'smooth' }); }; });
      track.addEventListener('scroll', function () {
        var k = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
        $$('.rfi-dots i', el).forEach(function (d, j) { d.classList.toggle('on', j === k); });
        var c = $('.rfi-cnt', el); if (c) c.textContent = (k + 1) + ' / ' + n;
      }, { passive: true });
    }
    if (a.nPhotos) api.photos(a.id).then(function (ph) {
      if (!ph.length) return;
      track.innerHTML = ph.map(function (d) { return '<img alt="" src="' + esc(d) + '">'; }).join('');
    }).catch(function () {});
  }

  /* ---------------- فورم النشر ---------------- */
  function openForm(E) {
    if (!(E && E.ad)) E = null;
    var today = new Date().toISOString().slice(0, 10), lim = store('rfi_lim') || {};
    if (!E && lim.d === today && lim.n >= DAILY_LIMIT) return toast('وصلت للحد: ' + DAILY_LIMIT + ' إعلانات في النهار. عاود غدوة 🙏', false);

    var F = { type: '', unit: E ? E.ad.unit || '' : '', feats: E ? (E.ad.feats || []).slice() : [], photos: [], wa: true, sea: E ? E.ad.sea || '' : '' };
    var types = Object.keys(TYPES).map(function (k) {
      return '<button type="button" class="rfi-type" data-type="' + k + '" style="--c:' + TYPES[k].c + '"><span>' + ic(TYPES[k].ic, 20) + '</span>' + TYPES[k].l + '</button>';
    }).join('');
    var html =
      '<div class="rfi-fh"><h3>' + (E ? 'بدّل إعلانك' : 'انشر إعلانك') + '</h3><p>' + (E ? 'التبديل يتراجع قبل ما يظهر في الموقع.' : 'بلاش، و يتنشر بعد المراجعة.') + '</p><div class="rfi-steps"><i class="on"></i><i></i><i></i></div></div>' +
      '<form class="rfi-form" novalidate autocomplete="on">' +
        '<input class="rfi-hp" name="website" tabindex="-1" autocomplete="off">' +
        '<div class="rfi-step on" data-s="0">' +
          (E ? '<div class="rfi-manage"><button type="button" data-act="sold">' + ic('check', 17) + ' ' + (E.ad.type === 'summer' || E.ad.type === 'yearly' ? 'تكرات' : 'تباعت') + '</button><button type="button" data-act="delete" class="del">' + ic('x', 17) + ' فسّخ إعلاني</button></div>' : '') +
          '<span class="rfi-lab">شنوّة تحب تنشر؟</span><div class="rfi-types">' + types + '</div>' +
          '<label class="rfi-lab">عنوان الإعلان</label><input class="rfi-in" name="title" maxlength="80" placeholder="مثلاً: دار على البحر 3 بيوت مع تيراس">' +
          '<label class="rfi-lab">السوم <small>(بالدينار، فرّغو كان للنقاش)</small></label>' +
          '<div class="rfi-row"><input class="rfi-in" name="price" inputmode="numeric" placeholder="0" dir="ltr" style="text-align:right"><div class="rfi-seg" data-units style="flex:1.3"></div></div>' +
        '</div>' +
        '<div class="rfi-step" data-s="1">' +
          '<label class="rfi-lab">البلاصة</label><input class="rfi-in" name="place" maxlength="60" placeholder="مثلاً: رفراف الشاطئ، قدّام الحمّام">' +
          '<span class="rfi-lab">قداش بعيد على البحر؟</span><div class="rfi-seg" data-sea><button type="button" data-v="front">على البحر</button><button type="button" data-v="near">قريب</button><button type="button" data-v="far">بعيد</button></div>' +
          '<div class="rfi-row"><div data-roomsw><label class="rfi-lab">عدد البيوت</label><input class="rfi-in" name="rooms" inputmode="numeric" maxlength="2" placeholder="3"></div>' +
          '<div><label class="rfi-lab">المساحة <small>م²</small></label><input class="rfi-in" name="area" inputmode="numeric" maxlength="7" placeholder="120"></div></div>' +
          '<span class="rfi-lab">المميزات</span><div class="rfi-fchips" data-feats></div>' +
          '<label class="rfi-lab">وصف <small>(اختياري)</small></label><textarea class="rfi-in" name="desc" maxlength="1500" placeholder="احكي على البلاصة: الحالة، شنوّة قريب، شروط الكراء…"></textarea>' +
        '</div>' +
        '<div class="rfi-step" data-s="2">' +
          '<div data-photos' + (E ? ' hidden' : '') + '><span class="rfi-lab">التصاور <small>(حتى ' + MAX_PHOTOS + '، الأولى هي الواجهة)</small></span>' +
          '<input type="file" accept="image/*" multiple hidden data-file>' +
          '<button type="button" class="rfi-drop" data-pick><span class="big">' + ic('camera', 26) + '</span>زيد تصاور<small>التصاور يتصغّرو وحدهم باش يطلعو بالخف</small></button>' +
          '<div class="rfi-thumbs" data-thumbs></div></div>' +
          '<div class="rfi-row"><div><label class="rfi-lab">إسمك</label><input class="rfi-in" name="name" maxlength="40" autocomplete="given-name" placeholder="محمد"></div>' +
          '<div><label class="rfi-lab">نومرو التليفون</label><input class="rfi-in" name="phone" type="tel" maxlength="20" autocomplete="tel" dir="ltr" placeholder="98 123 456" style="text-align:right"></div></div>' +
          '<label class="rfi-chk"><input type="checkbox" name="wa" checked> ' + WA.replace('width="20" height="20"', 'width="18" height="18" style="color:#25d366"') + ' عندي واتساب على النومرو هذا</label>' +
          (E ? '' : '<label class="rfi-lab">إيميلك <small>(اختياري، ما يظهرش للناس)</small></label><input class="rfi-in" name="email" type="email" maxlength="100" autocomplete="email" dir="ltr" placeholder="you@gmail.com" style="text-align:right">' +
          '<div class="rfi-hint">' + ic('check', 15) + ' يوصلك إيميل كي يتنشر إعلانك، و فيه رابط خاص باش تبدّلو ولا تفسخو وقتلي تحب.</div>') +
          '<div class="rfi-note">' + ic('shield', 18) + '<div>النومرو يظهر في الإعلان باش الناس تكلمك. الإعلان يتراجع قبل النشر، و الإعلانات الكاذبة تتفسخ.</div></div>' +
        '</div>' +
      '</form>';
    var foot = '<div class="rfi-actions"><button class="rfi-btn sec" data-back hidden>رجوع</button><button class="rfi-btn pri" data-next>التالي</button></div>';
    var busy = false;
    var sh = sheet(html, { foot: foot, onClose: function () { if (busy) { toast('استنّى شوية، الإعلان قاعد يتبعث…'); return false; } } });
    var el = sh.el, form = $('form', el), step = 0;
    function inp(n) { return form.elements[n]; }
    if (E) {
      var A = E.ad;
      ['title', 'place', 'desc', 'name', 'phone'].forEach(function (k) { if (A[k] != null) inp(k).value = A[k]; });
      if (A.price != null) inp('price').value = num(A.price, true);
      if (A.rooms) inp('rooms').value = A.rooms;
      if (A.area) inp('area').value = A.area;
      inp('wa').checked = A.wa !== false;
      $$('[data-sea] button', el).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === F.sea); });
      $$('.rfi-manage button', el).forEach(function (b) {
        b.onclick = function () {
          var act = b.getAttribute('data-act');
          if (!confirm(act === 'delete' ? 'تحب تفسخ الإعلان من الموقع؟' : 'نعلّمو الإعلان «' + b.textContent.trim() + '»؟')) return;
          send({ ad: A.id, key: E.key, action: act });
        };
      });
    }

    function setType(t) {
      F.type = t;
      $$('.rfi-type', el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-type') === t); });
      var us = TYPES[t].units; if (us.indexOf(F.unit) < 0) F.unit = us[0];
      var seg = $('[data-units]', el);
      seg.innerHTML = us.map(function (u) { return '<button type="button" data-u="' + u + '"' + (u === F.unit ? ' class="on"' : '') + '>' + (UNITS[u] || 'الكل') + '</button>'; }).join('');
      $$('button', seg).forEach(function (b) { b.onclick = function () { F.unit = b.getAttribute('data-u'); $$('button', seg).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
      $('[data-roomsw]', el).style.display = t === 'land' ? 'none' : '';
      var list = t === 'land' ? FEATS_LAND : FEATS_HOUSE;
      F.feats = F.feats.filter(function (f) { return list.indexOf(f) >= 0; });
      $('[data-feats]', el).innerHTML = list.map(function (f) { return '<button type="button"' + (F.feats.indexOf(f) >= 0 ? ' class="on"' : '') + '>' + esc(f) + '</button>'; }).join('');
      $$('[data-feats] button', el).forEach(function (b) {
        b.onclick = function () {
          var f = b.textContent, i = F.feats.indexOf(f);
          if (i >= 0) F.feats.splice(i, 1); else F.feats.push(f);
          b.classList.toggle('on', i < 0);
        };
      });
    }
    $$('.rfi-type', el).forEach(function (b) { b.onclick = function () { setType(b.getAttribute('data-type')); }; });
    $$('[data-sea] button', el).forEach(function (b) {
      b.onclick = function () { F.sea = F.sea === b.getAttribute('data-v') ? '' : b.getAttribute('data-v'); $$('[data-sea] button', el).forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === F.sea); }); };
    });
    ['price', 'rooms', 'area'].forEach(function (n) {
      inp(n).addEventListener('input', function () { var v = this.value.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, ''); this.value = n === 'price' ? (v ? num(+v, true) : '') : v; });
    });

    // التصاور
    var fileIn = $('[data-file]', el);
    $('[data-pick]', el).onclick = function () { fileIn.click(); };
    function drawThumbs() {
      var w = $('[data-thumbs]', el);
      w.innerHTML = F.photos.map(function (p, i) {
        return '<div class="rfi-th' + (p.d ? '' : ' busy') + '">' + (p.d ? '<img alt="" src="' + p.d + '">' : '') + (i === 0 && p.d ? '<em>الواجهة</em>' : '') + '<button type="button" data-rm="' + i + '">' + ic('x', 14) + '</button></div>';
      }).join('');
      $$('[data-rm]', w).forEach(function (b) { b.onclick = function () { F.photos.splice(+b.getAttribute('data-rm'), 1); drawThumbs(); }; });
      $('[data-pick]', el).style.display = F.photos.length >= MAX_PHOTOS ? 'none' : '';
    }
    fileIn.onchange = function () {
      var files = Array.prototype.slice.call(fileIn.files).slice(0, MAX_PHOTOS - F.photos.length);
      fileIn.value = '';
      files.forEach(function (f) {
        var p = { d: '' }; F.photos.push(p);
        loadImg(f).then(function (im) {
          p.d = shrink(im, 1400, 0.74, 600000);
          p.t = shrink(im, 560, 0.62, 90000);
        }).catch(function () { F.photos.splice(F.photos.indexOf(p), 1); toast('تصويرة ما نجمناش نقراوها', false); }).then(drawThumbs);
      });
      drawThumbs();
    };

    function bad(n, msg) { var e = inp(n); if (e) { e.classList.remove('err'); void e.offsetWidth; e.classList.add('err'); e.focus(); } toast(msg, false); return false; }
    function valid(s) {
      if (s === 0) {
        if (!F.type) { toast('اختار نوع الإعلان', false); return false; }
        if (inp('title').value.trim().length < 6) return bad('title', 'اكتب عنوان أوضح (6 حروف على الأقل)');
      }
      if (s === 1) { if (inp('place').value.trim().length < 2) return bad('place', 'وين البلاصة؟'); }
      if (s === 2) {
        if (!E && !F.photos.length) { toast('زيد تصويرة وحدة على الأقل 📷', false); return false; }
        if (F.photos.some(function (p) { return !p.d; })) { toast('استنّى التصاور يكملو…'); return false; }
        if (inp('phone').value.replace(/\D/g, '').length < 8) return bad('phone', 'نومرو التليفون موش صحيح');
        if (inp('email') && inp('email').value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp('email').value.trim())) return bad('email', 'الإيميل موش صحيح');
      }
      return true;
    }
    function go(s) {
      step = s;
      $$('.rfi-step', el).forEach(function (x) { x.classList.toggle('on', +x.getAttribute('data-s') === s); });
      $$('.rfi-steps i', el).forEach(function (x, i) { x.classList.toggle('on', i <= s); });
      $('[data-back]', el).hidden = s === 0;
      $('[data-next]', el).innerHTML = s === 2 ? ic('check', 18) + (E ? ' ابعث التبديل' : ' انشر الإعلان') : 'التالي';
      $('.rfi-scroll', el).scrollTop = 0;
    }
    $('[data-back]', el).onclick = function () { go(step - 1); };
    $('[data-next]', el).onclick = function () {
      if (!valid(step)) return;
      if (step < 2) return go(step + 1);
      submit();
    };

    function send(payload) {
      busy = true;
      var sc = $('.rfi-scroll', el);
      sc.innerHTML = '<div class="rfi-done"><div class="ok" style="background:linear-gradient(135deg,#00b4d8,#0077b6);animation:none">' + ic('clock', 40) + '</div><h3>قاعد نبعثو…</h3></div>';
      $('.rfi-actions', el).style.display = 'none';
      api.edit(payload).then(function (id) {
        busy = false; notify('edit', id);
        var msg = { edit: 'وصلنا التبديل ✓', sold: 'وصلنا الطلب ✓', 'delete': 'وصلنا طلب الحذف ✓' }[payload.action];
        sc.innerHTML = '<div class="rfi-done"><div class="ok"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div><h3>' + msg + '</h3><p>يتطبّق في الموقع بعد المراجعة، عادة في نفس النهار.</p><button class="rfi-btn pri" style="margin-top:24px;width:100%" data-ok>باهي</button></div>';
        $('[data-ok]', sc).onclick = function () { sh.close(); };
      }).catch(function (e) {
        busy = false; console.error('[rf-immo]', e);
        sc.innerHTML = '<div class="rfi-done"><div class="ok" style="background:#ef4444;animation:none">' + ic('x', 44) + '</div><h3>ما تبعثش 😕</h3><p>' + (e && e.code === 'permission-denied' ? 'الرابط هذا موش صالح للإعلان هذا.' : 'ثبّت في الكونكسيون وعاود.') + '</p><button class="rfi-btn pri" style="margin-top:24px;width:100%" data-ok>سكّر</button></div>';
        $('[data-ok]', sc).onclick = function () { sh.close(); };
      });
    }

    function submit() {
      if (inp('website').value) { sh.close(); return; } // روبو
      var pr = inp('price').value.replace(/\D/g, ''), rooms = inp('rooms').value.replace(/\D/g, ''), area = inp('area').value.replace(/\D/g, '');
      var d = {
        type: F.type, title: inp('title').value.trim().slice(0, 80), place: inp('place').value.trim().slice(0, 60),
        phone: inp('phone').value.trim().slice(0, 20), wa: inp('wa').checked
      };
      if (!E) { d.nPhotos = F.photos.length; d.thumb = F.photos[0].t; d.key = rid(24); var em = inp('email').value.trim(); if (em) d.email = em.slice(0, 100); }
      if (pr) { d.price = Math.min(+pr, 99999999); d.unit = F.unit; }
      if (rooms && F.type !== 'land') d.rooms = Math.min(+rooms, 50);
      if (area) d.area = Math.min(+area, 9999999);
      if (F.sea) d.sea = F.sea;
      if (F.feats.length) d.feats = F.feats.slice(0, 12);
      var desc = inp('desc').value.trim(); if (desc) d.desc = desc.slice(0, 1500);
      var name = inp('name').value.trim(); if (name) d.name = name.slice(0, 40);
      if (E) { d.ad = E.ad.id; d.key = E.key; d.action = 'edit'; return send(d); }

      busy = true;
      var sc = $('.rfi-scroll', el);
      sc.innerHTML = '<div class="rfi-done"><div class="ok" style="background:linear-gradient(135deg,#00b4d8,#0077b6);animation:none">' + ic('camera', 40) + '</div><h3>قاعد نبعثو في إعلانك…</h3><p>ما تسكّرش الصفحة</p><div class="rfi-prog"><i></i></div></div>';
      $('.rfi-actions', el).style.display = 'none';
      api.submit(d, F.photos.map(function (p) { return p.d; }), function (x) { $('.rfi-prog i', sc).style.width = Math.round(x * 100) + '%'; })
        .then(function (id) {
          busy = false;
          notify('new', id);
          var mine = store('rfi_mine') || []; mine.unshift({ id: id, t: d.title, at: Date.now(), k: d.key }); store('rfi_mine', mine.slice(0, 20));
          var l = store('rfi_lim') || {}; store('rfi_lim', { d: today, n: (l.d === today ? l.n : 0) + 1 });
          var conf = ''; var cols = ['#00b4d8', '#0077b6', '#f4a261', '#2a9d8f', '#ffb703', '#ef476f'];
          for (var i = 0; i < 36; i++) conf += '<i style="left:' + (Math.random() * 100) + '%;background:' + cols[i % 6] + ';animation-delay:' + (Math.random() * .5) + 's"></i>';
          sc.innerHTML = '<div class="rfi-done" style="position:relative"><div class="rfi-confetti">' + conf + '</div><div class="ok"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div>' +
            '<h3>يعطيك الصحة! وصلنا إعلانك 🎉</h3><p>توا نراجعوه و يتنشر في أقرب وقت. ' + (d.email ? 'يوصلك إيميل كي يتنشر. ' : '') + 'تنجم تتبّع حالتو في «إعلاناتي» لوطة الصفحة.</p>' +
            '<button class="rfi-btn pri" style="margin-top:24px;width:100%" data-ok>باهي</button></div>';
          $('[data-ok]', sc).onclick = function () { sh.close(); };
          renderMine();
        }).catch(function (e) {
          busy = false; console.error('[rf-immo]', e);
          sc.innerHTML = '<div class="rfi-done"><div class="ok" style="background:#ef4444;animation:none">' + ic('x', 44) + '</div><h3>ما تبعثش 😕</h3><p>ثبّت في الكونكسيون وعاود. إذا تعاودت المشكلة، صغّر عدد التصاور.</p><button class="rfi-btn pri" style="margin-top:24px;width:100%" data-ok>سكّر</button></div>';
          $('[data-ok]', sc).onclick = function () { sh.close(); };
        });
    }
    drawThumbs();
    if (E && TYPES[E.ad.type]) setType(E.ad.type);
  }

  /* ---------------- إعلاناتي ---------------- */
  function renderMine() {
    var mine = store('rfi_mine') || [], w = $('[data-mine]', root);
    if (!mine.length) { w.innerHTML = ''; return; }
    var LBL = { pending: 'قيد المراجعة', live: 'منشور ✓', gone: 'مرفوض / تفسخ', sold: 'تكرا / تباع' };
    w.innerHTML = '<div class="rfi-mine"><h4>' + ic('list', 18) + ' إعلاناتي</h4>' + mine.map(function (m) {
      return '<div class="rfi-mrow" data-mid="' + esc(m.id) + '"><span>' + esc(m.t) + '</span><span class="rfi-st pending">…</span></div>';
    }).join('') + '</div>';
    mine.forEach(function (m) {
      api.status(m.id).then(function (s) {
        var r = $('[data-mid="' + m.id + '"] .rfi-st', w); if (!r) return;
        r.className = 'rfi-st ' + s; r.textContent = LBL[s];
        if (s === 'live' || s === 'sold') {
          var row = r.parentNode; row.style.cursor = 'pointer'; row.onclick = function () { openAd(m.id); };
          if (m.k) { var eb = h('<button class="rfi-ebtn">' + ic('list', 14) + ' بدّل</button>'); eb.onclick = function (ev) { ev.stopPropagation(); openEdit(m.id, m.k); }; r.parentNode.insertBefore(eb, r); }
        }
      }).catch(function () {});
    });
  }

  function openEdit(id, key) {
    api.get(id).then(function (a) {
      if (!a) return toast('الإعلان هذا ما عادش منشور', false);
      var mine = store('rfi_mine') || [];
      if (!mine.some(function (m) { return m.id === id; })) { mine.unshift({ id: id, t: a.title, at: Date.now(), k: key }); store('rfi_mine', mine.slice(0, 20)); renderMine(); }
      openForm({ ad: a, key: key });
    }).catch(function () { toast('ما نجمناش نحلّو الإعلان، عاود', false); });
  }

  /* ---------------- تشغيل ---------------- */
  function boot() {
    root = document.getElementById('rf-immo');
    if (!root) { root = document.createElement('div'); root.id = 'rf-immo'; (document.currentScript && document.currentScript.parentNode || document.body).appendChild(root); }
    root.className = 'rfi'; root.dir = 'rtl';
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    render();
    load();
    var m = /^#ad-([\w-]{6,40})$/.exec(location.hash);
    if (m) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} openAd(m[1]); }
    var me = /^#edit-([A-Za-z0-9]{20})-([A-Za-z0-9]{24})$/.exec(location.hash);
    if (me) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} openEdit(me[1], me[2]); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
