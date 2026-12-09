/* ============================================================
   عقارات رفراف — الدردشة مع مولى الإعلان (يتحمّل وحدو من immo.js)
   الزائر يكتب إسمو و إيميلو • تصاور و فيديوهات • إشعار + إيميل
   ============================================================ */
(function () {
  'use strict';
  if (window.RFIMMO_CHAT) return;
  var U = window.RFIMMO_UI, $ = U.$, $$ = U.$$, h = U.h, esc = U.esc, ic = U.ic, toast = U.toast, store = U.store;
  var WORKER = window.RFIMMO_CHAT_API || 'https://rafraf-chat.rafraf.workers.dev';
  var VAPID = 'BHkSCkbMYUqgVV-SsIeDsP9OZLicPRaaG-hNkrcpQxnxVgvVpSCuiu5B6T0-x5gaz24U6CJZD6TvyvCI2IdN8Vw';
  var MAX_VID = 100 * 1024 * 1024;
  var SEND = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" style="transform:scaleX(-1)"><path d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12.6 2-12.6 2z"/></svg>';
  var CLIP = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.4 11.1-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>';

  /* ---------------- طبقة البيانات ---------------- */
  var D = window.RFIMMO_CHAT_MOCK || (function () {
    var A, F, AU, app, db, auth, _r;
    function ready() {
      if (_r) return _r;
      _r = Promise.all([import(U.FB + 'firebase-app.js'), import(U.FB + 'firebase-firestore.js'), import(U.FB + 'firebase-auth.js')]).then(function (m) {
        A = m[0]; F = m[1]; AU = m[2];
        app = A.getApps().filter(function (a) { return a.name === 'rfimmo'; })[0] || A.initializeApp(U.FIREBASE, 'rfimmo');
        db = F.getFirestore(app); auth = AU.getAuth(app);
        return new Promise(function (ok) { var un = AU.onAuthStateChanged(auth, function () { un(); ok(); }); });
      });
      return _r;
    }
    function me() { var u = auth && auth.currentUser, p = store('rfc_me'); return u && p && p.name && (p.email || p.owner) ? { uid: u.uid, name: p.name, photo: '', email: p.email || '', owner: !!p.owner } : null; }
    function row(s) { var d = s.data(); d.id = s.id; return d; }
    function post(path, body) {
      return auth.currentUser.getIdToken().then(function (t) {
        body.idToken = t;
        return fetch(WORKER + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: path === '/notify' }).then(function (r) { return r.json(); });
      });
    }
    return {
      ready: ready,
      user: function () { return ready().then(me); },
      signIn: function (p) {
        return ready().then(function () { return auth.currentUser || AU.signInAnonymously(auth); }).then(function () { store('rfc_me', p); return me(); });
      },
      signOut: function () { return ready().then(function () { return AU.signOut(auth); }); },
      getChat: function (cid) { return ready().then(function () { return F.getDoc(F.doc(db, 'chats', cid)); }).then(function (s) { return s.exists() ? row(s) : null; }).catch(function (e) { if (e.code === 'permission-denied') return null; throw e; }); },
      createChat: function (cid, d) { return ready().then(function () { d.created = d.lastAt = F.serverTimestamp(); return F.setDoc(F.doc(db, 'chats', cid), d); }); },
      touch: function (cid, p) { return ready().then(function () { if (p.lastAt) p.lastAt = F.serverTimestamp(); ['vRead', 'oRead'].forEach(function (k) { if (p[k]) p[k] = F.serverTimestamp(); }); return F.updateDoc(F.doc(db, 'chats', cid), p); }); },
      // مكالمات صوتية: calls/{cid} + calls/{cid}/c (ICE)
      callSet: function (cid, d) { return ready().then(function () { d.at = F.serverTimestamp(); return F.setDoc(F.doc(db, 'calls', cid), d); }); },
      callUpd: function (cid, d) { return ready().then(function () { return F.updateDoc(F.doc(db, 'calls', cid), d); }); },
      callWatch: function (cid, cb) {
        var un = function () {}, dead = false;
        ready().then(function () { if (!dead) un = F.onSnapshot(F.doc(db, 'calls', cid), function (d) { var x = d.data(); if (x) { x.id = d.id; x.atMs = x.at && x.at.toMillis ? x.at.toMillis() : Date.now(); } cb(x || null); }, function () {}); });
        return function () { dead = true; un(); };
      },
      callIn: function (uid, cb) {
        var un = function () {}, dead = false;
        ready().then(function () { if (!dead) un = F.onSnapshot(F.query(F.collection(db, 'calls'), F.where('to', '==', uid), F.limit(20)), function (r) { cb(r.docs.map(function (d) { var x = d.data(); x.id = d.id; x.atMs = x.at && x.at.toMillis ? x.at.toMillis() : Date.now(); return x; })); }, function () {}); });
        return function () { dead = true; un(); };
      },
      candAdd: function (cid, sid, c) { return ready().then(function () { return F.addDoc(F.collection(db, 'calls', cid, 'c'), { from: auth.currentUser.uid, sid: sid, c: JSON.stringify(c).slice(0, 2000) }); }); },
      candWatch: function (cid, sid, cb) {
        var un = function () {}, dead = false;
        ready().then(function () {
          if (dead) return;
          un = F.onSnapshot(F.query(F.collection(db, 'calls', cid, 'c'), F.where('sid', '==', sid)), function (r) {
            r.docChanges().forEach(function (ch) { var x = ch.doc.data(); if (ch.type === 'added' && x.from !== auth.currentUser.uid) { try { cb(JSON.parse(x.c)); } catch (e) {} } });
          }, function () {});
        });
        return function () { dead = true; un(); };
      },
      ice: function () { return post('/ice', {}).then(function (r) { return r && r.iceServers && r.iceServers.length ? r.iceServers : null; }).catch(function () { return null; }); },
      callPush: function (cid) { return post('/callpush', { chat: cid }).catch(function () {}); },
      // متصل / يكتب: presence/{uid} {at, off, typ}
      pres: function (off, typ) { return ready().then(function () { var u = auth.currentUser; if (!u) return; return F.setDoc(F.doc(db, 'presence', u.uid), { at: F.serverTimestamp(), off: !!off, typ: typ || '' }); }); },
      watchPres: function (uid, cb) {
        var un = function () {}, dead = false;
        ready().then(function () { if (!dead) un = F.onSnapshot(F.doc(db, 'presence', uid), function (d) { var x = d.data(); cb(x ? { at: x.at && x.at.toMillis ? x.at.toMillis() : 0, off: !!x.off, typ: x.typ || '' } : null); }, function () {}); });
        return function () { dead = true; un(); };
      },
      msgs: function (cid, cb, err) {
        var un = function () {};
        ready().then(function () { un = F.onSnapshot(F.query(F.collection(db, 'chats', cid, 'msgs'), F.orderBy('at'), F.limitToLast(200)), function (r) { cb(r.docs.map(row)); }, err); });
        return function () { un(); };
      },
      send: function (cid, m) { return ready().then(function () { m.at = F.serverTimestamp(); return F.addDoc(F.collection(db, 'chats', cid, 'msgs'), m); }); },
      mine: function (uid, cb) {
        var a = [], b = [], uns = [];
        ready().then(function () {
          // دردشات إعلانات تفسخت: ما نورّيوهمش
          var live = {};
          function emit() {
            var all = a.concat(b), need = all.filter(function (c) { return !(c.ad in live); }).map(function (c) { return c.ad; }).filter(function (x, i, l) { return l.indexOf(x) === i; });
            Promise.all(need.map(function (ad) { live[ad] = true; return F.getDoc(F.doc(db, 'ads', ad)).then(function (d) { live[ad] = d.exists(); }).catch(function () {}); }))
              .then(function () { cb(a.concat(b).filter(function (c) { return live[c.ad] !== false; })); });
          }
          function q(f, set) { return F.onSnapshot(F.query(F.collection(db, 'chats'), F.where(f, '==', uid), F.limit(100)), function (r) { set(r.docs.map(row)); emit(); }, function () {}); }
          uns.push(q('vuid', function (x) { a = x; }), q('ouid', function (x) { b = x; }));
        });
        return function () { uns.forEach(function (f) { f(); }); };
      },
      push: function (uid) {
        return ready().then(function () {
          return navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' });
        }).then(function (reg) {
          return import(U.FB + 'firebase-messaging.js').then(function (M) { return M.getToken(M.getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg }); });
        }).then(function (t) {
          if (!t) throw new Error('token');
          // نفس الاشتراك: إشعارات الرسائل + أخبار الموقع (قائمة المشتركين في لوحة push)
          var ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
          var ls = function (v) { try { if (v) localStorage.setItem('pn_fs', v); return localStorage.getItem('pn_fs'); } catch (e) { return ''; } };
          if (ls() !== t) F.setDoc(F.doc(db, 'subscribers', t), { created: F.serverTimestamp(), platform: ios ? 'ios' : (/Android/i.test(ua) ? 'android' : 'desktop'), lang: (navigator.language || '').slice(0, 10), src: 'immo-chat' })
            .then(function () { ls(t); }, function (e) { if (e && e.code === 'permission-denied') ls(t); });
          return F.setDoc(F.doc(db, 'pushTokens', uid), { t: F.arrayUnion(t), at: F.serverTimestamp() }, { merge: true });
        });
      },
      upload: function (blob, prog) {
        // فيديو كبير: نقسموه أجزاء ≤ 20MB (كل جزء يتعاود وحدو كان الإنترنت قصّت)
        var of = Math.max(1, Math.ceil(blob.size / (20 * 1024 * 1024))), PS = Math.ceil(blob.size / of);
        function one(t, body, q, base) {
          return new Promise(function (ok, no) {
            var x = new XMLHttpRequest(); x.open('POST', WORKER + '/up' + q);
            x.setRequestHeader('Authorization', 'Bearer ' + t); x.setRequestHeader('Content-Type', blob.type);
            x.upload.onprogress = function (e) { if (e.lengthComputable) prog((base + e.loaded) / blob.size); };
            x.onload = function () { try { var j = JSON.parse(x.responseText); j.ok ? ok(j) : no(new Error(j.error)); } catch (e) { no(new Error('net')); } };
            x.onerror = function () { no(new Error('net')); }; x.send(body);
          });
        }
        function tryN(f, n) { return f().catch(function (e) { if (n > 0 && e.message !== 'size' && e.message !== 'limit') return new Promise(function (r) { setTimeout(r, 1500); }).then(function () { return tryN(f, n - 1); }); throw e; }); }
        return auth.currentUser.getIdToken().then(function (t) {
          if (of === 1) return tryN(function () { return one(t, blob, '', 0); }, 1);
          var id = '', k = 0;
          function next() {
            var a = k * PS, part = blob.slice(a, Math.min(blob.size, a + PS), blob.type), q = '?of=' + of + '&part=' + k + (id ? '&id=' + id : '');
            return tryN(function () { return one(t, part, q, a); }, 2).then(function (j) {
              if (k === 0) id = j.url ? '' : j.id;
              k++; return k < of ? next() : j;
            });
          }
          return next();
        });
      },
      notify: function (cid) { return post('/notify', { chat: cid }).catch(function () {}); },
      claim: function (ad, key) { return post('/claim', { ad: ad, key: key }); },
      pushtest: function () { return post('/pushtest', {}); },
      ownerMail: function (ad, email) { return post('/ownermail', { ad: ad, email: email }); }
    };
  })();

  /* ---------------- CSS ---------------- */
  var css = document.createElement('style');
  css.textContent = '.rfc-pop{position:fixed;top:10px;left:50%;z-index:2147483600;transform:translate(-50%,-140%);transition:transform .35s cubic-bezier(.2,.9,.3,1.2);width:min(94vw,420px);display:flex;align-items:center;gap:10px;padding:10px 12px;border:0;border-radius:18px;background:#fff;color:#0b2239;box-shadow:0 14px 36px -10px rgba(2,30,60,.45);font-family:Tajawal,system-ui,sans-serif;text-align:right;direction:rtl;cursor:pointer}.rfc-pop.on{transform:translate(-50%,0)}.rfc-pop .av{width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;background:linear-gradient(135deg,#00b4d8,#0077b6);color:#fff;font-weight:800;font-size:19px;position:relative}.rfc-pop .av:after{content:"💬";position:absolute;bottom:-4px;left:-4px;font-size:14px}.rfc-pop .tx{flex:1;min-width:0}.rfc-pop b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfc-pop small{display:block;font-size:13.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfc-pop i{font-style:normal;color:#94a3b8;padding:4px 6px}' +
    '.rfc-login{padding:26px 22px 30px;text-align:center}.rfc-login .big{width:76px;height:76px;margin:0 auto 12px;border-radius:24px;display:grid;place-items:center;background:linear-gradient(135deg,#00b4d8,#0077b6);color:#fff;font-size:36px}.rfc-login h3{margin:0 0 6px;font-size:22px;font-weight:800}.rfc-login p{margin:0 0 20px;color:var(--mut);font-size:15px}' +
    '.rfc-lb{width:100%;display:flex!important;align-items:center;justify-content:center;gap:10px;padding:14px!important;border-radius:16px!important;font-weight:800!important;font-size:16px;margin-top:10px;border:1.5px solid var(--line)!important;background:#fff!important;color:var(--ink)!important}.rfc-lb.fb{background:#1877f2!important;color:#fff!important;border-color:#1877f2!important}.rfc-lb:disabled{opacity:.6}' +
    '.rfc-note{margin-top:16px;font-size:13px;color:var(--mut)}.rfc-warn{margin:0 0 12px;padding:10px 12px;border-radius:12px;background:#fef3c7;color:#92400e;font-size:13px;font-weight:700;text-align:right}' +
    '.rfi-ov.rfc .rfi-sheet{display:flex;flex-direction:column}.rfc-head{display:flex;align-items:center;gap:10px;padding:14px 62px 12px 16px;border-bottom:1px solid var(--line);background:#fff}.rfc-head img{width:46px;height:46px;border-radius:12px!important;object-fit:cover;flex:none}.rfc-head div{min-width:0;flex:1}.rfc-head b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfc-head small{color:var(--b);font-weight:800;font-size:13px}.rfc-cb{flex:none;width:44px;height:44px;margin-left:50px;border-radius:50%;border:0;display:grid;place-items:center;background:#dcfce7;color:#16a34a;cursor:pointer}.rfc-call{position:fixed;inset:0;z-index:2147483640;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:30px 20px;background:linear-gradient(160deg,#0b2239,#0077b6);color:#fff;font-family:Tajawal,system-ui,sans-serif;direction:rtl;text-align:center;opacity:0;transition:opacity .25s}.rfc-call.on{opacity:1}.rfc-call .av{width:110px;height:110px;border-radius:50%;display:grid;place-items:center;font-size:48px;font-weight:800;background:rgba(255,255,255,.16);box-shadow:0 0 0 14px rgba(255,255,255,.06),0 0 0 30px rgba(255,255,255,.03);margin-bottom:18px}.rfc-call b{font-size:26px}.rfc-call small{font-size:15px;opacity:.8;max-width:90vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfc-call p{margin:12px 0 0;font-size:17px;min-height:24px;font-variant-numeric:tabular-nums}.rfc-call .btns{position:absolute;bottom:60px;left:0;right:0;display:flex;justify-content:center;gap:44px}.rfc-call .btns button{width:72px;height:72px;border-radius:50%;border:0;display:grid;place-items:center;color:#fff;cursor:pointer;font-size:28px}.rfc-call .btns button[hidden]{display:none}.rfc-call .no{background:#ef4444}.rfc-call .no svg{transform:rotate(135deg)}.rfc-call .ok{background:#22c55e;animation:rfcpulse 1.2s infinite}.rfc-call .mute{background:rgba(255,255,255,.18)}.rfc-call .mute.off{background:#fff;color:#0b2239}.rfc-call button:disabled{opacity:.5}@keyframes rfcpulse{50%{transform:scale(1.1)}}.rfc-st{display:block;font-style:normal;font-size:12.5px;line-height:1.3;min-height:0}.rfc-on{color:#16a34a;font-weight:800}.rfc-off{color:#94a3b8}.rfc-typ{color:#16a34a;font-weight:800}.rfc-typ i{font-style:normal;animation:rfcdot 1.2s infinite}.rfc-typ i:nth-child(2){animation-delay:.2s}.rfc-typ i:nth-child(3){animation-delay:.4s}@keyframes rfcdot{0%,60%,100%{opacity:.2}30%{opacity:1}}' +
    '.rfc-list{flex:1;overflow-y:auto;padding:14px 12px;background:#eef3f7 linear-gradient(180deg,#f3f7fa,#e9f1f6);display:flex;flex-direction:column;gap:6px;min-height:0}' +
    '.rfc-m{max-width:80%;padding:8px 12px 6px;border-radius:18px;font-size:15px;line-height:1.55;white-space:pre-wrap;word-wrap:break-word!important;overflow-wrap:break-word!important;position:relative;box-shadow:0 1px 1px rgba(0,0,0,.06)}' +
    '.rfc-m.me{align-self:flex-end;background:#0077b6;color:#fff;border-bottom-left-radius:6px}.rfc-m.them{align-self:flex-start;background:#fff;color:var(--ink);border-bottom-right-radius:6px}' +
    '.rfc-m time{display:block;font-size:11px;opacity:.7;margin-top:2px;text-align:left}.rfc-m img,.rfc-m video{display:block;max-width:100%!important;width:240px;max-height:320px;object-fit:cover;border-radius:12px!important;margin:2px 0 4px;background:#0002}' +
    '.rfc-m.up{opacity:.75}.rfc-m.up i{display:block;height:4px;border-radius:9px;background:rgba(255,255,255,.4);margin-top:6px;overflow:hidden}.rfc-m.up i:after{content:"";display:block;height:100%;width:var(--p,5%);background:#fff;transition:width .2s}' +
    '.rfc-day{align-self:center;font-size:12px;color:var(--mut);background:#fff;padding:3px 10px;border-radius:99px;margin:6px 0}.rfc-list>:first-child{margin-top:auto}.rfc-empty{margin:auto;text-align:center;color:var(--mut);padding:30px 20px;font-size:15px}.rfc-empty b{display:block;font-size:40px;margin-bottom:8px}' +
    '.rfc-bell{display:flex;align-items:center;gap:10px;margin:0 12px 8px;padding:10px 12px;border-radius:14px;background:#fff7ed;border:1px solid #fed7aa;font-size:13.5px;font-weight:700;color:#9a3412}.rfc-bell button{margin-inline-start:auto;padding:7px 12px!important;border-radius:10px!important;background:#f97316!important;color:#fff!important;font-weight:800;white-space:nowrap}' +
    '.rfc-bar{display:flex;align-items:flex-end;gap:8px;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--line)}.rfc-bar textarea{flex:1;resize:none;min-height:46px;max-height:130px;padding:11px 14px!important;border-radius:22px!important;border:1.5px solid var(--line)!important;font:inherit;font-size:16px!important;background:#f8fafc!important;color:var(--ink)!important;outline:none;box-shadow:none!important;margin:0!important}' +
    '.rfc-bar button{width:46px;height:46px;flex:none;border-radius:50%!important;display:grid!important;place-items:center}.rfc-bar .att{background:#eef6ff!important;color:var(--b)!important}.rfc-bar .snd{background:var(--b)!important;color:#fff!important}.rfc-bar .snd:disabled{opacity:.45}' +
    '.rfc-inbox{padding:8px 0 20px}.rfc-inbox h3{margin:16px 20px 8px;font-size:22px;font-weight:800}.rfc-row{display:flex!important;align-items:center;gap:12px;width:100%;padding:12px 20px!important;text-align:right;border-bottom:1px solid var(--line)!important}.rfc-row img{width:54px;height:54px;border-radius:14px!important;object-fit:cover;flex:none}.rfc-row div{flex:1;min-width:0}.rfc-row b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfc-row small{display:block;color:var(--mut);font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rfc-row em{font-style:normal;font-size:12px;color:var(--mut);flex:none}.rfc-row.new b,.rfc-row.new small{color:var(--ink);font-weight:800}.rfc-row.new em{color:#fff;background:var(--b);border-radius:99px;padding:2px 8px}' +
    '.rfc-who{display:inline-block;font-size:11.5px;font-weight:800;padding:1px 8px;border-radius:99px;margin-inline-start:6px;background:#e0f2fe;color:#075985;vertical-align:middle}.rfc-who.o{background:#dcfce7;color:#166534}.rfc-me{display:flex;align-items:center;gap:10px;margin:0 20px 6px;font-size:13px;color:var(--mut)}.rfc-me img{width:28px;height:28px;border-radius:50%!important}.rfc-me button{margin-inline-start:auto;color:var(--b)!important;font-weight:800;font-size:13px}';
  document.head.appendChild(css);

  /* ---------------- أدوات ---------------- */
  function ms(t) { return !t ? Date.now() : t.toMillis ? t.toMillis() : t.seconds ? t.seconds * 1000 : +t; }
  function hm(t) { var d = new Date(ms(t)); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function dayOf(t) { var d = new Date(ms(t)), n = new Date(); if (d.toDateString() === n.toDateString()) return 'اليوم'; n.setDate(n.getDate() - 1); if (d.toDateString() === n.toDateString()) return 'البارح'; return d.toLocaleDateString('ar-TN', { day: 'numeric', month: 'long' }); }
  function short(t) { var d = new Date(ms(t)); return d.toDateString() === new Date().toDateString() ? hm(t) : d.toLocaleDateString('ar-TN', { day: 'numeric', month: 'short' }); }
  function shrinkImg(file) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? ok({ blob: b, w: c.width, h: c.height }) : no(new Error('img')); }, 'image/jpeg', 0.82);
      };
      im.onerror = function () { no(new Error('img')); }; im.src = u;
    });
  }

  /* ---------------- الدخول ---------------- */
  function login(why, edit) {
    return D.user().then(function (u) {
      if (u && !edit) return u;
      var p = store('rfc_me') || {};
      return new Promise(function (ok, no) {
        var done = false;
        var sh = U.sheet('<form class="rfc-login" novalidate onsubmit="return false"><div class="big">💬</div><h3>' + (edit ? 'إسمك و إيميلك' : 'قبل ما تحكي') + '</h3><p>' + esc(why) + '</p>' +
          '<label class="rfi-lab">إسمك <small class="req">*</small></label><input class="rfi-in" name="name" maxlength="40" autocomplete="name" placeholder="مثلاً: أمين" value="' + esc(p.name || '') + '">' +
          '<label class="rfi-lab">إيميلك <small class="req">*</small></label><input class="rfi-in" name="email" type="email" maxlength="100" autocomplete="email" dir="ltr" style="text-align:right" placeholder="you@gmail.com" value="' + esc(p.email || '') + '">' +
          '<button class="rfi-btn pri" style="width:100%;margin-top:18px" data-go>' + (edit ? 'سجّل' : 'إبدا الدردشة') + '</button>' +
          '<div class="rfc-note">🔒 الإيميل ما يظهرش لمولى الإعلان. يوصلك فيه إيميل كي يجاوبوك.<br>🛡 إدارة الموقع تنجم تراجع الرسائل ضد السبام و التحيّل.</div></form>',
          { grab: true, onClose: function () { if (!done) no(new Error('cancel')); } });
        var f = $('form', sh.el).elements, go = $('[data-go]', sh.el);
        function bad(n, m) { f[n].classList.remove('err'); void f[n].offsetWidth; f[n].classList.add('err'); f[n].focus(); toast(m, false); }
        go.onclick = function () {
          var name = f.name.value.trim().replace(/\s+/g, ' '), email = f.email.value.trim().toLowerCase();
          if ((name.match(/[A-Za-z\u0600-\u06FF]/g) || []).length < 2 || /[0-9@<>{}]/.test(name)) return bad('name', 'اكتب إسمك (حروف برك)');
          if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return bad('email', 'الإيميل موش صحيح');
          go.disabled = true;
          D.signIn({ name: name.slice(0, 40), email: email.slice(0, 100) }).then(function (u) {
            done = true; store('rfc_on', 1); sh.close(); watch(); setTimeout(function () { ok(u); }, 420);
          }).catch(function (e) {
            go.disabled = false; console.error('[rf-chat]', e);
            toast(/operation-not-allowed|admin-restricted/.test((e && e.code) || '') ? 'الدردشة موش مفعّلة مازال (Anonymous)' : 'ما نجمناش، ثبّت في الإنترنت و عاود', false);
          });
        };
        $$('.rfi-in', sh.el).forEach(function (x) { x.addEventListener('input', function () { x.classList.remove('err'); }); x.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go.onclick(); } }); });
        setTimeout(function () { (p.name ? f.email : f.name).focus(); }, 350);
      });
    });
  }

  /* ---------------- شاشة المحادثة ---------------- */
  var hbT = 0, hbOn = false, curTyp = '';
  function beat() {
    if (hbOn) return; hbOn = true;
    var go = function () { if (document.visibilityState === 'visible') D.pres(false, curTyp).catch(function () {}); };
    go(); hbT = setInterval(go, 45000);
    document.addEventListener('visibilitychange', function () { D.pres(document.visibilityState !== 'visible', '').catch(function () {}); });
    window.addEventListener('pagehide', function () { D.pres(true, '').catch(function () {}); });
  }
  function stTxt(p, cid) {
    if (!p) return '';
    var age = Date.now() - p.at;
    if (!p.off && p.typ === cid && age < 7000) return '<span class="rfc-typ">يكتب<i>.</i><i>.</i><i>.</i></span>';
    if (!p.off && age < 100000) return '<span class="rfc-on">● متصل</span>';
    if (!p.at) return '';
    var d = new Date(p.at), today = new Date().toDateString() === d.toDateString();
    return '<span class="rfc-off">آخر ظهور ' + (today ? '' : d.getDate() + '/' + (d.getMonth() + 1) + ' ') + hm(p.at) + '</span>';
  }
  function chatView(o) {
    // o: { cid, role: 'v'|'o', chat, ad, me }
    var me = o.me, c = o.chat, other = o.role === 'v' ? 'مولى الإعلان' : (c && c.vname) || 'زائر';
    var title = (c && c.title) || (o.ad && o.ad.title) || '', thumb = (c && c.thumb) || (o.ad && o.ad.thumb) || '';
    var price = o.ad ? U.priceTxt(o.ad, true) : '';
    var sh = U.sheet('<div class="rfc-head">' + (thumb ? '<img alt="" src="' + esc(thumb) + '">' : '') + '<div><b>' + esc(title) + '</b><small>' + (price || esc(other)) + '</small><em class="rfc-st" data-st></em></div><button class="rfc-cb" data-call aria-label="عيّط" hidden>' + PH.replace(/30/g, '22') + '</button></div>' +
      '<div class="rfc-list" data-list><div class="rfc-empty"><b>👋</b>' + (o.role === 'v' ? 'إبدا المحادثة مع مولى الإعلان.<br>تنجم تبعث تصاور و فيديوهات.<br><small style="display:block;margin-top:10px;font-size:12px">🛡 إدارة الموقع تنجم تراجع الرسائل ضد السبام و التحيّل.</small>' : '…') + '</div></div>' +
      '<div data-bell></div>' +
      '<div class="rfc-bar"><button class="att" data-att aria-label="تصويرة ولا فيديو">' + CLIP + '</button><textarea rows="1" maxlength="2000" placeholder="اكتب رسالة…" data-in></textarea><button class="snd" data-snd disabled aria-label="ابعث">' + SEND + '</button>' +
      '<input type="file" accept="image/*,video/*" hidden data-file></div>', { full: true, onClose: function () { un(); kbOff(); unP(); clearInterval(stI); stopTyp(); if (curCid === o.cid) curCid = ''; } });
    curCid = o.cid;
    var el = sh.el; el.classList.add('rfc');
    beat();
    var otherUid = o.role === 'v' ? ((c && c.ouid) || o.ouid || (o.ad && o.ad.ouid) || '') : (c && c.vuid) || '';
    var stEl = $('[data-st]', el), lastP = null, stT = 0;
    function paint() { stEl.innerHTML = stTxt(lastP, o.cid); clearTimeout(stT); if (lastP && lastP.typ === o.cid) stT = setTimeout(paint, 7200); }
    var unP = otherUid ? D.watchPres(otherUid, function (p) { lastP = p; paint(); }) : function () {};
    var cb = $('[data-call]', el);
    if (otherUid && window.RTCPeerConnection) {
      cb.hidden = false;
      cb.onclick = function () { listenCalls(me); call({ cid: o.cid, to: otherUid, me: me, otherName: other, title: title }); };
    }
    var stI = setInterval(paint, 30000);
    // أنا نكتب: نعلمو الطرف الآخر (مرة كل 3 ثواني على الأكثر)
    var typAt = 0, typOff = 0;
    function typing() {
      clearTimeout(typOff);
      if (Date.now() - typAt > 3000) { typAt = Date.now(); curTyp = o.cid; D.pres(false, o.cid).catch(function () {}); }
      typOff = setTimeout(stopTyp, 4000);
    }
    function stopTyp() { clearTimeout(typOff); if (curTyp) { curTyp = ''; typAt = 0; D.pres(false, '').catch(function () {}); } }
    var scroll = $('.rfi-scroll', el); scroll.style.cssText = 'display:flex;flex-direction:column;overflow:hidden';
    var list = $('[data-list]', el), inp = $('[data-in]', el), snd = $('[data-snd]', el), file = $('[data-file]', el), pending = [];
    var exists = !!c, un = function () {};
    // الكلافيي: الشاشة تتقصّ على قد اللي باين، و الرسائل يقعدو باينين لوطة
    var vv = window.visualViewport, sht = $('.rfi-sheet', el);
    function fit() {
      if (!vv) return;
      var h = Math.round(vv.height) + 'px';
      el.style.top = Math.round(vv.offsetTop) + 'px'; el.style.bottom = 'auto'; el.style.height = h;
      sht.style.height = h; sht.style.maxHeight = h; sht.style.minHeight = '0';
      list.scrollTop = list.scrollHeight;
    }
    function kbOff() { if (vv) { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit); } }
    if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); fit(); }
    inp.addEventListener('focus', function () { setTimeout(fit, 120); setTimeout(fit, 450); });

    var nSeen = -1;
    function draw(msgs) {
      if (nSeen >= 0 && msgs.length > nSeen && msgs[msgs.length - 1].from !== me.uid) ding(true);
      nSeen = msgs.length;
      if (!msgs.length && !pending.length) return;
      var html = '', last = '';
      msgs.forEach(function (m) {
        var d = dayOf(m.at); if (d !== last) { html += '<div class="rfc-day">' + d + '</div>'; last = d; }
        if (m.media && m.media.url) m.media.url = m.media.url.replace('.bajioussema.workers.dev', '.rafraf.workers.dev');   // الرابط القديم تبدّل
        var md = m.media ? (m.media.type === 'video' ? '<video src="' + esc(m.media.url) + '" controls playsinline preload="metadata"></video>' : '<a href="' + esc(m.media.url) + '" target="_blank" rel="noopener"><img alt="" loading="lazy" src="' + esc(m.media.url) + '"></a>') : '';
        html += '<div class="rfc-m ' + (m.from === me.uid ? 'me' : 'them') + '">' + md + (m.t ? esc(m.t) : '') + '<time>' + hm(m.at) + '</time></div>';
      });
      pending.forEach(function (p) { html += '<div class="rfc-m me up" style="--p:' + Math.round(p.p * 100) + '%">' + (p.kind === 'video' ? '🎬 فيديو' : '📷 تصويرة') + ' قاعد يتبعث… <b data-pc>' + Math.round(p.p * 100) + '%</b><i></i></div>'; });
      var atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
      list.innerHTML = html;
      if (atEnd || draw.first !== false) { list.scrollTop = list.scrollHeight; draw.first = false; }
      $$('img,video', list).forEach(function (x) { x.addEventListener(x.tagName === 'IMG' ? 'load' : 'loadedmetadata', function () { if (atEnd) list.scrollTop = list.scrollHeight; }); });
    }
    var cache = [];
    function listen() {
      un = D.msgs(o.cid, function (m) {
        cache = m; draw(m);
        if (m.length && m[m.length - 1].from !== me.uid) D.touch(o.cid, o.role === 'v' ? { vRead: 1 } : { oRead: 1 }).catch(function () {});
      }, function () {});
    }
    if (exists) { listen(); D.touch(o.cid, o.role === 'v' ? { vRead: 1 } : { oRead: 1 }).catch(function () {}); }

    function ensure(text) {
      if (exists) return Promise.resolve();
      var a = o.ad;
      return D.createChat(o.cid, { ad: a.id, vuid: me.uid, ouid: o.ouid || '', vname: (me.name || 'زائر').slice(0, 60), vphoto: (me.photo || '').slice(0, 500), vemail: me.email || '', title: (a.title || '').slice(0, 80), thumb: (a.thumb && a.thumb.length <= 60000 ? a.thumb : ''), lastText: text.slice(0, 120), lastFrom: me.uid, vRead: null, oRead: null })
        .then(function () { exists = true; listen(); });
    }
    function after(text) {
      return D.touch(o.cid, { lastAt: 1, lastFrom: me.uid, lastText: text.slice(0, 120) }).catch(function () {}).then(function () { D.notify(o.cid); bell(); });
    }
    function sendMsg(m, preview) {
      return ensure(preview).then(function () { return D.send(o.cid, m); }).then(function () { return after(preview); });
    }
    function err(e) {
      console.error('[rf-chat]', e);
      toast(e && e.code === 'permission-denied' ? (o.role === 'v' ? 'ما تنجمش تبعث هنا: الإعلان تنحّى، ولا تحظرت من الدردشة.' : 'ما تنجمش تبعث هنا (ممكن تحظرت من الدردشة).') : e && e.message === 'size' ? 'الملف كبير برشا' : e && e.message === 'limit' ? 'وصلت للحد متاع اليوم' : 'ما تبعثتش، ثبّت في الإنترنت و عاود', false);
    }
    inp.addEventListener('input', function () { if (inp.value.trim()) typing(); else stopTyp(); });
    inp.oninput = function () { snd.disabled = !inp.value.trim(); inp.style.height = 'auto'; inp.style.height = Math.min(130, inp.scrollHeight) + 'px'; };
    snd.onclick = function () {
      var t = inp.value.trim(); if (!t) return;
      inp.value = ''; inp.oninput(); inp.focus(); stopTyp();
      sendMsg({ from: me.uid, t: t.slice(0, 2000) }, t).catch(function (e) { inp.value = t; inp.oninput(); err(e); });
    };
    inp.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); snd.onclick(); } };
    $('[data-att]', el).onclick = function () { file.click(); };
    file.onchange = function () {
      var f = file.files[0]; file.value = ''; if (!f) return;
      var vid = /^video\//.test(f.type);
      if (vid && f.size > MAX_VID) return toast('الفيديو كبير برشا (أقصى حاجة 100 MB، يعني تقريباً دقيقة و نص). صوّر فيديو أقصر.', false);
      if (!vid && !/^image\//.test(f.type)) return toast('ابعث تصويرة ولا فيديو برك', false);
      var p = { kind: vid ? 'video' : 'image', p: 0.03 }; pending.push(p); draw(cache);
      (vid ? Promise.resolve({ blob: f }) : shrinkImg(f)).then(function (x) {
        return D.upload(x.blob, function (v) { p.p = v; var b = $('.rfc-m.up', list); if (b) { b.style.setProperty('--p', Math.round(v * 100) + '%'); var pc = $('[data-pc]', b); if (pc) pc.textContent = Math.round(v * 100) + '%'; } }).then(function (r) {
          var media = { url: r.url, type: r.type }; if (x.w) { media.w = x.w; media.h = x.h; }
          return sendMsg({ from: me.uid, t: '', media: media }, vid ? '🎬 فيديو' : '📷 تصويرة');
        });
      }).catch(err).then(function () { pending.splice(pending.indexOf(p), 1); draw(cache); });
    };
    function bell() {
      if (store('rfc_bell') || !('Notification' in window) || !('serviceWorker' in navigator)) return;
      if (Notification.permission === 'granted') { store('rfc_bell', 1); D.push(me.uid).then(function () { store('rfc_push', me.uid); }).catch(function () {}); return; }
      if (Notification.permission === 'denied') return;
      var b = $('[data-bell]', el); if (b.innerHTML) return;
      b.innerHTML = '<div class="rfc-bell">🔔 تحب يوصلك إشعار كي يجاوبك؟<button>إيه</button></div>';
      $('button', b).onclick = function () {
        Notification.requestPermission().then(function (r) {
          b.innerHTML = '';
          if (r === 'granted') { store('rfc_bell', 1); D.push(me.uid).then(function () { store('rfc_push', me.uid); toast('باهي! يوصلك إشعار كي يجاوبك 🔔'); }).catch(function () {}); }
        });
      };
    }
    setTimeout(function () { if (window.matchMedia('(pointer:fine)').matches) inp.focus(); }, 300);
    return sh;
  }

  /* ---------------- صندوق الرسائل ---------------- */
  var unWatch = null;
  /* ---------------- تنبيه كيما مسنجر: صوت + هزّة + بانر الفوق ---------------- */
  var AC = null, curCid = '', seen = null, baseTitle = document.title;
  function unlock() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) {} }
  ['touchstart', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, unlock, { passive: true }); });
  function ding(soft) {
    try {
      if (!AC) return; var t = AC.currentTime;
      (soft ? [[990, 0]] : [[880, 0], [1320, 0.13]]).forEach(function (n) {
        var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(soft ? 0.12 : 0.3, t + n[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + 0.35);
        o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + 0.4);
      });
    } catch (e) {}
    if (!soft && navigator.vibrate) try { navigator.vibrate([70, 50, 70]); } catch (e) {}
  }
  function pop(c, u) {
    var old = document.querySelector('.rfc-pop'); if (old) old.remove();
    var who = c.vuid === u.uid ? 'مولى الإعلان' : (c.vname || 'زائر');
    var el = U.h('<button type="button" class="rfc-pop"><span class="av">' + esc(who.charAt(0)) + '</span><span class="tx"><b>' + esc(who) + ' · ' + esc((c.title || '').slice(0, 40)) + '</b><small>' + esc(c.lastText || '📷 تصويرة') + '</small></span><i>✕</i></button>');
    document.body.appendChild(el);
    el.onclick = function (e) { el.remove(); if (e.target.tagName !== 'I') chatView({ cid: c.id, chat: c, me: u, role: c.ouid === u.uid ? 'o' : 'v' }); };
    setTimeout(function () { el.classList.add('on'); }, 20);
    setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 400); }, 7000);
  }
  function onChats(all, u) {
    var n = all.filter(function (c) { return unread(c, u.uid); }).length;
    U.onInbox(n);
    document.title = (n ? '(' + n + ') ' : '') + baseTitle.replace(/^\(\d+\) /, '');
    var first = !seen; seen = seen || {};
    all.forEach(function (c) {
      var t = ms(c.lastAt), was = seen[c.id]; seen[c.id] = t;
      if (first || !t || (was && t <= was) || c.lastFrom === u.uid) return;
      if (c.id === curCid && !document.hidden) return;   // المحادثة محلولة: الصوت الخفيف يجي من داخلها
      ding(); pop(c, u);
    });
  }
  function unread(c, uid) { var mine = c.vuid === uid ? c.vRead : c.oRead; return c.lastFrom && c.lastFrom !== uid && (!mine || ms(mine) < ms(c.lastAt)); }
  function watch() {
    if (unWatch) return;
    D.user().then(function (u) {
      if (!u) return;
      beat(); listenCalls(u);
      unWatch = D.mine(u.uid, function (all) { onChats(all, u); });
    });
  }
  // زر واضح باش الإشعارات توصل حتى و الموقع مسكّر
  function pbar(box, u) {
    if (!box || !('Notification' in window) || !('serviceWorker' in navigator)) return;
    if (Notification.permission === 'granted' && store('rfc_push') === u.uid) {
      box.innerHTML = '<div class="rfc-bell" style="background:#f0f9ff;border-color:#bae6fd;color:#075985">🔔 الإشعارات مفعّلة<button style="background:#0284c7">🧪 جرّب</button></div>';
      $('button', box).onclick = function () {
        var bt = this; bt.disabled = true;
        D.push(u.uid).then(function () { return navigator.serviceWorker.getRegistration('/'); }).then(function (reg) {
          var sw = reg && (reg.active || reg.waiting || reg.installing), name = sw ? sw.scriptURL.split('/').pop() : 'none';
          if (!/firebase-messaging-sw/.test(name)) toast('⚠️ service worker: ' + name, false);
          return D.pushtest();
        }).then(function (r) {
          if (r && r.ok) toast('سكّر الموقع توّا 👋 بعد 20 ثانية يجيك إشعار تجربة (' + r.tokens + ')');
          else toast(r && r.error === 'wait' ? 'استنى دقيقة و عاود' : 'ما نجمناش: ' + ((r && r.error) || ''), false);
        }).catch(function (e) { toast('ما نجمناش: ' + ((e && (e.code || e.message)) || ''), false); }).then(function () { bt.disabled = false; });
      };
      return;
    }
    box.innerHTML = '<div class="rfc-bell">🔔 باش توصلك الرسائل حتى و الموقع مسكّر<button>فعّل الإشعارات</button></div>';
    $('button', box).onclick = function () {
      if (Notification.permission === 'denied') return toast('الإشعارات مسكّرة للموقع: حلّها من إعدادات المتصفح (🔒 جنب العنوان)', false);
      Notification.requestPermission().then(function (r) {
        if (r !== 'granted') return toast('ما قبلتش الإشعارات', false);
        return D.push(u.uid).then(function () { store('rfc_push', u.uid); box.innerHTML = ''; toast('✅ توّا توصلك الرسائل حتى و الموقع مسكّر'); });
      }).catch(function (e) { toast('ما نجمناش نفعّلو الإشعارات: ' + ((e && (e.code || e.message)) || ''), false); });
    };
  }
  function inbox(onlyAd) {
    // مولى إعلان (عندو مفاتيح في «إعلاناتي») يدخل طول بلاش إسم و إيميل
    var keys = (store('rfi_mine') || []).filter(function (m) { return m.k; }).slice(0, 10);
    var pre = D.user().then(function (u) {
      if (u || !keys.length) return u;
      return D.signIn({ name: 'مولى الإعلان', email: '', owner: true }).then(function (u2) {
        return Promise.all(keys.map(function (m) { return D.claim(m.id, m.k).catch(function () { return null; }); })).then(function () { store('rfc_on', 1); watch(); return u2; });
      });
    });
    return pre.then(function () { return login('باش تشوف رسائلك'); }).then(function (u) {
      var sh = U.sheet('<div class="rfc-inbox"><h3>💬 رسائلي</h3><div class="rfc-me">👤 ' + esc(u.name) + ' · <span dir="ltr">' + esc(u.email) + '</span><button data-out>بدّل</button></div><div data-pbar></div><div data-rows><div class="rfc-empty">…</div></div></div>', { grab: true, onClose: function () { un(); } });
      var rows = $('[data-rows]', sh.el), cur = [];
      var un = D.mine(u.uid, function (all) {
        cur = all.filter(function (c) { return !onlyAd || c.ad === onlyAd; }).sort(function (a, b) { return ms(b.lastAt) - ms(a.lastAt); });
        rows.innerHTML = cur.length ? cur.map(function (c, i) {
          var own = c.ouid === u.uid, n = unread(c, u.uid);
          return '<button class="rfc-row' + (n ? ' new' : '') + '" data-i="' + i + '">' + (c.thumb ? '<img alt="" src="' + esc(c.thumb) + '">' : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">') +
            '<div><b>' + esc(own ? c.vname || 'زائر' : c.title) + '<span class="rfc-who' + (own ? ' o' : '') + '">' + (own ? 'على إعلانك' : 'مولى الإعلان') + '</span></b><small>' + (own ? esc(c.title) + ' · ' : '') + esc(c.lastText || '') + '</small></div><em>' + (n ? 'جديد' : short(c.lastAt)) + '</em></button>';
        }).join('') : '<div class="rfc-empty"><b>📭</b>' + (onlyAd ? 'ما جاتك حتى رسالة على الإعلان هذا مازال.<br>كي يبعثلك حد يوصلك إيميل و إشعار.' : 'ما عندك حتى محادثة مازال.') + '</div>';
        $$('[data-i]', rows).forEach(function (b) { b.onclick = function () { var c = cur[+b.getAttribute('data-i')]; chatView({ cid: c.id, chat: c, me: u, role: c.ouid === u.uid ? 'o' : 'v' }); }; });
      });
      pbar($('[data-pbar]', sh.el), u);
      $('[data-out]', sh.el).onclick = function () { login('الرسائل الجديدة توصلك على الإيميل هذا', true).then(function (n) { $('.rfc-me', sh.el).firstChild.textContent = '👤 ' + n.name + ' · '; $('.rfc-me span', sh.el).textContent = n.email; D.saveMe && D.saveMe(n); }).catch(function () {}); };
    }).catch(function () {});
  }

  /* ---------------- مداخل ---------------- */
  function open(ad) {
    var why = 'اكتب إسمك و إيميلك باش تحكي مع مولى الإعلان. كي يجاوبك يوصلك إيميل.';
    // هذا إعلانو (عندو المفتاح في «إعلاناتي»): يحل رسائلو مش دردشة مع روحو
    var mk = (store('rfi_mine') || []).filter(function (m) { return m.id === ad.id && m.k; })[0];
    if (mk) return owner(ad.id, mk.k);
    return login(why).then(function (u) { return u.email ? u : login(why, true); }).then(function (u) {
      // نفس الإيميل متاع الإعلان؟ نبعثولو رابط رسائلو على الإيميل
      return (D.ownerMail ? D.ownerMail(ad.id, u.email) : Promise.resolve(null)).catch(function (e) { return { ok: false, error: 'net ' + ((e && e.message) || '') }; }).then(function (r) {
        if (r && r.ok === false) toast('⚠️ ownermail: ' + (r.error || '?'), false);
        if (!r || !r.owner) return u;
        var sh = U.sheet('<div class="rfc-login"><div class="big">🔑</div><h3>هذا إعلانك!</h3><p>' + (r.sent ? 'بعثنالك رابط على <b dir="ltr">' + esc(u.email) + '</b>. حلّو من الإيميل باش تدخل لرسائل إعلانك و تجاوب.' : 'بعثنالك الرابط قبل شوية على الإيميل متاعك. شوف في Inbox ولا Spam.') + '</p><button class="rfi-btn pri" style="width:100%;margin-top:14px" data-x>باهي</button></div>', { grab: true });
        $('[data-x]', sh.el).onclick = function () { sh.close(); };
        throw new Error('cancel');
      });
    }).then(function (u) {
      var cid = ad.id + '_' + u.uid;
      return D.getChat(cid).then(function (c) { chatView({ cid: cid, chat: c, ad: ad, me: u, role: 'v', ouid: ad.ouid || '' }); });
    }).catch(function (e) { if (e && e.message !== 'cancel') toast('ما نجمناش نحلّو الدردشة', false); });
  }
  // مولى الإعلان: يدخل طول بالمفتاح متاعو، بلاش إسم و إيميل (الإيميل متاعو عندنا من الإعلان)
  function owner(ad, key) {
    toast('لحظة…');
    return D.user().then(function (u) { return u || D.signIn({ name: 'مولى الإعلان', email: '', owner: true }); }).then(function (u) {
      return D.claim(ad, key).then(function (r) {
        if (!r || !r.ok) return toast(r && r.error === 'key' ? 'الرابط هذا موش صالح للإعلان' : 'ما نجمناش نثبتو الإعلان، عاود', false);
        store('rfc_on', 1); watch();
        if (window.Notification && Notification.permission !== 'denied') D.push(u.uid).then(function () { store('rfc_push', u.uid); toast('🔔 يوصلك إشعار كي حد يبعثلك'); }).catch(function () {});
        inbox(ad);
      });
    }).catch(function (e) { if (e && e.message !== 'cancel') toast('ما نجمناش، عاود', false); });
  }
  /* ---------------- مكالمة صوتية ببلاش (WebRTC) ---------------- */
  var STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
  var CALL = null, unIn = null, ringT = 0, ringN = 0;
  function tone(kind) {
    try {
      unlock(); if (!AC) return; var t = AC.currentTime;
      (kind === 'ring' ? [[660, 0], [880, 0.18], [660, 0.36], [880, 0.54]] : kind === 'back' ? [[425, 0], [425, 0.5]] : [[480, 0], [380, 0.2]]).forEach(function (n) {
        var o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t + n[1]); g.gain.exponentialRampToValueAtTime(kind === 'ring' ? 0.32 : 0.12, t + n[1] + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + (kind === 'back' ? 0.45 : 0.17));
        o.connect(g); g.connect(AC.destination); o.start(t + n[1]); o.stop(t + n[1] + 0.5);
      });
    } catch (e) {}
  }
  function ringStart(kind) { ringStop(); tone(kind); ringT = setInterval(function () { tone(kind); }, kind === 'ring' ? 2000 : 3000); if (kind === 'ring' && navigator.vibrate) try { navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) {} }
  function ringStop() { clearInterval(ringT); ringT = 0; if (navigator.vibrate) try { navigator.vibrate(0); } catch (e) {} }
  var PH = '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>';
  function callUI(name, sub) {
    var el = document.createElement('div'); el.className = 'rfc-call';
    el.innerHTML = '<div class="av">' + esc((name || '؟').trim().charAt(0)) + '</div><b>' + esc(name || '') + '</b><small>' + esc(sub || '') + '</small><p data-cs></p>' +
      '<div class="btns"><button class="mute" data-mute hidden>🎙️</button><button class="no" data-no>' + PH + '</button><button class="ok" data-ok hidden>' + PH + '</button></div><audio autoplay playsinline data-au></audio>';
    document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('on'); });
    return el;
  }
  function setCs(t) { if (CALL && CALL.el) $('[data-cs]', CALL.el).textContent = t; }
  function endCall(st, msg) {
    var c = CALL; if (!c) return; CALL = null; ringStop();
    clearInterval(c.tick); clearTimeout(c.to); clearTimeout(c.dc);
    if (st && c.cid) D.callUpd(c.cid, { st: st }).catch(function () {});
    try { c.unDoc && c.unDoc(); c.unCand && c.unCand(); } catch (e) {}
    try { c.pc && c.pc.close(); } catch (e) {}
    try { c.stream && c.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    tone('end');
    if (c.el) { setCs(msg || 'تسكّرت المكالمة'); var el = c.el; el.querySelectorAll('button').forEach(function (b) { b.disabled = true; }); setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.remove(); }, 300); }, 1300); }
  }
  function mkPc(c) {
    return D.ice().then(function (ice) {
      var pc = new RTCPeerConnection({ iceServers: ice || STUN });
      c.pc = pc;
      c.stream.getTracks().forEach(function (t) { pc.addTrack(t, c.stream); });
      pc.onicecandidate = function (e) { if (e.candidate) D.candAdd(c.cid, c.sid, e.candidate.toJSON()).catch(function () {}); };
      pc.ontrack = function (e) { var au = $('[data-au]', c.el); au.srcObject = e.streams[0]; au.play && au.play().catch(function () {}); };
      pc.onconnectionstatechange = function () {
        if (CALL !== c) return;
        if (pc.connectionState === 'connected') live(c);
        else if (pc.connectionState === 'failed') endCall('end', 'الاتصال ما تعدّاش (الإنترنت ضعيفة؟)');
        else if (pc.connectionState === 'disconnected') { setCs('الإنترنت ضعيفة…'); clearTimeout(c.dc); c.dc = setTimeout(function () { if (CALL === c && pc.connectionState !== 'connected') endCall('end', 'تقصّت المكالمة'); }, 8000); }
        else if (pc.connectionState === 'closed') endCall('', 'تسكّرت المكالمة');
      };
      c.unCand = D.candWatch(c.cid, c.sid, function (cand) { pc.addIceCandidate(cand).catch(function () {}); });
      return pc;
    });
  }
  function live(c) {
    if (c.t0) return; c.t0 = Date.now(); ringStop(); clearTimeout(c.to);
    var m = $('[data-mute]', c.el); m.hidden = false;
    m.onclick = function () { var tr = c.stream.getAudioTracks()[0]; tr.enabled = !tr.enabled; m.classList.toggle('off', !tr.enabled); m.textContent = tr.enabled ? '🎙️' : '🔇'; };
    var f = function () { var s = Math.floor((Date.now() - c.t0) / 1000); setCs(('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2)); };
    f(); c.tick = setInterval(f, 1000);
  }
  function mic() {
    if (!navigator.mediaDevices || !window.RTCPeerConnection) return Promise.reject(new Error('nortc'));
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
      .catch(function (e) { if (e && e.name !== 'NotAllowedError' && e.name !== 'SecurityError') return navigator.mediaDevices.getUserMedia({ audio: true }); throw e; });
  }
  // نشرحو بالضبط شنوة يعمل باش يحل الميكرو
  function micErr(e) {
    var n = (e && (e.name || e.message)) || '', ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|wv\)/.test(ua);
    var t, steps;
    if (inApp || n === 'nortc' || n === 'SecurityError') {
      t = 'المتصفح هذا ما يخلّيش المكالمات';
      steps = ['دزّ على ⋮ الفوق', 'إختار «فتح في Chrome» (ولا Safari في الآيفون)', 'عاود عيّط من غادي'];
    } else if (n === 'NotAllowedError' && !ios && window.matchMedia && matchMedia('(display-mode: standalone)').matches) {
      t = 'الميكرو مسكّر للتطبيق';
      steps = ['حل Paramètres متاع التليفون ← Applications', 'إختار تطبيق «رفراف» (ولا Chrome)', 'Autorisations ← Micro ← «Autoriser seulement si l\'appli est utilisée»', 'سكّر التطبيق و حلّو من جديد'];
    } else if (n === 'NotAllowedError') {
      t = 'الميكرو مسكّر للموقع';
      steps = ios ? ['حل Réglages ← Safari ← Microphone ← «Autoriser»', 'ولا دزّ على «aA» جنب العنوان ← Réglages du site ← Micro ← Autoriser', 'عاود حل الصفحة و عيّط'] :
        ['دزّ على 🔒 (ولا ⚙) جنب العنوان الفوق', 'Autorisations ← Micro ← «Autoriser»', 'عاود حل الصفحة و عيّط'];
    } else {
      t = 'التليفون ما عطاش الميكرو';
      steps = ios ? ['سكّر أي مكالمة ولا تطبيق يستعمل الميكرو (واتساب، تسجيل…)', 'Réglages ← Safari ← Microphone ← Autoriser', 'عاود حل الصفحة'] :
        ['سكّر أي مكالمة ولا تطبيق يستعمل الميكرو (واتساب، تسجيل…)', 'Paramètres ← Confidentialité ← «Accès au micro» خليه مشعول', 'Paramètres ← Applications ← Chrome ← Autorisations ← Micro ← Autoriser', 'عاود حل الصفحة'];
    }
    var sh = U.sheet('<div class="rfc-login" style="text-align:right"><div class="big" style="background:linear-gradient(135deg,#f97316,#ef4444)">🎙️</div><h3 style="text-align:center">' + t + '</h3><ol style="margin:6px 0 14px;padding-inline-start:22px;line-height:1.9;font-size:15.5px">' + steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><small style="display:block;color:#94a3b8;direction:ltr;text-align:center">' + esc(n) + '</small><button class="rfi-btn pri" style="width:100%;margin-top:12px" data-x>فهمت</button></div>', { grab: true });
    $('[data-x]', sh.el).onclick = function () { sh.close(); };
  }
  // نعيّط
  function call(o) {
    if (CALL) return;
    var sid = Math.random().toString(36).slice(2, 12);
    var c = CALL = { cid: o.cid, sid: sid, out: true };
    c.el = callUI(o.otherName, o.title); setCs('قاعد يعيّط…');
    $('[data-no]', c.el).onclick = function () { endCall(c.pc ? 'end' : '', 'تسكّرت'); };
    mic().then(function (st) {
      if (CALL !== c) { st.getTracks().forEach(function (t) { t.stop(); }); return; }
      c.stream = st; return mkPc(c);
    }).then(function (pc) {
      if (!pc || CALL !== c) return;
      return pc.createOffer().then(function (of) { return pc.setLocalDescription(of); }).then(function () {
        return D.callSet(c.cid, { from: o.me.uid, to: o.to, st: 'ring', sid: sid, offer: JSON.stringify(pc.localDescription), answer: '', name: (o.me.name || '').slice(0, 60), title: (o.title || '').slice(0, 80) });
      }).then(function () {
        D.callPush(c.cid); ringStart('back');
        c.to = setTimeout(function () { endCall('no', 'ما جاوبش'); }, 45000);
        c.unDoc = D.callWatch(c.cid, function (d) {
          if (CALL !== c || !d || d.sid !== sid) return;
          if (d.st === 'ok' && d.answer && !c.ans) { c.ans = 1; setCs('قاعد يتّصل…'); ringStop(); c.pc.setRemoteDescription(JSON.parse(d.answer)).catch(function () {}); }
          else if (d.st === 'no') endCall('', 'رفض المكالمة');
          else if (d.st === 'end') endCall('', 'تسكّرت المكالمة');
        });
      });
    }).catch(function (e) { if (CALL === c) { endCall('', ''); document.querySelectorAll('.rfc-call').forEach(function (x) { x.remove(); }); micErr(e); } });
  }
  // تجينا مكالمة
  function incoming(d, u) {
    if (CALL) { if (CALL.cid !== d.id) D.callUpd(d.id, { st: 'no' }).catch(function () {}); return; }
    var c = CALL = { cid: d.id, sid: d.sid, out: false };
    c.el = callUI(d.name || 'زائر', d.title); setCs('📞 يعيّط عليك…');
    var ok = $('[data-ok]', c.el); ok.hidden = false;
    ringStart('ring');
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') try { new Notification('📞 ' + (d.name || '') + ' يعيّط عليك', { body: d.title || '', tag: 'call-' + d.id }); } catch (e) {}
    c.to = setTimeout(function () { endCall('', 'فاتتك مكالمة'); }, 45000);
    c.unDoc = D.callWatch(d.id, function (x) { if (CALL === c && x && x.sid === c.sid && (x.st === 'end' || x.st === 'no')) endCall('', 'تسكّرت المكالمة'); });
    $('[data-no]', c.el).onclick = function () { endCall(c.pc ? 'end' : 'no', c.pc ? 'تسكّرت' : 'رفضت المكالمة'); };
    ok.onclick = function () {
      ok.hidden = true; ringStop(); clearTimeout(c.to); setCs('قاعد يتّصل…');
      mic().then(function (st) { if (CALL !== c) { st.getTracks().forEach(function (t) { t.stop(); }); return; } c.stream = st; return mkPc(c); }).then(function (pc) {
        if (!pc || CALL !== c) return;
        return pc.setRemoteDescription(JSON.parse(d.offer)).then(function () { return pc.createAnswer(); }).then(function (an) { return pc.setLocalDescription(an); })
          .then(function () { return D.callUpd(c.cid, { answer: JSON.stringify(pc.localDescription), st: 'ok' }); });
      }).catch(function (e) { if (CALL === c) { endCall('no', ''); document.querySelectorAll('.rfc-call').forEach(function (x) { x.remove(); }); micErr(e); } });
    };
  }
  function listenCalls(u) {
    if (unIn) return;
    unIn = D.callIn(u.uid, function (list) {
      list.forEach(function (d) {
        if (d.st !== 'ring' || Date.now() - d.atMs > 40000 || d.from === u.uid) return;
        if (CALL && CALL.sid === d.sid) return;
        incoming(d, u);
      });
    });
  }

  window.RFIMMO_CHAT = { open: open, inbox: function () { return inbox(); }, owner: owner, watch: watch };
})();
