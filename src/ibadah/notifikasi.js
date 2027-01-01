// Notifikasi bila aplikasi ditutup: masuk waktu solat, peringatan dua kali sehari, qada dan tahajud.
// Pelayan yang sama dengan I Prayer. Ia hanya menyimpan alamat notifikasi telefon, zon waktu solat dan apa yang dihidupkan. Nama dan bilangan qada diisi oleh telefon sendiri (sw.js).
import { FARDU } from './jejak.js';

// kunci "publishable" memang untuk umum. Jangan sekali-kali letak secret key di sini
const PELAYAN = { url: 'https://wrjtyxevndmcmrcxobtl.supabase.co/rest/v1/rpc/', kunci: 'sb_publishable_KTsqs6GPSoOcsV7CqG7KyQ_DFAFRiJX' };
const LALAI = { waktu: false, w: 31, ingat: false, qada: false, tidur: '22:00', tahajud: false, bangun: '04:30' }, JENIS = ['waktu', 'ingat', 'qada', 'tahajud'], UA = navigator.userAgent;
export const iOS = /iPhone|iPad|iPod/.test(UA) || /Macintosh/.test(UA) && navigator.maxTouchPoints > 1;

export class Notifikasi extends EventTarget {
  constructor({ ingat, waktu, jejak, nama, bahasa }) { // nama(), bahasa(): nilai semasa
    super(); Object.assign(this, { ingat, waktu, jejak, nama, bahasa }); let d = null; try { d = JSON.parse(ingat.baca('noti', 'null')); } catch { /* data rosak */ }
    this.o = { ...LALAI }; for (const k of Object.keys(LALAI)) if (typeof d?.[k] === typeof LALAI[k]) this.o[k] = d[k]; for (const k of ['ep', 'cap', 'pada']) if (d?.[k]) this.o[k] = d[k];
    for (const k of ['tidur', 'bangun']) if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(this.o[k])) this.o[k] = LALAI[k]; this.o.w &= 31;
    this.sibuk = false; this.kata = ''; this.giliran = Promise.resolve(); if (this.boleh) { navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker:', e.message)); this.diri(); }
    for (const x of [waktu, jejak]) x.addEventListener('ubah', () => this.segar()); setTimeout(() => this.segar(), 4000);
  }
  get boleh() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && isSecureContext; }
  // '' boleh, 'pasang' iPhone belum ditambah ke Skrin Utama, 'tiada' pelayar tidak menyokong
  get halangan() { const pasang = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true; return iOS && !pasang ? 'pasang' : this.boleh ? '' : 'tiada'; }
  get hidup() { const o = this.o; return o.waktu && o.w > 0 || o.ingat || o.qada || o.tahajud; }
  simpan() { this.ingat.tulis('noti', JSON.stringify(this.o)); this.dispatchEvent(new Event('ubah')); }

  // salinan kecil untuk sw.js: dibaca bila notifikasi qada sampai, tidak pernah dihantar
  async diri() { try { (await caches.open('iprayer3d-diri')).put('diri', new Response(JSON.stringify({ nama: this.nama(), qada: this.jejak.qada().length }))); } catch { /* tidak mengapa */ } }
  async panggil(f, isi = {}) { const r = await fetch(PELAYAN.url + f, { method: 'POST', headers: { apikey: PELAYAN.kunci, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) }); if (!r.ok) throw Object.assign(new Error(f), { status: r.status }); return r.json(); }
  async langgan() {
    const r = await Promise.race([navigator.serviceWorker.ready, new Promise((_, x) => setTimeout(() => x(new Error('sw')), 12000))]), k = this.awam ||= await this.panggil('kunci_noti').then(s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
    let s = await r.pushManager.getSubscription(); const lama = s?.options?.applicationServerKey; if (lama && String(new Uint8Array(lama)) !== String(k)) { await s.unsubscribe(); s = null; } return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
  }
  async hantar(paksa) {
    if (!this.boleh) return; this.diri(); const o = this.o;
    if (!this.hidup) { if (o.ep) { const s = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription(); await this.panggil('henti_noti', { p: { endpoint: o.ep } }); await s?.unsubscribe().catch(() => {}); delete o.ep; delete o.cap; this.simpan(); } return; }
    if (Notification.permission !== 'granted') return; const s = (await this.langgan()).toJSON(), t = this.waktu.tempat;
    const p = { endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, bahasa: this.bahasa(), tz: this.waktu.tz || 'Asia/Kuala_Lumpur', ...(t || {}), waktu: o.waktu && t ? o.w : 0, ingat: o.ingat, qada: o.qada, qada_ada: this.jejak.qada().length > 0, tidur: o.tidur, tahajud: o.tahajud, bangun: o.bangun }, cap = JSON.stringify(p);
    if (!paksa && o.cap === cap && Date.now() - o.pada < 5 * 864e5) return; if (o.ep && o.ep !== s.endpoint) p.lama = o.ep; await this.panggil('simpan_noti', { p }); Object.assign(o, { ep: s.endpoint, cap, pada: Date.now() }); this.simpan();
  }
  kemas(paksa) { return this.giliran = this.giliran.catch(() => {}).then(() => this.hantar(paksa)); } // satu demi satu, supaya keadaan terakhir yang menang
  segar() { clearTimeout(this.tunggu); this.tunggu = setTimeout(() => { if (this.hidup || this.o.ep) this.kemas().catch(() => {}); else this.diri(); }, 1200); }

  // mesti dipanggil dari satu tekanan butang
  async togol(k) {
    if (this.sibuk || !JENIS.includes(k)) return; const on = !this.o[k]; this.sibuk = true; this.kata = ''; this.dispatchEvent(new Event('ubah'));
    try {
      if (on) { const z = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission(); if (z !== 'granted') { this.kata = z === 'denied' ? 'Notifikasi disekat. Benarkan notifikasi untuk iPrayer 3D dalam tetapan telefon atau pelayar, kemudian cuba lagi.' : 'Notifikasi belum dibenarkan.'; return; }
        if (k === 'waktu' && !this.waktu.ada) { this.kata = 'Tetapkan tempat anda dahulu supaya app tahu waktu solat.'; return; } }
      this.o[k] = on; if (k === 'waktu' && on && !this.o.w) this.o.w = 31; this.simpan();
      try { await this.kemas(true); if (on) this.kata = 'Dah hidup.'; } catch (e) { console.warn('Notifikasi:', e.message); if (on) { this.o[k] = false; this.kata = navigator.onLine ? 'Notifikasi tak dapat dihidupkan. Cuba lagi sekejap lagi.' : 'Tak dapat sambung. Semak internet, kemudian cuba lagi.'; } }
    } finally { this.sibuk = false; this.simpan(); }
  }
  pilihWaktu(w) { this.o.w ^= 1 << FARDU.indexOf(w); if (!this.o.w) { this.o.waktu = false; this.o.w = 31; } this.simpan(); this.segar(); }
  jam(k, v) { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) { this.o[k] = v; this.simpan(); this.segar(); } }
}
