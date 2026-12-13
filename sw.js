// Lưu app vào máy để chơi khi không có mạng. Tăng số phiên bản khi cập nhật app.
const CACHE='bevuihoc-v29';
// Hình, giọng, âm thanh để ở kho riêng, không xoá khi cập nhật app (đỡ phải tải lại)
const MEDIA='bevuihoc-media-1';const isMedia=u=>/\/(giong|thu-vien|img|am-thanh)\//.test(new URL(u).pathname);
const FILES=['./','./index.html','./manifest.json','./icon-180.png','./icon-192.png','./icon-512.png','./bin/img/bin_wave.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==MEDIA).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
  // File cài app Android (.apk): không lưu vào máy, tải thẳng
  if(/\.apk$/.test(new URL(e.request.url).pathname))return;
  // Trang chính: lấy bản mới khi có mạng, mất mạng thì dùng bản đã lưu
  if(e.request.mode==='navigate'){const sc=new URL(self.registration.scope).pathname,pt=new URL(e.request.url).pathname,main=pt===sc||pt===sc+'index.html';e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(main?'./index.html':e.request,c))}return r}).catch(()=>main?caches.match('./index.html'):caches.match(e.request)));return}
  // Phông chữ, hình: dùng bản đã lưu, chưa có thì tải và lưu lại
  const box=isMedia(e.request.url)?MEDIA:CACHE;
  e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(box).then(x=>x.put(e.request,c))}return r})))});
