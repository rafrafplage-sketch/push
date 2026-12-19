importScripts('/config.js');

// ---------- إحصائيات الإشعارات (وصل / ضغط) ----------
// كل إشعار يُرسل من اللوحة يحمل رقمًا (nid). نسجّل في Firestore:
//   campaigns/{nid}/delivered  عند وصول الإشعار للجهاز
//   campaigns/{nid}/clicks     عند الضغط عليه
function pnPlatform() {
  var ua = (self.navigator && self.navigator.userAgent) || '';
  if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua))) return 'ios';
  return /Android/i.test(ua) ? 'android' : 'desktop';
}
// رمز هذا الجهاز: الصفحة (widget-direct.js) تحطّو في Cache «rp-meta». نبعثوه مع «وصل» باش الأدمن يعرف شكون يوصلو (🟢/🔴)
// 1) الرمز اللي Firebase نفسو خزّنو في IndexedDB (يخدم حتى للمشتركين القدام ومن غير ما الصفحة تتحلّ)
function pnIdbToken() {
  return new Promise(function (res) {
    try {
      var rq = indexedDB.open('firebase-messaging-database');
      rq.onerror = function () { res(''); };
      rq.onupgradeneeded = function () { try { rq.transaction.abort(); } catch (e) {} res(''); }; // ما فماش قاعدة → ما نخلقوهاش
      rq.onsuccess = function () {
        var db = rq.result;
        try {
          if (!db.objectStoreNames.contains('firebase-messaging-store')) { db.close(); return res(''); }
          var g = db.transaction('firebase-messaging-store', 'readonly').objectStore('firebase-messaging-store').getAll();
          g.onsuccess = function () {
            var v = (g.result || []).filter(function (x) { return x && x.token; })
              .sort(function (a, b) { return (b.createTime || 0) - (a.createTime || 0); })[0];
            db.close(); res(v ? v.token : '');
          };
          g.onerror = function () { db.close(); res(''); };
        } catch (e) { try { db.close(); } catch (x) {} res(''); }
      };
    } catch (e) { res(''); }
  });
}
// 2) احتياط: الرمز اللي الصفحة (widget-direct.js) حطّاتو في Cache «rp-meta»
function pnCacheToken() {
  try {
    return caches.open('rp-meta').then(function (c) { return c.match('/__rp_tok'); })
      .then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; });
  } catch (e) { return Promise.resolve(''); }
}
function pnMyToken() {
  return pnIdbToken().then(function (t) { return t || pnCacheToken(); }).catch(function () { return pnCacheToken(); });
}
function pnTrack(nid, kind) {
  if (!nid || !/^[A-Za-z0-9]{1,40}$/.test(nid)) return Promise.resolve();
  var url = 'https://firestore.googleapis.com/v1/projects/' + PN_CONFIG.firebase.projectId +
    '/databases/(default)/documents/campaigns/' + nid + '/' + kind + '?key=' + PN_CONFIG.firebase.apiKey;
  var post = function (fields) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fields }), keepalive: true });
  };
  return pnMyToken().then(function (t) {
    var f = { p: { stringValue: pnPlatform() } };
    if (t && kind === 'delivered' && t.length <= 300) f.t = { stringValue: t };
    return post(f).then(function (r) {
      // قواعد قديمة ما تعرفش t → نعاودو بلاش بيه
      if (!r.ok && f.t) { delete f.t; return post(f); }
    });
  }).catch(function () {});
}

// أيقونة سريعة (raw GitHub) + تحميل مسبق بمهلة: نرجّعو true كان الصورة وصلت في الوقت
var PN_FAST_ICON = 'https://raw.githubusercontent.com/rafrafplage-sketch/push/main/pwa/icon-192.png';
function pnPreload(url) {
  if (!url || !/^https:/i.test(url)) return Promise.resolve(false);
  var ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var t = setTimeout(function () { if (ac) ac.abort(); }, 6000);
  return fetch(url, { mode: 'no-cors', signal: ac ? ac.signal : undefined })
    .then(function (r) { clearTimeout(t); return r.type === 'opaque' || r.ok; })
    .catch(function () { clearTimeout(t); return false; });
}

