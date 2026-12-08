// SOUP 재고 앱 오프라인 저장소. 앱을 고치면 VERSION 숫자를 올려 주세요.
const VERSION = 'soup-stock-v10';
const SHELL = ['./', './index.html', './manifest.webmanifest', './vendor/xlsx.full.min.js', './vendor/zxing.min.js', './vendor/fonts.css', './vendor/icons.css',
  './vendor/fonts/P-Regular.woff2', './vendor/fonts/P-Medium.woff2', './vendor/fonts/P-SemiBold.woff2', './vendor/fonts/P-Bold.woff2', './vendor/fonts/P-ExtraBold.woff2',
  './vendor/fonts/Phosphor.woff2', './vendor/fonts/Phosphor-Bold.woff2', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'soup-share' && k !== 'soup-snap').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  // 카톡 등에서 '공유'로 보낸 엑셀 파일 받기
  if (req.method === 'POST' && url.pathname.endsWith('/share-target')) {
    e.respondWith((async () => {
      try {
        const fd = await req.formData(), f = fd.get('file');
        if (f && f.size) { const c = await caches.open('soup-share'); await c.put('./shared-file', new Response(f, { headers: { 'Content-Type': f.type || 'application/octet-stream', 'X-Name': encodeURIComponent(f.name || 'shared.xlsx') } })); }
      } catch (err) {}
      return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== 'GET') return;
  // 앱 화면: 인터넷이 되면 항상 GitHub에서 새로 받고, 안 되면 저장된 버전
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // 글꼴, 아이콘, 라이브러리: 저장된 것 먼저, 없으면 받아서 저장
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => hit)));
});
