/* نافذة glass «إشعارات رفراف» — يتحط على push.rafrafplage.tn/rafraf-popup.js
   وفي Blogger سطر واحد: <script src='https://push.rafrafplage.tn/rafraf-popup.js' defer></script>
   للتجربة: ?rptest */
(function(){
  var SHOW_AFTER = 10000;  // تطلع بعد 10 ثواني، وتقعد حتى يضغط «اشترك» ولا ✕
  var AGAIN_DAYS = 3;      // كان سكّرها بـ ✕ ما تطلعش قبل 3 أيام
  var FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
  // كان www.rafrafplage.tn ما يقدّمش /config.js و /firebase-messaging-sw.js (Blogger بلاش Worker)،
  // نحلّو صفحة الاشتراك على push.rafrafplage.tn عوض
  var FALLBACK = 'https://push.rafrafplage.tn/';
  var K = 'rafraf_glass';
  var test = location.search.indexOf('rptest') !== -1;

  var ok = ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  if (test) { try { console.log('[rafraf-popup] test mode, supported =', ok, ok ? Notification.permission : ''); } catch(e) {} }
  if (!ok) {
    // الآيفون خارج التطبيق ولا متصفح فيسبوك...: ما فماش إشعارات. في وضع التجربة نقولوها بالواضح
    if (test) setTimeout(function(){ var d = document.createElement('div'); d.textContent = 'rptest: المتصفح هذا ما يدعمش الإشعارات (جرّب Google Chrome)';
      d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:20px;z-index:2147483000;background:#b91c1c;color:#fff;border-radius:12px;padding:12px;font:bold 14px Tahoma,Arial,sans-serif;text-align:center;direction:rtl';
      document.body.appendChild(d); }, 1000);
    return;
  }
  if (Notification.permission !== 'default' && !test) return;  // مشترك من قبل ولا قال لا
  try { var s = +localStorage.getItem(K) || 0; if (!test && Date.now() - s < AGAIN_DAYS * 864e5) return; } catch(e) {}

  function load(src){ return new Promise(function(ok, no){ var x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = no; document.head.appendChild(x); }); }
  var libs = null;
  function loadLibs(){
    if (!libs) libs = (window.PN_CONFIG ? Promise.resolve() : load('/config.js'))
      .then(function(){ return window.firebase ? null : load(FB + 'firebase-app-compat.js'); })
      .then(function(){ return Promise.all([load(FB + 'firebase-messaging-compat.js'), load(FB + 'firebase-firestore-compat.js')]); })
      .then(function(){ if (!firebase.apps.length) firebase.initializeApp(PN_CONFIG.firebase); });
    return libs;
  }
  function subscribe(){
    return loadLibs().then(function(){ return navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' }); })
      .then(function(reg){ return firebase.messaging().getToken({ vapidKey: PN_CONFIG.vapidKey, serviceWorkerRegistration: reg }); })
      .then(function(t){
        if (!t) throw new Error('no token');
        var saved = null; try { saved = localStorage.getItem('pn_fs'); } catch(e) {}
        if (saved === t) return pnSaveInfo(firebase.firestore(), t);
        var ua = navigator.userAgent;
        var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        return pnDeviceInfo().then(function(info){
          return firebase.firestore().collection('subscribers').doc(t).set(Object.assign({
            created: firebase.firestore.FieldValue.serverTimestamp(),
            platform: ios ? 'ios' : (/Android/i.test(ua) ? 'android' : 'desktop'),
            lang: (navigator.language || '').slice(0, 10)
          }, info));
        }).then(function(){ try { localStorage.setItem('pn_fs', t); localStorage.setItem('pn_info', t); } catch(e) {} })
          .catch(function(e){ if (e && e.code === 'permission-denied') { try { localStorage.setItem('pn_fs', t); } catch(x) {} } });
      });
  }

  var css = document.createElement('style');
  css.textContent =
    '#rfg,#rfg *{box-sizing:border-box}' +
    '#rfg{position:fixed;left:50%;top:16px;z-index:2147483000;width:calc(100% - 32px);max-width:380px;direction:rtl;font-family:Tahoma,Arial,sans-serif;' +
    'background:rgba(255,255,255,.2);-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%);' +
    'border:1px solid rgba(255,255,255,.4);border-radius:20px;box-shadow:0 10px 40px rgba(0,0,0,.25);padding:16px 16px 14px;color:#0b2540;' +
    'opacity:0;transform:translate(-50%,-24px) scale(.97);transition:opacity .35s ease,transform .35s ease}' +
    '#rfg.on{opacity:1;transform:translate(-50%,0) scale(1)}' +
    '#rfg.out{opacity:0;transform:translate(-50%,-12px) scale(.97);transition:opacity .2s ease-in,transform .2s ease-in}' +
    '#rfg .r{display:flex;align-items:center;gap:12px;padding-left:26px}' +
    '#rfg .i{flex:none;width:46px;height:46px;border-radius:14px;background:linear-gradient(135deg,#00b4d8,#0077b6);display:flex;align-items:center;justify-content:center;font-size:24px}' +
    '#rfg b{display:block;font-size:15px;margin-bottom:3px}#rfg span{font-size:13px;opacity:.85}' +
    '#rfg .go{display:block;width:100%;margin-top:12px;border:0;border-radius:12px;padding:11px;background:#0077b6;color:#fff;font:bold 15px Tahoma,Arial,sans-serif;cursor:pointer}' +
    '#rfg .x{position:absolute;top:8px;left:8px;width:28px;height:28px;border:0;border-radius:50%;background:rgba(255,255,255,.4);color:#0b2540;font-size:16px;line-height:28px;cursor:pointer;padding:0}' +
    '#rfg.top{top:245px;transition:top .4s ease,opacity .35s,transform .35s}' +
    '#rfg.top.side{left:auto;max-width:360px;transform:none}#rfg.top.side.l{left:16px}#rfg.top.side.rr{right:16px}' +
    '#rfgA{position:fixed;z-index:2147483001;width:70px;height:70px;pointer-events:none;opacity:0;transition:opacity .3s}#rfgA.on{opacity:1}' +
    '#rfgA path.d{fill:none;stroke:#0077b6;stroke-width:6;stroke-linecap:round;stroke-dasharray:.1 15;animation:rfgD 1s linear infinite}' +
    '#rfgA path.h{fill:none;stroke:#facc15;stroke-width:9;stroke-linecap:round;stroke-linejoin:round}' +
    '@keyframes rfgD{to{stroke-dashoffset:-15.1}}' +
    '#rfg .k{display:inline-block;background:#1a73e8;color:#fff;border-radius:14px;padding:1px 10px;font-weight:bold}' +
    '#rfg .tip{margin-top:10px;font-size:12.5px;opacity:.8;line-height:1.6}' +
    '#rfgT{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483000;background:rgba(21,128,61,.92);color:#fff;border-radius:14px;padding:12px 18px;font:bold 14px Tahoma,Arial,sans-serif;direction:rtl;white-space:nowrap}' +
    '@media (prefers-color-scheme:dark){#rfg{background:rgba(20,24,32,.45);border-color:rgba(255,255,255,.15);color:#f1f5f9}#rfg .x{background:rgba(255,255,255,.12);color:#eee}}';

  var box = document.createElement('div');
  box.id = 'rfg';
  box.setAttribute('role', 'dialog');
  box.innerHTML =
    '<button class="x" type="button" aria-label="سكّر">✕</button>' +
    '<div class="r"><div class="i">🔔</div><div><b>إشعارات رفراف بلاج</b><span>أخبار رفراف والبحر والطقس توصلك على تليفونك</span></div></div>' +
    '<button class="go" type="button">اشترك</button>';

  function hide(){ box.classList.add('out'); setTimeout(function(){ box.remove(); }, 220); }
  function toast(msg){ var d = document.createElement('div'); d.id = 'rfgT'; d.textContent = msg; document.body.appendChild(d); setTimeout(function(){ d.remove(); }, 3000); }

  /* وين تطلع نافذة المتصفح؟ الهاتف: فوق (يسار كان الهاتف بالعربي، يمين كان لا)
     الكمبيوتر: فوق جنب العنوان (يسار، ويمين كان Chrome بالعربي) */
  function mobile(){ return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); }
  var rtlUI = /^(ar|fa|he|ur)/i.test(navigator.language || '');
  var onLeft = mobile() ? rtlUI : !rtlUI;
  var LABEL = /^fr/i.test(navigator.language || '') ? 'Autoriser' : (/^ar/i.test(navigator.language || '') ? 'السماح' : 'Allow');
  var arrow = null, poll = null;

  function guide(){
    box.querySelector('.go').remove();
    box.querySelector('.r div:last-child').innerHTML =
      '<b>👆 اضغط <span class="k">' + LABEL + '</span> فوق</b><span>نافذة المتصفح طلعت ' + (mobile() ? 'في أعلى الشاشة' : 'في أعلى ' + (onLeft ? 'اليسار' : 'اليمين') + '، جنب العنوان') + '</span>';
    var tip = document.createElement('div'); tip.className = 'tip';
    tip.textContent = 'ما تشوفهاش؟ اضغط على 🔔 ولا 🔒 جنب عنوان الموقع، ثم «' + LABEL + '».';
    box.appendChild(tip);
    arrow = document.createElement('div'); arrow.id = 'rfgA';
    arrow.style[onLeft ? 'left' : 'right'] = mobile() ? '40px' : '60px';
    arrow.innerHTML = '<svg viewBox="0 0 70 70" width="70" height="70"><path class="d" d="M35 66 L35 16"/><path class="h" d="M18 30 L35 10 L52 30"/></svg>';
    document.body.appendChild(arrow);
    // نطلّعو النافذة متاعنا لفوق، تحت نافذة المتصفح طول، والسهم بيناتهم
    box.classList.add('top');
    if (!mobile()) box.classList.add('side', onLeft ? 'l' : 'rr');
    arrow.style.top = '172px';
    requestAnimationFrame(function(){ arrow.classList.add('on'); });
  }
  function done(p){
    if (poll) clearInterval(poll); poll = null;
    if (arrow) arrow.remove();
    hide();
    if (p === 'granted') subscribe().then(function(){ toast('✓ تم! ولّيت مشترك في إشعارات رفراف'); }).catch(function(){});
  }

  // نثبتو من توّة: الملفات موجودة على هذا الدومين ولا لا؟
  var direct = null;
  function check(u, word){ return fetch(u, { cache: 'no-store' }).then(function(r){ return r.ok ? r.text() : ''; }).then(function(t){ return t.indexOf(word) !== -1; }).catch(function(){ return false; }); }
  Promise.all([check('/config.js', 'PN_CONFIG'), check('/firebase-messaging-sw.js', 'firebase')]).then(function(a){
    direct = a[0] && a[1];
    if (test) try { console.log('[rafraf-popup] direct on this domain =', direct); } catch(e) {}
  });

  box.querySelector('.go').onclick = function(){
    if (direct === false) {   // ما ينجمش هنا: نحلّو صفحة push.rafrafplage.tn
      var w = window.open(FALLBACK, 'rafrafjoin', 'width=420,height=640');
      if (!w) location.href = FALLBACK;
      hide(); return;
    }
    loadLibs(); // نبداو نحمّلو من توّة
    guide();     // النافذة تقعد وتوري وين «Autoriser»
    var r = Notification.requestPermission();   // هنا تطلع نافذة المتصفح
    // نتابعو الإذن بروحنا (Chrome ساعات يصغّر النافذة لأيقونة جنب العنوان)
    poll = setInterval(function(){ if (Notification.permission !== 'default') done(Notification.permission); }, 700);
    setTimeout(function(){ if (poll) done('default'); }, 120000);
    if (r && r.then) r.then(function(p){ if (p !== 'default' && poll) done(p); }).catch(function(){});
  };
  box.querySelector('.x').onclick = function(){ try { localStorage.setItem(K, String(Date.now())); } catch(e) {} if (poll) { clearInterval(poll); poll = null; } if (arrow) arrow.remove(); hide(); };

  setTimeout(function(){
    if (Notification.permission !== 'default' && !test) return;
    document.body.appendChild(css); document.body.appendChild(box);
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ box.classList.add('on'); }); });
  }, test ? 1000 : SHOW_AFTER);
})();