// الدردشة و المباريات و إشعارات اللوحة: نوريو الإشعار ديما، حتى و الموقع محلول (Firebase يخبّيه كي تكون صفحة من الموقع قدّامك)
self.addEventListener('push', function (event) {
  var j = null;
  try { j = event.data && event.data.json(); } catch (e) {}
  var d = (j && j.data) || {};
  if (d.kind !== 'chat' && d.kind !== 'match' && !d.nid) return;
  event.stopImmediatePropagation();
  var n = (j && j.notification) || {};
  var link = d.url || (j.fcmOptions && j.fcmOptions.link) || PN_CONFIG.siteUrl;
  var tag = n.tag || d.tag || (d.kind === 'chat' ? 'chat' : d.nid) || '';
  var title = n.title || d.title || '🔔 إشعار جديد';
  var opts = function (icon, image, upd) {
    return {
      body: n.body || d.body || '',
      icon: icon || undefined,
      badge: n.badge || undefined,
      dir: 'rtl', lang: 'ar',
      image: image || undefined,
      tag: tag,
      renotify: !!tag && !upd,        // النسخة بالصورة تبدّل الأولى بلا ما ترنّ مرة أخرى
      silent: !!upd,
      vibrate: upd ? undefined : [120, 60, 120],
      data: { FCM_MSG: { data: d, fcmOptions: { link: link } } }
    };
  };
  var icon = n.icon || d.icon || '', image = d.kind === 'match' ? '' : (n.image || '');   // الماتشات: لوغو الفريق برك، بلا صورة النتيجة
  // Chrome يستنّى الصورة/الأيقونة قبل ما يورّي الإشعار. صورة الماتش (wsrv) تنجم تبطى برشا،
  // وأندرويد يقتل الـ SW قبلها → الإشعار ما يطلعش جملة. الحل: نورّيوه توّا بأيقونة سريعة،
  // وبعد نحمّلو الصورة (6 ثواني max) ونبدّلوه بنفس الـ tag.
  var fast = self.registration.showNotification(title, opts(PN_FAST_ICON, '', false));
  var rich = (tag && (icon || image)) ? fast.then(function () {
    return Promise.all([pnPreload(icon), pnPreload(image)]).then(function (ok) {
      if (!ok[0] && !ok[1]) return;
      return self.registration.showNotification(title, opts(ok[0] ? icon : PN_FAST_ICON, ok[1] ? image : '', true));
    });
  }).catch(function () {}) : fast;
  event.waitUntil(Promise.all([pnTrack(d.nid, 'delivered'), fast, rich]));
});

// وصول الإشعار (لا يمنع Firebase من عرضه)
self.addEventListener('push', function (event) {
  var nid = '';
  try { var j = event.data && event.data.json(); nid = (j && j.data && j.data.nid) || ''; } catch (e) {}
  if (nid) event.waitUntil(pnTrack(nid, 'delivered'));
});

// عند الضغط على الإشعار: فتح الرابط (حقل url في Custom data) أو الموقع الأصلي
self.addEventListener('notificationclick', function (event) {
  var d = event.notification.data || {};
  var m = d.FCM_MSG || {};
  var url = (m.data && m.data.url) || (m.fcmOptions && m.fcmOptions.link) || PN_CONFIG.siteUrl;
  var nid = (m.data && m.data.nid) || '';
  // go.html موجود فقط على push.rafrafplage.tn (لتسجيل المشترك القديم ثم فتح الرابط).
  // المشتركون من www.rafrafplage.tn مباشرة: نفتح الرابط نفسه (go.html غير موجود هناك → 404)
  if (/^push\./.test(self.location.hostname)) {
    url = self.location.origin + '/go.html?u=' + encodeURIComponent(url);
  }
  event.notification.close();
  event.stopImmediatePropagation();
  event.waitUntil(Promise.all([
    clients.openWindow(url),
    pnTrack(nid, 'clicks')
  ]));
});

importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp(PN_CONFIG.firebase);
firebase.messaging();

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
