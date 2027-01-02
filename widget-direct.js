/* ===== إشعارات رفراف بلاج — الإذن مباشرة في الموقع (بدون نافذة push.) =====
   يحتاج Cloudflare Worker الذي يقدّم /firebase-messaging-sw.js و /config.js على www.rafrafplage.tn
   يعرض نافذة Chrome الأصلية + شاشة إرشاد عربية (سهم نحو «السماح» + لوحة في الأسفل) مثل
   للتجربة: أضف ?rptest في آخر الرابط */
(function(){
  /* حماية: كان الملف تحمّل مرتين ما يخدمش كان مرة → جرس واحد */
  if (window.__rpWidgetDirect) return; window.__rpWidgetDirect = 1;
  var KEY = 'rp_push_state';
  var FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var force = location.search.indexOf('rptest') !== -1;
  /* true = نافذة المتصفح الأصلية برك: بلاش سهم، بلاش شاشة إرشاد، بلاش بطاقات ولا رسائل */
  var NATIVE_ONLY = true;
  /* true = نافذة «Autoriser» تطلع وحدها طول كي تتحل الصفحة، بلاش ما يستنى الزائر يضغط.
     كان Chrome خباها (🔕 جنب العنوان) نرجعو نطلبو مع أول ضغطة. false = كيف قبل: مع أول ضغطة برك */
  var AUTO_ASK = true;
  var AUTO_DELAY = 300; /* بالميلي ثانية */
  /* true = زر ثابت «🔔 اشترك في الإشعارات» يهبط من فوق، يختفي وحدو كي يشترك الزائر. false = بلاش زر */
  var SHOW_BUTTON = false;
  var BTN_TEXT = 'اشترك في الإشعارات';
  var BTN_COLOR = '#0077b6';
  var HINT_COLOR = '#e11d48'; /* لون الفلاش (أحمر باش تبان على الأزرق والأبيض) */

  function get(){ try{ return JSON.parse(localStorage.getItem(KEY) || '{}'); }catch(e){ return {}; } }
  function save(o){ try{ localStorage.setItem(KEY, JSON.stringify(o)); }catch(e){} }
  function load(src){ return new Promise(function(ok, no){ var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function supported(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }

  /* تحميل Firebase + الإعدادات مرة واحدة */
  var libs = null;
  function loadLibs(){
    if (!libs) libs = load('/config.js')
      .then(function(){ return load(FB + 'firebase-app-compat.js'); })
      .then(function(){ return Promise.all([load(FB + 'firebase-messaging-compat.js'), load(FB + 'firebase-firestore-compat.js')]); })
      .then(function(){ if (!firebase.apps.length) firebase.initializeApp(PN_CONFIG.firebase); });
    return libs;
  }

  /* تسجيل الـ Service Worker + أخذ الرمز + حفظه في Firestore (لوحة الأدمن) */
  /* عنوان اشتراك push الحالي في هذا المتصفح ('' = ما فماش) */
  function curEp(){
    try {
      return navigator.serviceWorker.getRegistration('/').then(function(r){ return r ? r.pushManager.getSubscription() : null; })
        .then(function(sub){ return sub ? sub.endpoint : ''; }).catch(function(){ return ''; });
    } catch(e){ return Promise.resolve(''); }
  }
  function subscribe(){
    return loadLibs().then(function(){
      /* updateViaCache none + update(): التليفون ياخو ديما آخر نسخة من الـ SW (القديمة تخبّي الإشعار كي السيت/التطبيق محلول) */
      return navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/', updateViaCache: 'none' });
    }).then(function(reg){
      try { reg.update().catch(function(){}); } catch(e){}
      return firebase.messaging().getToken({ vapidKey: PN_CONFIG.vapidKey, serviceWorkerRegistration: reg });
    }).then(function(t){
      if (!t) throw new Error('no token');
      /* نحطّو الرمز في Cache باش الـ SW يبعثو مع «وصل» (الأدمن يورّي 🟢 يوصلو / 🔴 ما يوصلوش) */
      try { caches.open('rp-meta').then(function(c){ return c.put('/__rp_tok', new Response(t)); }).catch(function(){}); } catch(e){}
      var saved = null; try{ saved = localStorage.getItem('pn_fs'); }catch(e){}
      if (saved === t) {
        /* نفس الرمز: نثبتو إنو مازال موجود في Firestore (ينجم يكون تمسح: تنظيف، حذف من الأدمن...) → كان تمسح نعاودو نسجّلوه */
        var r0 = firebase.firestore().collection('subscribers').doc(t);
        var did0 = (typeof pnDid === 'function') ? pnDid() : '';
        return pnDeviceInfo().then(function(info){
          /* seen = آخر مرة الجهاز هذا ظهر (الأدمن يعرف بيه شكون مازال خدّام) */
          var full = Object.assign(did0 ? { did: did0 } : {}, info, { seen: firebase.firestore.FieldValue.serverTimestamp() });
          return r0.update(full).catch(function(e){
            if (e && e.code === 'permission-denied') return r0.update(info); /* قواعد قديمة ما تعرفش seen/did */
            throw e;
          });
        }).then(function(){ window.__rpLast = '✅ موجود في Firestore (تحدّث)'; try{ localStorage.setItem('pn_info', t + '#d'); }catch(e){} return t; })
          .catch(function(e){
            /* الوثيقة ممسوحة: Firestore يرجّع permission-denied (موش not-found) خاطر القواعد ما تلقاش وثيقة قديمة.
               في الحالتين نعاودو نسجّلوه (create). كان الوثيقة موجودة بالحق، الـ create يترفض وما يصير شي. */
            window.__rpLast = '⚠️ ما تحدّثش (' + (e && (e.code || e.message)) + ') → نعاودو نسجّلوه';
            try{ localStorage.removeItem('pn_fs'); }catch(x){}
            return subscribe();
          });
      }
      var ua = navigator.userAgent;
      var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      return pnDeviceInfo().then(function(info){
        var ref = firebase.firestore().collection('subscribers').doc(t);
        var doc = Object.assign({
          created: firebase.firestore.FieldValue.serverTimestamp(),
          seen: firebase.firestore.FieldValue.serverTimestamp(),
          platform: isIOS ? 'ios' : (/Android/i.test(ua) ? 'android' : 'desktop'),
          lang: (navigator.language || '').slice(0, 10)
        }, info);
        /* did = معرّف هذا المتصفح: الأدمن يخلّي أحدث اشتراك لكل did ويحذف القديم (تكرار نفس المتصفح) */
        var did = (typeof pnDid === 'function') ? pnDid() : '';
        var plain = Object.assign({}, doc); delete plain.seen;
        return ref.set(did ? Object.assign({ did: did }, doc) : doc).catch(function(e){
          if (e && e.code === 'permission-denied') return ref.set(plain); /* قواعد Firestore القديمة ما تعرفش did/seen */
          throw e;
        });
      }).then(function(){ window.__rpLast = (window.__rpLast ? window.__rpLast + ' → ' : '') + '✅ تسجّل جديد في Firestore'; try{ localStorage.setItem('pn_fs', t); localStorage.setItem('pn_info', t + '#d'); }catch(e){} })
        .catch(function(e){ window.__rpLast = (window.__rpLast ? window.__rpLast + ' → ' : '') + '❌ Firestore رفض: ' + (e && (e.code || e.message)); if (e && e.code === 'permission-denied') { try{ localStorage.setItem('pn_fs', t); }catch(x){} } })
        .then(function(){ return t; });
    });
  }

  /* ===== نصوص شاشة الإرشاد (عدّلها كما تريد) ===== */
  var G_SITE    = 'www.rafrafplage.tn';
  var G_TITLE   = 'كن أول من يعلم بآخر أخبار رفراف، الطقس، كراء المنازل وبيع الأراضي.';
  var G_TIP     = 'اختفى الشريط؟ اضغط على الأيقونة بجانب عنوان الموقع في الأعلى للسماح بالإشعارات.';
  var G_NOTE    = 'اضغط «السماح» لتصلك إشعاراتنا حتى والموقع مغلق. لإلغاء الاشتراك أوقفها من إعدادات الإشعارات في جهازك.';
  var G_PRIVACY = '';   /* رابط سياسة الخصوصية (اتركه فارغاً لإخفائه) */
  var G_SECONDS = 10;   /* مدة بقاء شاشة الإرشاد بالثواني (تقريباً مدة شريط Chrome) */

  /* Google Chrome فقط (ليس Samsung Internet أو Edge أو Opera أو Firefox…) */
  function isChrome(){
    try {
      var b = navigator.userAgentData && navigator.userAgentData.brands;
      if (b && b.length) return b.some(function(x){ return x.brand === 'Google Chrome'; });
    } catch(e){}
    var ua = navigator.userAgent;
    return /Chrome\/\d+/.test(ua) && !/Edg|OPR|Opera|SamsungBrowser|YaBrowser|UCBrowser|Vivaldi|Brave|DuckDuckGo|MiuiBrowser|HuaweiBrowser|Firefox|; wv\)/.test(ua);
  }

  /* شاشة الإرشاد: تظهر ما دامت نافذة Chrome مفتوحة، وتختفي بعد الاختيار */
  var guideEl = null;
  function showGuide(onClose){
    if (guideEl) return;
    /* مكان نافذة «السماح» في Chrome:
       - الهاتف: يمين إذا كانت لغة الهاتف غير عربية، يسار إذا كانت عربية
       - الكمبيوتر: النافذة تخرج من أيقونة يسار عنوان الموقع (يسار)، إلا إذا كانت واجهة Chrome بالعربية (يمين) */
    var rtlUI = /^(ar|fa|he|ur)/i.test(navigator.language || '');
    var left = isMobile() ? rtlUI : !rtlUI;
    var where = isMobile() ? 'في أعلى الشاشة' : ('في أعلى ' + (left ? 'يسار' : 'يمين') + ' الشاشة');
    var css = document.createElement('style');
    css.id = 'rpgCss';
    css.textContent =
      '#rpg{position:fixed;inset:0;z-index:2147483646;direction:rtl;font-family:-apple-system,Roboto,"Segoe UI",Tahoma,Arial,sans-serif;opacity:0;transition:opacity .35s}' +
      '#rpg.on{opacity:1}' +
      '#rpg .dim{position:absolute;inset:0;background:rgba(40,40,46,.62)}' +
      '#rpg .glow{position:absolute;top:-70px;' + (left ? 'left' : 'right') + ':-60px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(250,204,21,.55),rgba(250,204,21,0) 65%);animation:rpgP 1.6s ease-in-out infinite}' +
      '#rpg .arr{position:absolute;top:70px;' + (left ? 'left' : 'right') + ':40px;width:180px;height:300px;' + (left ? 'transform:scaleX(-1);' : '') + '}' +
      '#rpg .arr path.d{fill:none;stroke:#fff;stroke-width:6;stroke-linecap:round;stroke-dasharray:.1 16;animation:rpgD 1.2s linear infinite}' +
      '#rpg .arr path.h{fill:none;stroke:#facc15;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}' +
      '#rpg .msg{position:absolute;top:385px;left:16px;right:16px;text-align:center;color:#fff;font-size:19px;line-height:1.6;text-shadow:0 1px 6px rgba(0,0,0,.5)}' +
      '#rpg .msg b{color:#facc15}' +
      '#rpg .sheet{position:absolute;left:0;right:0;bottom:0;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);border:1px solid rgba(255,255,255,.7);color:#111;border-radius:28px 28px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -6px 30px rgba(0,0,0,.25);transform:translateY(100%);transition:transform .4s ease;max-width:640px;margin:0 auto}' +
      '#rpg.on .sheet{transform:none}' +
      '#rpg .site{font-size:14px;color:#6b7280;margin:0 0 6px}' +
      '#rpg h3{margin:0 0 14px;font-size:21px;line-height:1.45;font-weight:800;color:#111}' +
      '#rpg .tip{display:flex;align-items:center;gap:12px;background:rgba(255,255,255,.55);border-radius:16px;padding:12px 14px;margin:0 0 12px}' +
      '#rpg .tip i{flex:0 0 40px;height:40px;border-radius:50%;background:#2547d0;display:flex;align-items:center;justify-content:center}' +
      '#rpg .tip i svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:2}' +
      '#rpg .tip span{font-size:14.5px;line-height:1.55;color:#1f2937}' +
      '#rpg .note{font-size:12.5px;line-height:1.7;color:#6b7280;margin:0}' +
      '#rpg .note a{color:#2547d0}' +
      '#rpg .x{position:absolute;top:12px;left:14px;width:32px;height:32px;border:0;border-radius:50%;background:#f1f4f9;color:#555;font-size:18px;line-height:32px;cursor:pointer;padding:0}' +
      '@keyframes rpgP{50%{transform:scale(1.12);opacity:.75}}' +
      '@keyframes rpgD{to{stroke-dashoffset:-16.1}}' +
      '@media (prefers-color-scheme:dark){#rpg .sheet{background:rgba(28,31,40,.6);border-color:rgba(255,255,255,.12);color:#eee}#rpg h3{color:#f3f4f6}#rpg .tip{background:#262b35}#rpg .tip span{color:#e5e7eb}#rpg .x{background:#262b35;color:#ccc}}' +
      '@media (max-height:640px){#rpg .arr{height:220px}#rpg .msg{top:300px;font-size:17px}}';
    document.head.appendChild(css);

    guideEl = document.createElement('div');
    guideEl.id = 'rpg';
    guideEl.innerHTML =
      '<div class="dim"></div><div class="glow"></div>' +
      '<svg class="arr" viewBox="0 0 180 300"><path class="d" d="M40 290 C 60 200, 150 170, 150 40"/><path class="h" d="M122 52 L150 22 L178 52"/></svg>' +
      '<div class="msg">للسماح، اضغط على <b>«السماح»</b> ' + where + '</div>' +
      '<div class="sheet"><button class="x" type="button" aria-label="إغلاق">✕</button>' +
        '<p class="site">' + G_SITE + '</p>' +
        '<h3>' + G_TITLE + '</h3>' +
        '<div class="tip"><i><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></i><span>' + G_TIP + '</span></div>' +
        '<p class="note">' + G_NOTE + (G_PRIVACY ? ' <a href="' + G_PRIVACY + '">سياسة الخصوصية</a>' : '') + '</p>' +
      '</div>';
    document.body.appendChild(guideEl);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (guideEl) guideEl.className = 'on'; }); });
    guideEl.querySelector('.x').onclick = function(){ hideGuide(); if (onClose) onClose(); };
  }
  function hideGuide(){
    if (!guideEl) return;
    var g = guideEl; guideEl = null;
    g.className = '';
    setTimeout(function(){ g.remove(); var c = document.getElementById('rpgCss'); if (c) c.remove(); }, 400);
  }


  /* NATIVE_ONLY: شريط أكحل فوق فيه فلاش صفراء ونقاط تورّي على «Autoriser» وسطر واحد. يختفي كي تختفي نافذة المتصفح */
  var hintEl = null;
  function showHint(){
    if (hintEl) return;
    var lang = navigator.language || '';
    var rtlUI = /^(ar|fa|he|ur)/i.test(lang);
    var mob = isMobile();
    var flip = mob && rtlUI; /* Chrome بالعربي: «السماح» على اليسار */
    var label = /^fr/i.test(lang) ? 'Autoriser' : (rtlUI ? 'السماح' : 'Allow');
    var c = document.createElement('style'); c.id = 'rpHintCss';
    c.textContent =
      '#rpHint{position:fixed;top:0;left:0;right:0;height:' + (mob ? '310px' : '360px') + ';z-index:2147483646;pointer-events:none;opacity:0;transition:opacity .3s;' +
      'background:linear-gradient(to bottom,rgba(12,12,18,.93) 0,rgba(12,12,18,.93) 88%,rgba(12,12,18,0) 100%)}' +
      '#rpHint.on{opacity:1}#rpHint .w{position:absolute;left:0;top:' + (mob ? '0' : '50px') + ';width:390px;max-width:100%}' +
      '#rpHint svg{display:block;width:100%;height:auto' + (flip ? ';transform:scaleX(-1)' : '') + '}' +
      '#rpHint .ch{animation:rpCh 1s ease-in-out infinite}#rpHint .dt{stroke-dasharray:0 13;stroke-linecap:round;animation:rpDt 1.2s linear infinite}' +
      '#rpHint p{margin:-4px 14px 0;color:#fff;text-align:center;font:600 16px/1.6 Tahoma,Arial,sans-serif;direction:rtl}#rpHint b{color:#facc15}#rpHint p.sm{margin-top:2px;font:400 12.5px/1.5 Tahoma,Arial,sans-serif;color:#cbd5e1}' +
      '@keyframes rpCh{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@keyframes rpDt{to{stroke-dashoffset:-26}}';
    document.head.appendChild(c);
    hintEl = document.createElement('div'); hintEl.id = 'rpHint';
    hintEl.innerHTML = '<div class="w"><svg viewBox="0 0 390 185" xmlns="http://www.w3.org/2000/svg">' +
      '<path class="dt" d="M140 175 C 210 160, 290 155, 330 130" fill="none" stroke="#fff" stroke-width="5"/>' +
      '<g class="ch"><path d="M308 122 L332 96 L356 122" fill="none" stroke="#facc15" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '</svg><p></p><p class="sm">توصلك الأخبار، الماتشات الكل، ديار للكراء وبرشا حاجات أخرى</p></div>';
    var t = hintEl.querySelector('p');
    t.appendChild(document.createTextNode('باش تفعّل التنبيهات، اضغط '));
    var bb = document.createElement('b'); bb.textContent = '«⁦' + label + '⁩»'; t.appendChild(bb);
    t.appendChild(document.createTextNode(' الفوق'));
    document.body.appendChild(hintEl);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (hintEl) hintEl.className = 'on'; }); });
  }
  /* SHOW_FLASH: رسالة صغيرة فوق «اضغط Autoriser» تقعد FLASH_SECONDS ثواني، بلاش فلاش يورّي بلاصة
     (النافذة تطلع في الوسط ولا اللوطة حسب التليفون، والرسالة فوق باش ما تغطّيهاش). تختفي كي تتسكّر النافذة */
  var SHOW_FLASH = true;
  var FLASH_SECONDS = 6;
  var flashEl = null;
  function showFlash(){
    if (flashEl) return;
    var lang = navigator.language || '';
    var label = /^fr/i.test(lang) ? 'Autoriser' : (/^(ar|fa|he|ur)/i.test(lang) ? 'السماح' : 'Allow');
    if (!document.getElementById('rpFlashCss')) {
      var c = document.createElement('style'); c.id = 'rpFlashCss';
      c.textContent = '#rpFlash{position:fixed;left:12px;right:12px;margin:0 auto;width:-webkit-fit-content;width:fit-content;top:12px;z-index:2147483646;box-sizing:border-box;display:flex;align-items:center;gap:8px;direction:rtl;background:#0b1a45;color:#fff;padding:10px 16px;border-radius:14px;font:700 15px/1.45 Tahoma,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35);pointer-events:none;opacity:0;transform:translateY(-20px);transition:opacity .3s,transform .3s}' +
        '#rpFlash.on{opacity:1;transform:none}#rpFlash b{color:#facc15;white-space:nowrap}#rpFlash i{font-style:normal;font-size:18px;display:inline-block;animation:rpFl 1s ease-in-out infinite}' +
        '@keyframes rpFl{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}';
      document.head.appendChild(c);
    }
    flashEl = document.createElement('div'); flashEl.id = 'rpFlash';
    flashEl.innerHTML = '<i>🔔</i><span></span>';
    var t = flashEl.children[1];
    t.appendChild(document.createTextNode('اضغط '));
    var bb = document.createElement('b'); bb.textContent = '«\u2066' + label + '\u2069»'; t.appendChild(bb);
    t.appendChild(document.createTextNode(' باش توصلك الإشعارات'));
    /* تهبط تحت الهيدر متاع الموقع باش ما تغطّيش اللوغو */
    var top = 90;
    try {
      var hs = ['.site-header', '#rf-top'];
      for (var i = 0; i < hs.length; i++) { var h = document.querySelector(hs[i]); if (h) { var r = h.getBoundingClientRect(); if (r.height) { top = Math.max(12, Math.min(r.bottom + 12, 220)); break; } } }
    } catch(e){}
    flashEl.style.top = top + 'px';
    document.body.appendChild(flashEl);
    var f = flashEl; requestAnimationFrame(function(){ requestAnimationFrame(function(){ f.className = 'on'; }); });
  }
  function hideFlash(){ if (!flashEl) return; var f = flashEl; flashEl = null; f.className = ''; setTimeout(function(){ f.remove(); }, 300); }
  function hideHint(){
    hideFlash();
    if (hintEl) { var h = hintEl; hintEl = null; h.className = ''; setTimeout(function(){ h.remove(); if (!hintEl) { var c = document.getElementById('rpHintCss'); if (c) c.remove(); } }, 300); }
  }

  function isMobile(){
    try { if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') return navigator.userAgentData.mobile; } catch(e){}
    return /Android|Mobi|iPhone|iPad|iPod/i.test(navigator.userAgent);
  }

  /* الإشعارات محظورة: شرح فكّ الحظر من أيقونة إعدادات الموقع (مرة كل 14 يوماً) */
  function blockedCard(){
    var k = 'rp_blk', last = 0;
    try{ last = +localStorage.getItem(k) || 0; }catch(e){}
    if (!force && Date.now() - last < 14 * 864e5) return;
    var side = (/^(ar|fa|he|ur)/i.test(navigator.language || '')) ? 'يمين' : 'يسار';
    var steps = isMobile()
      ? '<li>اضغط على الأيقونة <span class="k">⚙</span> بجانب عنوان الموقع في الأعلى</li><li>اختر <span class="k">الأذونات</span> ثم <span class="k">الإشعارات</span></li><li>فعّل <span class="k">السماح</span> ثم أعد تحميل الصفحة</li>'
      : '<li>اضغط على الأيقونة <span class="k">⚙</span> على ' + side + ' عنوان الموقع في الأعلى</li><li>بجانب <span class="k">الإشعارات</span> اختر <span class="k">السماح</span></li><li>أعد تحميل الصفحة</li>';
    setTimeout(function(){
      var c = document.createElement('style');
      c.textContent =
        '#rpBlk{position:fixed;left:10px;right:10px;bottom:-400px;max-width:460px;margin:0 auto;z-index:2147483646;direction:rtl;background:rgba(255,255,255,.72);-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);border:1px solid rgba(255,255,255,.7);color:#111;' +
        'border-radius:24px;box-shadow:0 10px 40px rgba(0,0,0,.28);padding:20px 18px calc(16px + env(safe-area-inset-bottom));font-family:-apple-system,Roboto,"Segoe UI",Tahoma,Arial,sans-serif;transition:bottom .4s ease}' +
        '#rpBlk.on{bottom:10px}' +
        '#rpBlk h4{margin:0 0 6px;font-size:17px;font-weight:800}' +
        '#rpBlk p{margin:0 0 10px;font-size:14px;color:#333;line-height:1.6}' +
        '#rpBlk ol{margin:0;padding:0 20px 0 0;font-size:14.5px;line-height:2}' +
        '#rpBlk .k{display:inline-block;padding:0 6px;border-radius:6px;background:#eaf2fb;color:#0a66c2;font-weight:700}' +
        '#rpBlk .x{position:absolute;top:10px;left:12px;width:30px;height:30px;border:0;border-radius:50%;background:#f1f3f6;color:#555;font-size:15px;padding:0;cursor:pointer}' +
        '@media (prefers-color-scheme:dark){#rpBlk{background:rgba(28,31,40,.6);border-color:rgba(255,255,255,.12);color:#eee}#rpBlk p{color:#aaa}#rpBlk .k{background:#263445;color:#7cc4ff}#rpBlk .x{background:#2a2f39;color:#ccc}}';
      document.head.appendChild(c);
      var d = document.createElement('div'); d.id = 'rpBlk';
      d.innerHTML = '<button class="x" type="button" aria-label="إغلاق">✕</button>' +
        '<h4>🔕 الإشعارات محظورة لهذا الموقع</h4>' +
        '<p>لتصلك أخبار رفراف والطقس، فكّ الحظر هكذا:</p><ol>' + steps + '</ol>';
      document.body.appendChild(d);
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ d.className = 'on'; }); });
      d.querySelector('.x').onclick = function(){
        try{ localStorage.setItem(k, String(Date.now())); }catch(e){}
        d.className = ''; setTimeout(function(){ d.remove(); c.remove(); }, 450);
      };
    }, force ? 300 : 4000);
  }

  function isIOS(){ var ua = navigator.userAgent; return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isSafari(){ var ua = navigator.userAgent; return isIOS() || (/Safari/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/.test(ua)); }

  /* لوحة الآيفون: شرح التثبيت على الشاشة الرئيسية لتفعيل الإشعارات (مرة كل 7 أيام) */
  function iosSheet(){
    var k = 'rp_ios_tip', last = 0;
    try{ last = +localStorage.getItem(k) || 0; }catch(e){}
    if (!force && Date.now() - last < 7 * 864e5) return;
    setTimeout(function(){
      var c = document.createElement('style');
      c.textContent =
        '#rpIos{position:fixed;left:10px;right:10px;bottom:-400px;max-width:460px;margin:0 auto;z-index:2147483646;direction:rtl;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);border:1px solid rgba(255,255,255,.7);color:#111;' +
        'border-radius:24px;box-shadow:0 10px 40px rgba(0,0,0,.28);padding:20px 18px calc(16px + env(safe-area-inset-bottom));font-family:-apple-system,"SF Pro Text",Tahoma,Arial,sans-serif;transition:bottom .4s ease}' +
        '#rpIos.on{bottom:10px}' +
        '#rpIos h4{margin:0 0 6px;font-size:18px;font-weight:800;display:flex;align-items:center;gap:8px}' +
        '#rpIos p{margin:0 0 12px;font-size:14px;color:#333;line-height:1.6}' +
        '#rpIos ol{margin:0;padding:0 20px 0 0;font-size:15px;line-height:2}' +
        '#rpIos .k{display:inline-block;padding:0 6px;border-radius:6px;background:#eaf2fb;color:#0a66c2;font-weight:700}' +
        '#rpIos .x{position:absolute;top:10px;left:12px;width:30px;height:30px;border:0;border-radius:50%;background:#f1f3f6;color:#555;font-size:15px;padding:0;cursor:pointer}' +
        '@media (prefers-color-scheme:dark){#rpIos{background:rgba(28,31,40,.6);border-color:rgba(255,255,255,.12);color:#eee}#rpIos p{color:#aaa}#rpIos .k{background:#263445;color:#7cc4ff}#rpIos .x{background:#2a2f39;color:#ccc}}';
      document.head.appendChild(c);
      var d = document.createElement('div'); d.id = 'rpIos';
      d.innerHTML = '<button class="x" type="button" aria-label="إغلاق">✕</button>' +
        '<h4>🔔 إشعارات رفراف على الآيفون</h4>' +
        '<p>آبل تسمح بالإشعارات فقط بعد إضافة الموقع إلى الشاشة الرئيسية:</p>' +
        '<ol><li>اضغط زر المشاركة <span class="k">⎋</span> في الأسفل</li>' +
        '<li>اختر <span class="k">إضافة إلى الشاشة الرئيسية</span></li>' +
        '<li>افتح <b>رفراف</b> من الشاشة الرئيسية واضغط <span class="k">السماح</span></li></ol>';
      document.body.appendChild(d);
      requestAnimationFrame(function(){ requestAnimationFrame(function(){ d.className = 'on'; }); });
      d.querySelector('.x').onclick = function(){
        try{ localStorage.setItem(k, String(Date.now())); }catch(e){}
        d.className = ''; setTimeout(function(){ d.remove(); }, 450);
      };
    }, force ? 500 : 3000);
  }

  /* بطاقة Safari: «فعّل الإشعارات» + زر (الضغط على الزر = إذن صالح عند Apple) */
  function safariCard(onYes){
    var c = document.createElement('style');
    c.textContent =
      '#rpSf{position:fixed;left:10px;right:10px;bottom:-300px;max-width:460px;margin:0 auto;z-index:2147483646;direction:rtl;background:rgba(255,255,255,.62);-webkit-backdrop-filter:blur(22px) saturate(1.8);backdrop-filter:blur(22px) saturate(1.8);border:1px solid rgba(255,255,255,.7);color:#111;' +
      'border-radius:22px;box-shadow:0 10px 40px rgba(0,0,0,.28);padding:16px;display:flex;align-items:center;gap:12px;' +
      'font-family:-apple-system,"SF Pro Text",Tahoma,Arial,sans-serif;transition:bottom .4s ease}' +
      '#rpSf.on{bottom:calc(10px + env(safe-area-inset-bottom))}' +
      '#rpSf .b{flex:0 0 44px;height:44px;border-radius:50%;background:#0077b6;display:flex;align-items:center;justify-content:center;font-size:22px}' +
      '#rpSf .t{flex:1;min-width:0;font-size:15px;line-height:1.5}' +
      '#rpSf .t b{display:block;font-size:16px}' +
      '#rpSf .t span{color:#444;font-size:13px}' +
      '#rpSf .y{flex:none;border:0;border-radius:12px;background:#0077b6;color:#fff;font-weight:700;font-size:15px;padding:11px 16px;font-family:inherit;cursor:pointer}' +
      '#rpSf .x{position:absolute;top:-10px;left:-4px;width:28px;height:28px;border:0;border-radius:50%;background:#333;color:#fff;font-size:13px;padding:0;cursor:pointer}' +
      '@media (prefers-color-scheme:dark){#rpSf{background:rgba(28,31,40,.6);border-color:rgba(255,255,255,.12);color:#eee}#rpSf .t span{color:#bbb}}';
    document.head.appendChild(c);
    var d = document.createElement('div'); d.id = 'rpSf';
    d.innerHTML = '<button class="x" type="button" aria-label="إغلاق">✕</button><div class="b">🔔</div>' +
      '<div class="t"><b>إشعارات رفراف</b><span>آخر الأخبار والطقس فور نشرها</span></div>' +
      '<button class="y" type="button">تفعيل</button>';
    document.body.appendChild(d);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ d.className = 'on'; }); });
    function close(){ d.className = ''; setTimeout(function(){ d.remove(); }, 450); }
    d.querySelector('.y').onclick = function(){ close(); onYes(); };
    d.querySelector('.x').onclick = function(){ save({ later: Date.now() }); close(); };
  }

  function toast(msg){
    var d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(20,22,30,.6);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.18);color:#fff;padding:12px 18px;border-radius:14px;font:600 15px Tahoma,Arial,sans-serif;z-index:2147483647;direction:rtl;box-shadow:0 6px 20px rgba(0,0,0,.25)';
    document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 3000);
  }

  /* SHOW_BUTTON: زر صلب (موش زجاج) يهبط من فوق في وسط الشاشة */
  var btnEl = null;
  function hideBtn(){ if (!btnEl) return; var b = btnEl; btnEl = null; b.style.opacity = '0'; b.style.transform = 'translate(-50%,-90px)'; setTimeout(function(){ b.remove(); }, 300); }
  function showBtn(onClick){
    if (!SHOW_BUTTON || btnEl) return;
    var k = 'rp_btn_x'; var x = 0; try{ x = +localStorage.getItem(k) || 0; }catch(e){}
    if (!force && x && Date.now() - x < 3 * 86400000) return; /* سكّرها بـ ✕ → ترجع بعد 3 أيام */
    if (!document.getElementById('rp-btn-css')) {
      var c = document.createElement('style'); c.id = 'rp-btn-css';
      c.textContent = '#rp-btn{position:fixed;left:50%;top:10px;white-space:nowrap;z-index:2147483646;display:flex;align-items:center;gap:8px;direction:rtl;background:' + BTN_COLOR + ';color:#fff;border:0;border-radius:999px;padding:10px 16px 10px 12px;font:700 14px Tahoma,Arial,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.28);cursor:pointer;transition:opacity .3s,transform .3s;opacity:0;transform:translate(-50%,-90px);-webkit-tap-highlight-color:transparent}' +
        '#rp-btn.on{opacity:1;transform:translate(-50%,0)}#rp-btn .b{font-size:18px;display:inline-block;transform-origin:50% 0;animation:rpRing 2.4s ease-in-out infinite}' +
        '#rp-btn .x{position:absolute;top:-7px;right:-7px;width:20px;height:20px;border-radius:50%;background:#fff;color:#334155;font:700 12px/20px Arial;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.3)}' +
        '@keyframes rpRing{0%,60%,100%{transform:rotate(0)}65%{transform:rotate(18deg)}70%{transform:rotate(-16deg)}75%{transform:rotate(12deg)}80%{transform:rotate(-8deg)}85%{transform:rotate(4deg)}}' +
        '@media (min-width:900px){#rp-btn{top:14px;font-size:15px}}';
      document.head.appendChild(c);
    }
    var b = document.createElement('button'); b.id = 'rp-btn'; b.type = 'button';
    b.innerHTML = '<span class="b">🔔</span><span></span><span class="x" aria-label="إغلاق">✕</span>';
    b.children[1].textContent = BTN_TEXT;
    b.addEventListener('click', function(e){
      e.stopPropagation();
      if (e.target.className === 'x') { try{ localStorage.setItem(k, String(Date.now())); }catch(z){} hideBtn(); return; }
      onClick();
    });
    document.body.appendChild(b); btnEl = b;
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ b.className = 'on'; }); });
  }

  /* 🔔 صغير بجنب «النشرة · météo» في الشريط الفوقاني. يطلع كان الإشعارات موش مفعّلة، ويختفي نهائياً كي يقبل */
  var SHOW_BELL = true;
  var bellEl = null;
  function hideBell(){ if (!bellEl) return; var b = bellEl; bellEl = null; b.style.transform = 'scale(0)'; b.style.opacity = '0'; setTimeout(function(){ b.remove(); }, 250); }
  function showBell(onClick){
    if (!SHOW_BELL || bellEl) return;
    var put = function(){
      if (bellEl || Notification.permission !== 'default') return;
      var wx = document.getElementById('rf-wx');
      var right = wx && wx.parentNode;
      if (!right) return;
      if (!document.getElementById('rp-bell-css')) {
        var c = document.createElement('style'); c.id = 'rp-bell-css';
        c.textContent = '#rp-bell{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;margin-inline-start:6px;padding:0;border:0;border-radius:50%;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.22);font-size:14px;line-height:1;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .25s,opacity .25s}' +
          '#rp-bell i{font-style:normal;display:inline-block;transform-origin:50% 10%;animation:rpBell 3s ease-in-out infinite}' +
          '#rp-bell:after{content:"";position:absolute;top:1px;right:1px;width:7px;height:7px;border-radius:50%;background:#e11d48;border:1.5px solid #fff}' +
          '#rp-bell:active{transform:scale(.9)}' +
          'html.is-dark #rp-bell,html.tfm-dark #rp-bell{background:#1e293b}html.is-dark #rp-bell:after,html.tfm-dark #rp-bell:after{border-color:#1e293b}' +
          '@media (max-width:360px){#rp-bell{width:23px;height:23px;font-size:12px;margin-inline-start:4px}}' +
          '@keyframes rpBell{0%,70%,100%{transform:rotate(0)}74%{transform:rotate(16deg)}78%{transform:rotate(-14deg)}82%{transform:rotate(10deg)}86%{transform:rotate(-6deg)}90%{transform:rotate(3deg)}}';
        document.head.appendChild(c);
      }
      var b = document.createElement('button'); b.id = 'rp-bell'; b.type = 'button';
      b.setAttribute('aria-label', 'فعّل الإشعارات'); b.title = 'فعّل الإشعارات';
      b.innerHTML = '<i aria-hidden="true">🔔</i>';
      b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); hideBellHint(); onClick(); }); /* stopPropagation: ما يحلّش النشرة */
      b.addEventListener('keydown', function(e){ e.stopPropagation(); });
      if (wx.nextSibling) right.insertBefore(b, wx.nextSibling); else right.appendChild(b);
      bellEl = b;
    };
    put();
    if (!bellEl) document.addEventListener('DOMContentLoaded', put);
  }

  /* تلميح الجرس: كي النافذة تتسكّر بلاش اختيار (ولا ما طلعتش)، رسالة تحت الهيدر + فلاش نقاط يطلع للجرس، 6 ثواني */
  var SHOW_BELL_HINT = true;
  var bhEl = null, bhT = null;
  function hideBellHint(){ clearTimeout(bhT); if (!bhEl) return; var h = bhEl; bhEl = null; h.style.opacity = '0'; if (bellEl) bellEl.classList.remove('rp-pulse'); setTimeout(function(){ h.remove(); }, 300); }
  function showBellHint(){
    if (!SHOW_BELL_HINT || bhEl || !bellEl || Notification.permission !== 'default') return;
    try { if (sessionStorage.getItem('rp_bh')) return; } catch(e){}
    var r = bellEl.getBoundingClientRect();
    if (r.bottom <= 0 || r.top > window.innerHeight) return; /* الجرس موش باين (الزائر نزل لوطة) */
    try { sessionStorage.setItem('rp_bh', '1'); } catch(e){} /* مرة وحدة في الزيارة */
    var lang = navigator.language || '';
    var label = /^fr/i.test(lang) ? 'Autoriser' : (/^(ar|fa|he|ur)/i.test(lang) ? 'السماح' : 'Allow');
    var top = r.bottom + 70;
    try { var h = document.querySelector('.site-header'); if (h) { var hr = h.getBoundingClientRect(); if (hr.height && hr.bottom > top - 20) top = Math.min(hr.bottom + 12, 240); } } catch(e){}
    top = Math.max(top, r.bottom + 50);
    if (!document.getElementById('rpBhCss')) {
      var c = document.createElement('style'); c.id = 'rpBhCss';
      c.textContent = '#rpBh{position:fixed;inset:0;z-index:2147483646;pointer-events:none;transition:opacity .3s;opacity:0}#rpBh.on{opacity:1}' +
        '#rpBh .m{position:absolute;left:12px;right:12px;margin:0 auto;width:-webkit-fit-content;width:fit-content;box-sizing:border-box;display:flex;align-items:center;gap:8px;direction:rtl;background:#0b1a45;color:#fff;padding:10px 16px;border-radius:14px;font:700 15px/1.45 Tahoma,Arial,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)}' +
        '#rpBh .m b{color:#facc15;white-space:nowrap}#rpBh svg{position:absolute;left:0;overflow:visible}' +
        '#rpBh .dt{stroke-dasharray:0 11;stroke-linecap:round;animation:rpBhD 1s linear infinite}#rpBh .ch{animation:rpBhC 1s ease-in-out infinite}' +
        '@keyframes rpBhD{to{stroke-dashoffset:-22}}@keyframes rpBhC{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}' +
        '#rp-bell.rp-pulse{box-shadow:0 0 0 0 rgba(225,29,72,.6);animation:rpBhP 1.2s ease-out infinite}@keyframes rpBhP{0%{box-shadow:0 0 0 0 rgba(225,29,72,.6)}100%{box-shadow:0 0 0 12px rgba(225,29,72,0)}}';
      document.head.appendChild(c);
    }
    var d = document.createElement('div'); d.id = 'rpBh';
    var m = document.createElement('div'); m.className = 'm'; m.style.top = top + 'px';
    m.appendChild(document.createTextNode('اضغط على الجرس 🔔 وبعدها '));
    var bb = document.createElement('b'); bb.textContent = '«\u2066' + label + '\u2069»'; m.appendChild(bb);
    d.appendChild(m); document.body.appendChild(d); bhEl = d;
    /* الفلاش: من فوق الرسالة لين تحت الجرس */
    var mr = m.getBoundingClientRect();
    var ex = r.left + r.width / 2, ey = r.bottom + 4;
    var sx = Math.max(mr.left + 30, Math.min(mr.right - 30, ex + (ex > window.innerWidth / 2 ? -60 : 60))), sy = top - 4;
    var hgt = sy - ey;
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', window.innerWidth); svg.setAttribute('height', Math.max(hgt, 1)); svg.style.top = ey + 'px';
    var path = document.createElementNS(NS, 'path'); path.setAttribute('class', 'dt'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#e11d48'); path.setAttribute('stroke-width', '4');
    path.setAttribute('d', 'M' + sx + ' ' + hgt + ' C ' + sx + ' ' + (hgt * 0.35) + ', ' + ex + ' ' + (hgt * 0.6) + ', ' + ex + ' 10');
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ch');
    var ch = document.createElementNS(NS, 'path'); ch.setAttribute('fill', 'none'); ch.setAttribute('stroke', '#e11d48'); ch.setAttribute('stroke-width', '5'); ch.setAttribute('stroke-linecap', 'round'); ch.setAttribute('stroke-linejoin', 'round');
    ch.setAttribute('d', 'M' + (ex - 10) + ' 14 L' + ex + ' 3 L' + (ex + 10) + ' 14');
    g.appendChild(ch); svg.appendChild(path); svg.appendChild(g); d.appendChild(svg);
    bellEl.classList.add('rp-pulse');
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ if (bhEl === d) d.className = 'on'; }); });
    bhT = setTimeout(hideBellHint, FLASH_SECONDS * 1000);
    window.addEventListener('scroll', hideBellHint, { once: true, passive: true });
  }

  function start(){
    /* الآيفون في Safari العادي: Apple لا تسمح بالإشعارات إلا بعد تثبيت الموقع على الشاشة الرئيسية */
    if (!supported()) { if (isIOS() && !NATIVE_ONLY) iosSheet(); return; }

    /* سبق السماح: نتأكد مرة واحدة أن الرمز محفوظ */
    if (Notification.permission === 'granted') {
      var has = null, inf = null; try{ has = localStorage.getItem('pn_fs'); inf = localStorage.getItem('pn_info'); }catch(e){}
      /* مرة في النهار: getToken (Firebase يجدّد الرمز كي يتبدّل) + نثبتو إنو محفوظ. قبل كان يتعمل مرة وحدة برك → رموز قديمة ما يوصلهاش شي */
      if (has) { try { caches.open('rp-meta').then(function(c){ return c.put('/__rp_tok', new Response(has)); }).catch(function(){}); } catch(e){} }
      var chk = 0, ep0 = null; try{ chk = +localStorage.getItem('pn_chk') || 0; ep0 = localStorage.getItem('pn_ep'); }catch(e){}
      /* بعد حذف التطبيق وتنصيبو، ولا كي يتسكّر الإذن ويرجع، Chrome يعمل اشتراك push جديد = رمز جديد، أما localStorage يقعد بالرمز القديم.
         قبل كنا نستناو الفحص اليومي (حتى 24 ساعة بلا إشعارات). توّا نقارنو عنوان الاشتراك (endpoint) في كل زيارة، بلا إنترنت:
         تبدّل ولا ما فماش → نسجّلو الرمز الجديد توّا (والعامل يزيدو للموضوع في ظرف دقيقة). */
      var go = function(ms){
        setTimeout(function(){
          try{ localStorage.setItem('pn_chk', String(Date.now())); }catch(e){}
          subscribe().then(function(){ return curEp().then(function(ep){ try{ localStorage.setItem('pn_ep', ep || ''); }catch(e){} }); })
            .catch(function(){ try{ localStorage.removeItem('pn_chk'); }catch(x){} }); /* فشل → نعاودو في الزيارة الجاية */
        }, ms);
      };
      if (!has || Date.now() - chk > 86400000) go(has ? 4000 : 0);
      else curEp().then(function(ep){
        if (ep !== ep0) go(0);
        else if (inf !== has + '#d') loadLibs().then(function(){ return pnSaveInfo(firebase.firestore(), has); }).catch(function(){});
      });
      return;
    }
    if (Notification.permission === 'denied') { if (!isMobile() && !NATIVE_ONLY) blockedCard(); return; }

    var st = get();
    var quiet = !force && st.later && Date.now() - st.later < 86400000; /* أُغلقت النافذة بدون اختيار → الطلب الأوتوماتيكي يرجع بعد يوم، أما الزر يبقى */

    /* نافذة Chrome الأصلية + شاشة الإرشاد */
    var asked = false, tries = 0;
    function ask(e){
      if (e && e.target && e.target.closest && e.target.closest('#rp-btn,#rp-bell,.rpos')) return; /* الزر عندو خدمتو وحدو */
      var fromBell = !!(e && e.bell);
      if (asked || Notification.permission !== 'default') return;
      asked = true; tries++;
      off();
      loadLibs().catch(function(){}); /* تحميل مسبق */
      save({ later: Date.now() }); /* إن لم يختر شيئاً: لا نطلب مرة أخرى قبل يوم (يُستبدل بـ done عند الاختيار) */
      var p = Notification.requestPermission();
      var finished = false, poll = null;
      function result(perm){
        if (finished) return;
        if (perm === 'granted') {
          finished = true; stop(); hideGuide(); hideHint(); hideBtn(); hideBell(); save({ done: 1 });
          subscribe().then(function(){ if (!NATIVE_ONLY) toast('تم تفعيل الإشعارات ✅'); })
                     .catch(function(e){ console.log('[push]', e); });
        } else if (perm === 'denied') {
          finished = true; stop(); hideGuide(); hideHint(); hideBtn(); hideBell(); save({ done: 1 });
        }
        /* 'default' = الشريط ما زال في الأعلى أو صغُر بجانب العنوان → شاشة الإرشاد تبقى */
      }
      function stop(){ clearTimeout(gT); clearTimeout(hT); if (poll) clearInterval(poll); poll = null; }
      /* شاشة الإرشاد: في Google Chrome فقط؛ باقي المتصفحات تكتفي بنافذتها العادية */
      var hT = null;
      var SHOW_HINT = false; /* true = شريط أكحل + فلاش صفراء تورّي «Autoriser». false = بلاش */
      var gT = NATIVE_ONLY ? (!SHOW_HINT && !SHOW_FLASH ? null : setTimeout(function(){
        if (finished || Notification.permission !== 'default') return;
        if (SHOW_HINT) { showHint(); hT = setTimeout(hideHint, 60000); } /* احتياط برك */
        else { showFlash(); hT = setTimeout(hideFlash, FLASH_SECONDS * 1000); }
      }, 250)) : !isChrome() ? null : setTimeout(function(){
        if (finished || Notification.permission !== 'default') return;
        showGuide(function(){ clearTimeout(hT); });
        /* تختفي مع اختفاء شريط Chrome تقريباً (المراقبة تستمر: إن ضغط «السماح» لاحقاً يُسجَّل) */
        hT = setTimeout(hideGuide, G_SECONDS * 1000);
      }, 700);
      /* مراقبة الإذن: Chrome قد يُرجع الطلب فوراً مع الشريط الصغير، فنتابع التغيير بأنفسنا */
      poll = setInterval(function(){ result(Notification.permission); }, 800);
      setTimeout(function(){ if (poll) { clearInterval(poll); poll = null; } }, 180000); /* نوقف المراقبة بعد 3 دقائق */
      try {
        navigator.permissions.query({ name: 'notifications' }).then(function(ps){
          ps.onchange = function(){ result(Notification.permission); };
        }).catch(function(){});
      } catch(e){}
      (p && p.then ? p : Promise.resolve(Notification.permission)).then(function(perm){
        hideHint(); clearTimeout(gT); /* نافذة المتصفح تسكّرت (قبول، رفض، ولا اختفت وحدها) → الشريط يختفي معاها */
        result(perm);
        /* الطلب الأوتوماتيكي تسكّر ولا تخبّى (🔕) → نعاودو مرة وحدة مع أول ضغطة */
        if (!finished && Notification.permission === 'default' && tries < 2 && !isSafari()) { finished = true; stop(); hideHint(); asked = false; listen(); }
        /* سكّرها بلاش ما يختار → نورّيه الجرس */
        if (Notification.permission === 'default') setTimeout(showBellHint, 500);
      });
    }
    function listen(){
      document.addEventListener('click', ask, true);
      document.addEventListener('touchend', ask, true);
    }
    function off(){
      document.removeEventListener('click', ask, true);
      document.removeEventListener('touchend', ask, true);
    }
    /* Safari (تطبيق الآيفون المثبّت أو Mac): يقبل الطلب فقط بعد ضغطة حقيقية على زر،
       ولمسة التمرير لا تكفي → بطاقة صغيرة فيها زر «تفعيل» تظهر بعد ثانية */
    /* الزر: ضغطة حقيقية → المتصفح يقبل يطلع النافذة ديما (حتى Safari و Firefox) */
    showBtn(function(){ asked = false; ask(); });
    showBell(function(){ asked = false; ask({ bell: true }); });
    window.rpPushAsk = function(){ asked = false; ask({ bell: true }); }; /* زر «🔔 يفعّل الإشعارات» في الـ popup والتنبيه (onsite.js) */
    if (quiet) { setTimeout(showBellHint, 1200); return; } /* ما نطلبوش وحدنا اليوم → نورّيوه الجرس */
    if (isSafari()) { if (!SHOW_BUTTON) setTimeout(function(){ safariCard(ask); }, force ? 300 : 1000); return; }
    /* Chrome وغيره: أول لمسة/نقرة في الصفحة، أو بعد 3 ثوانٍ مثل جوهرة FM */
    listen();
    /* AUTO_ASK: النافذة تطلع وحدها بلاش ضغطة */
    if (NATIVE_ONLY && AUTO_ASK) setTimeout(ask, force ? 300 : AUTO_DELAY);
    /* NATIVE_ONLY: نطلبو كان بعد لمسة حقيقية، وإلا Chrome يخبّي النافذة ويحط 🔕 جنب العنوان */
    if (!NATIVE_ONLY) setTimeout(ask, force ? 300 : 3000);
  }

  window.rpShowGuide = showGuide; /* للمعاينة فقط */

  /* تشخيص: حلّ السيت بـ ?rpdebug → مربّع فيه حالة الإشعارات في هذا التليفون */
  if (/[?&]rpdebug/.test(location.search)) setTimeout(function(){
    var out = [], add = function(k, v){ out.push(k + ': ' + v); };
    var tok = ''; try{ tok = localStorage.getItem('pn_fs') || ''; }catch(e){}
    add('الإذن', ('Notification' in window) ? Notification.permission : 'ما فماش');
    add('الرمز المحفوظ', tok ? '…' + tok.slice(-8) : '❌ ما فماش');
    add('آخر تثبيت', (function(){ try{ var c = +localStorage.getItem('pn_chk'); return c ? new Date(c).toLocaleString() : '—'; }catch(e){ return '?'; } })());
    var box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:80px;z-index:2147483647;background:#111;color:#0f0;font:12px/1.5 monospace;padding:12px;border-radius:10px;white-space:pre-wrap;direction:ltr;text-align:left';
    var show = function(){ box.textContent = out.join('\n'); };
    document.body.appendChild(box); show();
    caches.open('rp-meta').then(function(c){ return c.match('/__rp_tok'); }).then(function(r){ return r ? r.text() : ''; })
      .then(function(t){ add('رمز الـ SW (cache)', t ? '…' + t.slice(-8) + (t === tok ? ' ✅ نفس' : ' ⚠️ موش نفس') : '❌ ما فماش'); show(); })
      .catch(function(e){ add('cache', 'خطأ ' + e); show(); });
    if (('Notification' in window) && Notification.permission === 'granted') {
      add('Firestore', '⏳ نثبّت...'); show();
      subscribe().then(function(t){ out = out.filter(function(x){ return x.indexOf('Firestore') !== 0; });
        add('Firestore', (window.__rpLast || '?') + ' (…' + String(t || '').slice(-8) + ')'); show(); })
        .catch(function(e){ out = out.filter(function(x){ return x.indexOf('Firestore') !== 0; }); add('Firestore', '❌ ' + (e && (e.code || e.message))); show(); });
    }
    if (navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then(function(rs){
      if (!rs.length) { add('SW', '❌ ما فماش'); show(); return; }
      rs.forEach(function(r){
        try { r.update(); } catch(e){}
        var w = r.active || r.waiting || r.installing;
        add('SW', (w ? w.scriptURL.replace(location.origin, '') + ' [' + w.state + ']' : '?') + (r.waiting ? ' ⏳ نسخة جديدة تستنّى' : ''));
        if (w) fetch(w.scriptURL, { cache: 'no-store' }).then(function(x){ return x.text(); }).then(function(src){ add('ملف SW في السيرفر', src.indexOf('rp-meta') > -1 ? '✅ جديد' : '❌ قديم'); show(); });
      });
      show();
    });
  }, 2500);
  /* رسائل داخل الموقع (🔔 تنبيه) من اللوحة — ملف وحدو باش ما يثقّلش. ما تنحّيش السطر هذا: بلاش بيه التنبيه ما يطلعش */
  try { var os = document.createElement('script'); os.async = true; os.src = 'https://push.rafrafplage.tn/onsite.js'; (document.head || document.documentElement).appendChild(os); } catch (e) {}
  /* نبدأ فوراً (لا ننتظر تحميل كل سكربتات الصفحة والإعلانات) */
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
