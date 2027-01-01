// Service worker: notifikasi sahaja. Aplikasi dan gambar tidak disimpan di sini, jadi versi baru sentiasa dimuat terus.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch { /* notifikasi tanpa isi */ }
  let tajuk = 'iPrayer 3D', isi = d.b || '', data = {};
  if (d.j === 'waktu') { tajuk = d.t; data = { azan: d.w, m: d.m }; }
  if (d.j === 'qada') { // nama dan bilangan diisi di sini, pelayan tidak mengetahuinya
    let o = {}; try { o = await (await (await caches.open('iprayer3d-diri')).match('diri')).json(); } catch { /* guna ayat umum */ }
    const n = +o.qada || 1, s = n === 1 ? d.satu : d.ramai; data = { buka: 'qada' };
    isi = o.nama ? s.split('{nama}').join(o.nama) : s.replace(/^\{nama\}( has)?(?= )/, (_, h) => d.anda + (h ? ' have' : '')).replace(/^\{nama\}[,،，]?\s*/, '').split('{nama}').join((d.anda || '').toLowerCase());
    isi = isi.split('{n}').join(n); isi = isi.charAt(0).toUpperCase() + isi.slice(1);
  }
  await self.registration.showNotification(tajuk, { body: isi, icon: 'aset/ikon/192.png', badge: 'aset/ikon/lencana.png', tag: d.j || 'umum', renotify: true, data, timestamp: d.m || Date.now(), vibrate: d.j === 'waktu' ? [200, 100, 200, 100, 400] : [160] });
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close(); const d = e.notification.data || {}, akar = self.registration.scope;
  e.waitUntil((async () => {
    const S = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter(c => c.url.startsWith(akar)), s = S.find(c => c.focused) || S[0];
    if (s) try { (await s.focus() || s).postMessage(d); return; } catch { /* buka tetingkap baru */ }
    return self.clients.openWindow(akar + (d.azan ? `?azan=${d.azan}&m=${d.m}` : d.buka ? `?buka=${d.buka}` : ''));
  })());
});
