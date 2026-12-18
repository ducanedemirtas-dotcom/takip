const C = 'takip-v2', F = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const sakla = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const c = res.clone(); caches.open(C).then(x => x.put(req, c)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(res => sakla(new Request('index.html'), res)).catch(() => caches.match('index.html'))); return; }
  e.respondWith(caches.match(r, {ignoreSearch: true}).then(h => h || fetch(r).then(res => sakla(r, res))));
});
function idb(){ return new Promise((res, rej) => { const q = indexedDB.open('takip', 1); q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains('dosyalar')) d.createObjectStore('dosyalar'); if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta'); }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
const oku = (d, k) => new Promise((res, rej) => { const q = d.transaction('meta').objectStore('meta').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
const yaz = (d, k, v) => new Promise((res, rej) => { const t = d.transaction('meta', 'readwrite'); t.objectStore('meta').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); });
async function hatirlat(){
  const d = await idb(), xs = (await oku(d, 'hatirlat')) || [], done = (await oku(d, 'bildirildi')) || {};
  const t = new Date(); t.setDate(t.getDate() + 1);
  const yarin = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
  for (const g of xs.filter(x => x.miat === yarin)) {
    const k = g.id + '@' + g.miat; if (done[k]) continue; done[k] = 1;
    await self.registration.showNotification(g.baslik, {body: 'Yarın · ' + g.liste, tag: k, icon: 'icon-192.png', badge: 'icon-192.png', data: {url: './#takvim'}});
  }
  await yaz(d, 'bildirildi', done);
}
self.addEventListener('periodicsync', e => { if (e.tag === 'hatirlat') e.waitUntil(hatirlat()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow(e.notification.data?.url || './'); }));
});
