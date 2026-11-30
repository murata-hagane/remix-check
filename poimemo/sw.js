// ぽいメモ：オフラインでも開けるように画面の部品をためておく
const SHELL_CACHE = 'poimemo-shell-v4';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('poimemo-shell-') && k !== SHELL_CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 画面本体：まずネット（新しい版）、だめならためた版
  if (req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('/index.html'))) {
    // ブラウザの10分キャッシュを使わず、毎回サイトに新しい版があるか聞く
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
      const copy = r.clone(); caches.open(SHELL_CACHE).then(c => c.put('./index.html', copy)); return r;
    }).catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  // 同じサイトの部品とフォント：ためた版を先に出し、裏で新しくする
  if (url.origin === location.origin || url.host === 'fonts.googleapis.com' || url.host === 'fonts.gstatic.com') {
    e.respondWith(caches.open(SHELL_CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
