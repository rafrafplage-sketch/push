/* رسائل داخل الموقع (popup / تنبيه / تقييم) — رفراف بلاج
   - اللوحة (admin.html) تكتب الرسائل الشغّالة في onsite.json في GitHub
   - هذا الملف يقراها ويورّيها للزوّار، ويسجّل: شاف (v) / ضغط (c) / سكّر (x) / قيّم (r) في Firestore onsite/{id}/ev
   - يتحمّل من widget-direct.js (ما يلزم حتى تبديل في الثيم) */
(function () {
  if (window.rpOnsite) return;
  var SRC = 'https://push.rafrafplage.tn/onsite.json';   /* العامل rafraf-push يقراها من Firebase (onsite/_live) ويخزّنها 30 ثانية */
  var FS = 'https://firestore.googleapis.com/v1/projects/rafrafplage-push/databases/(default)/documents/onsite/';
  var KEY = 'AIzaSyCA0cr8o_nQi6wkZMayR-u7NgWmelwMTYQ';
  var Z = 2147483000;

  function plat() {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
    return /Android/i.test(ua) ? 'android' : 'desktop';
  }
  function mem() { try { return JSON.parse(localStorage.getItem('rp_os') || '{}'); } catch (e) { return {}; } }
  function remember(id, k) { var m = mem(); m[id] = m[id] || {}; m[id][k] = Date.now(); try { localStorage.setItem('rp_os', JSON.stringify(m)); } catch (e) {} }

  /* تسجيل حدث (مرة وحدة لكل زائر ولكل نوع، باش ما نكملوش كتابات Firestore المجانية) */
  function ev(it, k, r) {
    if (it.__preview || !it.id) return Promise.resolve();
    var m = mem();
    if (m[it.id] && m[it.id]['e' + k]) return Promise.resolve();
    remember(it.id, 'e' + k);
    var f = { k: { stringValue: k }, p: { stringValue: plat() } };
    if (r) f.r = { integerValue: String(r) };
    try {
      return fetch(FS + encodeURIComponent(it.id) + '/ev?key=' + KEY, {
        method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: f })
      }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }

  /* نتيجة التصويت: count لكل اختيار (قراءة وحدة لكل 1000 صوت) */
  function votes(it, n) {
    var url = FS.replace(/\/$/, '') + '/' + encodeURIComponent(it.id) + ':runAggregationQuery?key=' + KEY;
    return Promise.all(Array.apply(null, Array(n)).map(function (_, i) {
      return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredAggregationQuery: {
        structuredQuery: { from: [{ collectionId: 'ev' }], where: { fieldFilter: { field: { fieldPath: 'r' }, op: 'EQUAL', value: { integerValue: String(i + 1) } } } },
        aggregations: [{ alias: 'c', count: {} }] } }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { var a = j && j[0] && j[0].result && j[0].result.aggregateFields; return a ? +a.c.integerValue : 0; })
        .catch(function () { return 0; });
    }));
  }

  function css() {
    if (document.getElementById('rpos-css')) return;
    var s = document.createElement('style'); s.id = 'rpos-css';
    s.textContent =
      '.rpos,.rpos *{box-sizing:border-box;font-family:Tajawal,Tahoma,Arial,sans-serif;line-height:1.5;letter-spacing:0}' +
      '.rpos-ov{position:fixed;inset:0;z-index:' + Z + ';background:rgba(8,15,30,.55);display:flex;align-items:center;justify-content:center;padding:18px;opacity:0;transition:opacity .25s}' +
      '.rpos-ov.on{opacity:1}' +
      '.rpos-card{position:relative;width:100%;max-width:360px;max-height:100%;overflow:auto;background:#fff;color:#0f1b2d;border-radius:20px;box-shadow:0 20px 60px rgba(0,0,0,.35);transform:scale(.92);transition:transform .25s;text-align:center}' +
      '.rpos-ov.on .rpos-card{transform:none}' +
      '.rpos-img{display:block;width:100%;max-height:220px;object-fit:cover;border-radius:20px 20px 0 0}' +
      '.rpos-in{padding:18px 18px 20px}' +
      '.rpos-t{font-size:19px;font-weight:800;margin:0 0 6px;padding:0 30px}' +
      '.rpos-b{font-size:15px;color:#46556b;margin:0 0 14px;white-space:pre-line}' +
      '.rpos-btn{display:block;width:100%;border:0;border-radius:14px;padding:13px;font-size:16px;font-weight:800;color:#fff;cursor:pointer;text-decoration:none}' +
      '.rpos-x{position:absolute;top:10px;inset-inline-end:10px;width:34px;height:34px;border-radius:50%;border:0;background:rgba(15,27,45,.55);color:#fff;font-size:17px;cursor:pointer;z-index:2;display:grid;place-items:center;padding:0}' +
      '.rpos-ov .rpos-x::after{content:"";position:absolute;inset:-9px}' +
      '.rpos-logo{display:block;width:92px;height:92px;margin:6px auto 12px;border-radius:22px;background:#fff;box-shadow:0 6px 18px rgba(0,119,182,.22)}' +
      '.rpos-bell{width:92px;height:92px;margin:6px auto 12px;border-radius:50%;display:grid;place-items:center;color:#fff;box-shadow:0 6px 18px rgba(0,119,182,.3)}' +
      '.rpos-bell svg{width:50px;height:50px;transform-origin:50% 10%;animation:rposb 2.4s ease-in-out infinite}' +
      '@keyframes rposb{0%,45%,100%{transform:none}8%,24%{transform:rotate(14deg)}16%,32%{transform:rotate(-14deg)}}' +
      '@media (prefers-reduced-motion:reduce){.rpos-bell svg{animation:none}}' +
      '.rpos-g{font-size:15px;line-height:1.8;text-align:start;background:#fff7e0;color:#3b2f0b;border:1px solid #f1dc9c;border-radius:14px;padding:10px 14px;margin-top:8px}' +
      '.rpos-ch{display:grid;gap:8px}.rpos-ch button{border:2px solid #e2e8f0;background:#f8fafc;color:#0f1b2d;border-radius:12px;padding:11px;font-size:15px;font-weight:700;cursor:pointer}' +
      '.rpos-res{position:relative;overflow:hidden;border-radius:12px;background:#eef2f7;padding:11px 14px;display:flex;justify-content:space-between;gap:10px;font-weight:700;font-size:15px}' +
      '.rpos-res i{position:absolute;inset-block:0;inset-inline-start:0;opacity:.22;transition:width .8s ease}.rpos-res span,.rpos-res b{position:relative}.rpos-res.me{outline:2px solid currentColor}' +
      '.rpos-tg{width:64px;height:64px;border-radius:50%;background:#229ED9;display:grid;place-items:center;margin:4px auto 10px;box-shadow:0 6px 16px rgba(34,158,217,.4)}' +
      '.rpos-al{position:fixed;left:50%;z-index:' + Z + ';width:min(94vw,430px);background:#fff;color:#0f1b2d;border-radius:18px;box-shadow:0 14px 40px rgba(0,0,0,.28);display:flex;gap:12px;align-items:center;padding:12px 44px 12px 12px;cursor:pointer;transition:transform .35s cubic-bezier(.2,.9,.3,1.2),opacity .3s;opacity:0;text-align:start}' +
      '.rpos-al[dir=rtl]{padding:12px 12px 12px 44px}' +
      '.rpos-al.top{top:12px;top:calc(12px + env(safe-area-inset-top));transform:translate(-50%,-140%)}' +
      '.rpos-al.bottom{bottom:16px;bottom:calc(16px + env(safe-area-inset-bottom));transform:translate(-50%,140%)}' +
      '.rpos-al.center{top:50%;transform:translate(-50%,-50%) scale(.8)}' +
      '.rpos-al.on{opacity:1;transform:translate(-50%,0)}.rpos-al.center.on{transform:translate(-50%,-50%)}' +
      '.rpos-al img{width:52px;height:52px;border-radius:12px;object-fit:cover;flex:none}' +
      '.rpos-al .tx{min-width:0;flex:1}.rpos-al b{display:block;font-size:15px;font-weight:800}' +
      '.rpos-al span{display:block;font-size:13.5px;color:#46556b;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}' +
      '.rpos-al .rpos-x{top:50%;transform:translateY(-50%);width:28px;height:28px;font-size:14px;background:#eef2f7;color:#46556b;inset-inline-end:8px}' +
      '.rpos-al .rpos-x::after{content:"";position:absolute;inset:-12px -8px}' +
      '.rpos-al .rpos-btn{display:inline-block;width:auto;max-width:100%;margin-top:9px;padding:9px 20px;border-radius:11px;font-size:14px}' +
      '.rpos-al .bar{position:absolute;bottom:0;left:14px;right:14px;height:3px;border-radius:3px;opacity:.6;transform-origin:left;}' +
      '.rpos.pv{position:absolute!important}.rpos-al.pv{width:calc(100% - 20px)}' +
      '@media (prefers-color-scheme:dark){.rpos-card,.rpos-al{background:#1e293b;color:#f1f5f9}.rpos-b,.rpos-al span{color:#b6c2d4}' +
      '.rpos-al .rpos-x{background:#334155;color:#cbd5e1}.rpos-ch button{background:#0f172a;border-color:#334155;color:#f1f5f9}.rpos-res{background:#0f172a}}';
    (document.head || document.documentElement).appendChild(s);
  }

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function dirOf(t) { return /[\u0600-\u06FF]/.test(t || '') ? 'rtl' : 'ltr'; }
  function okUrl(u) { return /^https?:\/\//.test(u || ''); }
  function go(it) {
    if (!okUrl(it.url) || it.__preview) return;
    var same = false; try { same = new URL(it.url).host === location.host; } catch (e) {}
    if (same) location.href = it.url; else window.open(it.url, '_blank', 'noopener');
  }

  /* إعلان Google الملصوق الفوق يغطّي الرسالة والـ ✕ → نهبّطوها تحتو (0 = ما فماش إعلان) */
  function adBottom() {
    var b = 0;
    [].forEach.call(document.querySelectorAll('ins.adsbygoogle'), function (a) {
      if (getComputedStyle(a).position !== 'fixed') return;
      var r = a.getBoundingClientRect();
      if (r.height > 0 && r.top <= 5 && r.bottom > b && r.bottom < innerHeight * .6) b = r.bottom;
    });
    return b ? Math.round(b + 30) : 0;
  }

  /* ---------- زر «تنصيب التطبيق» (it.app) ---------- */
  function hasApp() {
    function mq(m) { try { return matchMedia('(display-mode: ' + m + ')').matches; } catch (e) { return false; } }
    if (navigator.standalone === true || mq('standalone') || mq('fullscreen') || mq('minimal-ui')) return true;
    try { return localStorage.getItem('rf-app-installed') === '1'; } catch (e) { return false; }   /* الثيم يكتبها */
  }
  /* نافذة التنصيب متاع Chrome (الثيم يخبّيها في window.__rfBip). ما فماش → خطوات في بلاصة الزر */
  function install(it, close, box, btn) {
    var bip = window.__rfBip;
    if (bip) {
      window.__rfBip = null; close();
      try { bip.prompt(); } catch (e) {}
      return;
    }
    var p = plat(), inapp = /FBAN|FBAV|FB_IAB|FB4A|FBIOS|Instagram|Messenger|Telegram|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent) || !!(window.TelegramWebview || window.TelegramWebviewProxy);
    var g = el('div', 'rpos-g'); g.dir = 'rtl'; g.style.whiteSpace = 'pre-line';
    g.textContent = p === 'ios' ? (inapp ? 'افتح الموقع في Safari أولاً: اضغط ••• ثم «فتح في المتصفح».' : '1. اضغط زر المشاركة ⬆️ في Safari\n2. اختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة»')
      : p === 'android' ? (inapp ? 'افتح الموقع في Chrome: اضغط ⋮ ثم «فتح في Chrome».' : '1. اضغط ⋮ في أعلى الشاشة\n2. اختر «إضافة إلى الشاشة الرئيسية» ثم «تثبيت»')
      : 'افتح الموقع من هاتفك لتثبيت التطبيق.';
    btn.remove(); box.appendChild(g);
    if (p === 'android' && inapp) location.href = 'intent://' + location.host + location.pathname + '?rpos=' + encodeURIComponent(it.id) + '#Intent;scheme=https;package=com.android.chrome;end';
  }

  /* ---------- زر «يفعّل الإشعارات» (it.bell): نفس الجرس متاع widget-direct.js ---------- */
  function pushState() { return 'Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator ? Notification.permission : 'no'; }
  function bell(close, box, btn) {
    var s = pushState();
    if (s === 'default' && window.rpPushAsk) { close(); window.rpPushAsk(); return; }
    var g = el('div', 'rpos-g', s === 'granted' ? 'الإشعارات مفعّلة على هذا الجهاز ✅'
      : s === 'denied' ? 'الإشعارات محظورة في هذا المتصفح. اضغط الأيقونة بجانب عنوان الموقع، ثم «الأذونات» واسمح بالإشعارات.'
      : 'هذا المتصفح لا يدعم الإشعارات. افتح الموقع في Chrome.');
    g.dir = 'rtl'; btn.remove(); box.appendChild(g);
  }
  function act(it, close, box, btn) { if (it.bell) bell(close, box, btn); else if (it.app) install(it, close, box, btn); else { close(); go(it); } }

  /* ---------- إعلان + تيليغرام (في وسط الشاشة، يتسكّر بالـ ✕ برك) ---------- */
  function modal(it, root) {
    css();
    var color = /^#[0-9a-f]{3,8}$/i.test(it.color || '') ? it.color : '#0077b6';
    var ov = el('div', 'rpos rpos-ov' + (root ? ' pv' : ''));
    var card = el('div', 'rpos-card'); card.dir = dirOf(it.title + it.body);
    var x = el('button', 'rpos-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'إغلاق');
    card.appendChild(x);
    if (okUrl(it.image)) { var im = el('img', 'rpos-img'); im.src = it.image; im.alt = ''; im.onerror = function () { im.remove(); }; card.appendChild(im); }
    var inn = el('div', 'rpos-in');
    if (it.bell && !okUrl(it.image)) {
      var bl = el('div', 'rpos-bell'); bl.style.background = color;
      bl.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2.6 2.6 0 0 0 2.5-2h-5A2.6 2.6 0 0 0 12 22zm7-6V11a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg>';
      inn.appendChild(bl);
    }
    if (it.app && !okUrl(it.image)) { var lg = el('img', 'rpos-logo'); lg.alt = ''; lg.src = 'https://raw.githubusercontent.com/rafrafplage-sketch/push/main/pwa/icon-192.png'; lg.onerror = function () { lg.remove(); }; inn.appendChild(lg); }
    if (it.title) inn.appendChild(el('div', 'rpos-t', it.title));
    if (it.body) inn.appendChild(el('div', 'rpos-b', it.body));
    var acted = false;
    var t = null;
    function close() { clearInterval(t); ov.remove(); }   /* ✕ → تتنحّى طول */
    function place() { if (it.bell && it.id !== force && pushState() !== 'default') { close(); return; } var b = adBottom(); ov.style.paddingTop = b ? b + 'px' : ''; }
    if (!root) { place(); t = setInterval(place, 400); }
    x.onclick = function (e) { e.stopPropagation(); if (!acted) ev(it, 'x'); remember(it.id, 'done'); close(); };

    if (it.kind === 'vote') {
      var ch = (it.choices || []).filter(Boolean).slice(0, 5);
      var box = el('div', 'rpos-ch');
      var results = function (counts, mine) {
        var tot = counts.reduce(function (a, b) { return a + b; }, 0) || 1;
        box.innerHTML = '';
        ch.forEach(function (c, i) {
          var p = Math.round(counts[i] / tot * 100);
          var row = el('div', 'rpos-res' + (i === mine ? ' me' : ''));
          var fill = el('i'); fill.style.width = '0%'; fill.style.background = color;
          row.appendChild(fill); row.appendChild(el('span', '', (i === mine ? '✓ ' : '') + c)); row.appendChild(el('b', '', p + '%'));
          box.appendChild(row);
          setTimeout(function () { fill.style.width = p + '%'; }, 50);
        });
        var note = el('div', 'rpos-b', (it.thanks || 'شكراً على صوتك 🙏')); note.style.margin = '12px 0 0'; box.appendChild(note);
      };
      ch.forEach(function (c, i) {
        var b = el('button', '', c); b.type = 'button';
        b.onclick = function () {
          if (acted) return; acted = true; remember(it.id, 'done');
          [].forEach.call(box.children, function (x) { x.disabled = true; });
          b.textContent = '⏳ ' + c;
          var done = it.__preview ? Promise.resolve(ch.map(function (_, j) { return [12, 7, 4, 2, 1][j] + (j === i ? 1 : 0); }))
            : ev(it, 'r', i + 1).then(function () { return votes(it, ch.length); });
          done.then(function (counts) {
            if (!it.__preview && counts[i] < 1) counts[i] = 1;
            results(counts, i);
            if (!it.__preview) setTimeout(close, 10000);   /* النتيجة 10 ثواني وبعدها تختفي */
          });
        };
        box.appendChild(b);
      });
      inn.appendChild(box);
    }
    if (it.kind === 'telegram') {
      var tg = el('div', 'rpos-tg'); tg.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34" fill="#fff"><path d="M21.9 4.3 18.6 19.8c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.3l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6l19.2-7.4c.9-.3 1.7.2 1.4 1.5z"/></svg>';
      inn.insertBefore(tg, inn.firstChild);
      if (!it.url) it.url = 'https://t.me/Rafrafplagetn';
      if (!it.btn) it.btn = 'اشترك في القناة';
      if (!it.color) color = '#229ED9';
    }
    if (it.btn) {
      var a = el('button', 'rpos-btn', it.btn); a.type = 'button'; a.style.background = color;
      a.onclick = function () { if (it.__preview) return; acted = true; ev(it, 'c'); remember(it.id, 'done'); act(it, close, inn, a); };
      inn.appendChild(a);
    } else if (okUrl(it.url)) {
      card.style.cursor = 'pointer';
      card.onclick = function (e) { if (e.target === x) return; acted = true; ev(it, 'c'); go(it); };
    }
    card.appendChild(inn); ov.appendChild(card);
    (root || document.body).appendChild(ov);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add('on'); }); });
    ev(it, 'v');
    return ov;
  }

  /* ---------- تنبيه (كيف إشعار يطيح فوق الصفحة) ---------- */
  function alertBox(it, root) {
    css();
    var color = /^#[0-9a-f]{3,8}$/i.test(it.color || '') ? it.color : '#0077b6';
    var pos = { top: 1, bottom: 1, center: 1 }[it.pos] ? it.pos : 'top';
    var d = el('div', 'rpos rpos-al ' + pos + (root ? ' pv' : '')); d.dir = dirOf(it.title + it.body);
    var im = el('img'); im.alt = ''; im.src = okUrl(it.image) ? it.image : 'https://raw.githubusercontent.com/rafrafplage-sketch/push/main/pwa/icon-192.png';
    im.onerror = function () { im.remove(); };
    var tx = el('div', 'tx');
    if (it.title) tx.appendChild(el('b', '', it.title));
    if (it.body) tx.appendChild(el('span', '', it.body));
    var btn = it.btn && (it.app || it.bell || okUrl(it.url)) ? el('button', 'rpos-btn', it.btn) : null;   /* زر برابط: وقتها الزر برك يحل الرابط، موش البطاقة الكل */
    if (btn) { btn.type = 'button'; btn.style.background = color; tx.appendChild(btn); d.style.cursor = 'default'; }
    var x = el('button', 'rpos-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'إغلاق');
    d.appendChild(im); d.appendChild(tx); d.appendChild(x);
    var t = null;
    function close() { clearInterval(t); d.remove(); }   /* ✕ → يتنحّى طول */
    function place() { if (it.bell && it.id !== force && pushState() !== 'default') { close(); return; } if (pos !== 'top') return; var b = adBottom(); d.style.top = b ? b + 'px' : ''; }
    if (!root && (pos === 'top' || it.bell)) { place(); t = setInterval(place, 400); }
    x.onclick = function (e) { e.stopPropagation(); ev(it, 'x'); remember(it.id, 'done'); close(); };
    if (btn) btn.onclick = function () { if (it.__preview) return; ev(it, 'c'); remember(it.id, 'done'); act(it, close, tx, btn); };
    else d.onclick = function (e) { if (e.target === x || !okUrl(it.url)) return; ev(it, 'c'); go(it); };   /* يتسكّر بالـ ✕ برك */
    (root || document.body).appendChild(d);
    requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('on'); }); });
    ev(it, 'v');
    return d;
  }

  function show(it, root) { return it.kind === 'alert' ? alertBox(it, root) : modal(it, root); }

  /* ---------- شكون يشوف شنوّة ---------- */
  function eligible(it) {
    var now = Date.now();
    if (!it || !it.id || it.off || !{ alert: 1, popup: 1, bell: 1 }[it.kind]   /* التصويت وتيليغرام تنحّاو */) return false;
    if (it.until && now > it.until) return false;
    if (it.from && now < it.from) return false;
    if (it.bell && it.id !== force && pushState() !== 'default') return false;   /* مشترك، ولا حاظر الإشعارات، ولا متصفحو ما يدعمهاش */
    if (it.app && it.id !== force && hasApp()) return false;   /* عندو التطبيق */
    var mob = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
    if (it.dev === 'mobile' && !mob) return false;
    if (it.dev === 'desktop' && mob) return false;
    var sub = ('Notification' in window) && Notification.permission === 'granted';
    if (it.who === 'subs' && !sub) return false;
    if (it.who === 'nosubs' && sub) return false;
    if (it.page === '/') { if (location.pathname !== '/' && location.pathname !== '') return false; }
    else if (it.page && location.href.indexOf(it.page) < 0) return false;
    var m = mem()[it.id] || {};
    if (m.done) return false;   /* سكّرها بالـ ✕ ولا ضغط → ما عادش تطلع */
    var f = it.freq || 'once';
    if (f === 'once' && m.s) return false;
    if (f === 'day' && m.s && now - m.s < 86400000) return false;
    if (f === 'session') { try { if (sessionStorage.getItem('rp_os_' + it.id)) return false; } catch (e) {} }
    return true;
  }
  /* تجربة من اللوحة: ?rpos=ID يورّي الرسالة هاذي طول (حتى كان شافها قبل). ?rpdebug يورّي علاش رسالة ما طلعتش */
  var force = (/[?&]rpos=([\w-]+)/.exec(location.search) || [])[1];
  function why(it) {
    var now = Date.now(), m = mem()[it.id] || {};
    if (it.off) return 'موقوفة'; if (it.until && now > it.until) return 'وفات'; if (it.from && now < it.from) return 'ما بداتش';
    var mob = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
    if (it.dev === 'mobile' && !mob) return 'للتليفون برك'; if (it.dev === 'desktop' && mob) return 'للكمبيوتر برك';
    var sub = ('Notification' in window) && Notification.permission === 'granted';
    if (it.who === 'subs' && !sub) return 'للمشتركين برك'; if (it.who === 'nosubs' && sub) return 'للي موش مشتركين برك';
    if (it.bell && pushState() !== 'default') return { granted: 'الإشعارات مفعّلة عندك', denied: 'الإشعارات محظورة عندك', no: 'المتصفح ما يدعمش الإشعارات' }[pushState()];
    if (it.app && hasApp()) return 'عندك التطبيق';
    if (m.done) return 'سكّرتها بالـ ✕ قبل'; if ((it.freq || 'once') === 'once' && m.s) return 'شفتها قبل (مرة وحدة)';
    return eligible(it) ? '✅ لازم تطلع' : 'موش في الصفحة هاذي / مرة في النهار';
  }
  function debug(list, err) {
    if (!/[?&]rpdebug/.test(location.search)) return;
    var box = el('pre'); box.style.cssText = 'position:fixed;left:8px;right:8px;top:8px;z-index:2147483647;background:#111;color:#0f0;font:12px/1.6 monospace;padding:10px;border-radius:10px;white-space:pre-wrap;direction:rtl;text-align:right';
    box.textContent = 'رسائل الموقع: ' + (err ? '❌ ' + err : (list || []).length + ' شغّالة') + '\n' + (list || []).map(function (it) { return '• ' + (it.title || it.body || it.id) + ' → ' + why(it); }).join('\n');
    box.onclick = function () { box.remove(); };
    document.body.appendChild(box);
  }
  function run(list) {
    debug(list);
    if (force) list = (list || []).filter(function (it) { return it.id === force; }).map(function (it) { var m = mem(); delete m[it.id]; try { localStorage.setItem('rp_os', JSON.stringify(m)); } catch (e) {} return Object.assign({}, it, { delay: 0, freq: 'always', who: 'all', dev: 'all', page: '' }); });
    var modalDone = false, alertDone = false;
    (list || []).forEach(function (it) {
      if (!eligible(it)) return;
      var isAlert = it.kind === 'alert';
      if (isAlert ? alertDone : modalDone) return;
      if (isAlert) alertDone = true; else modalDone = true;
      setTimeout(function fire() {
        if (isAlert && document.querySelector('.rpos-ov')) { setTimeout(fire, 1000); return; }   /* الـ popup محلولة → التنبيه يستنّى */
        if (!eligible(it)) return;
        remember(it.id, 's');
        try { sessionStorage.setItem('rp_os_' + it.id, '1'); } catch (e) {}
        show(it);
      }, Math.min(120, Math.max(0, +it.delay || 0)) * 1000);
    });
  }

  window.rpOnsite = { show: function (it, root) { it = Object.assign({ __preview: true }, it); return show(it, root); } };
  if (window.rpOnsiteNoAuto) return;   /* اللوحة: معاينة برك */
  try { if (window.self !== window.top) return; } catch (e) { return; }   /* داخل iframe (المشغّل) → لا */
  function live() {
    return fetch(SRC, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (j) { if (!j || !j.fs) throw 'old'; return j; })   /* العامل القديم يرجّع ملف GitHub → Firebase مباشرة */
      .catch(function () {   /* العامل ما جاوبش → Firebase مباشرة */
        return fetch(FS + '_live?key=' + KEY, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { return j && j.fields && j.fields.json ? JSON.parse(j.fields.json.stringValue) : null; });
      });
  }
  live()
    .then(function (j) { var items = (j && j.items) || []; if (document.body) run(items); else document.addEventListener('DOMContentLoaded', function () { run(items); }); })
    .catch(function (e) { if (document.body) debug(null, String(e)); });
})();
