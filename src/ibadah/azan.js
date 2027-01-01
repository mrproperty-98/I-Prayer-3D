// Azan. Masuk waktu: dua takbir pertama sahaja (fail -p), semasa aplikasi terbuka. Azan penuh boleh didengar bila-bila masa.
import { FARDU } from './jejak.js';
import { WAKTU } from './waktu.js';

export const AZAN = [['mullah', 'Sheikh Ali Ahmed Mullah', 'Masjidil Haram, Makkah'], ['naif', 'Sheikh Naif', 'Masjidil Haram, Makkah'], ['hadrawi', 'Sheikh Hadrawi', 'Masjidil Haram, Makkah'], ['noman', 'Sheikh Faisal Noman', 'Masjid Nabawi, Madinah'], ['quba', 'Masjid Quba', 'Madinah'], ['firas', 'Sheikh Firas al-Qazzaz', 'Masjid al-Aqsa, Palestin'],
  ['klcc', 'Masjid Asy-Syakirin KLCC', 'Kuala Lumpur, Malaysia'], ['doha', 'Azan Doha', 'Qatar'], ['bosnia', 'Nisad Efendija', 'Bosnia'], ['aaqib', 'Aaqib Azeez', 'Azan ringkas'], ['india', 'Moazzambeg Mirza', 'Ahmedabad, India']];

export class Azan extends EventTarget {
  constructor({ ingat, waktu, sibuk }) { // sibuk: () => true semasa solat atau wirid
    super(); Object.assign(this, { ingat, waktu, sibuk }); let d = null; try { d = JSON.parse(ingat.baca('azan', 'null')); } catch { /* data rosak */ }
    this.o = { hidup: false, pilih: 'mullah', ...d }; if (!AZAN.some(a => a[0] === this.o.pilih)) this.o.pilih = 'mullah'; this.kini = ''; this.simpanan = {};
    // iOS: bunyi hanya dibenarkan jika pemain ini pernah disentuh, jadi ia dibuka senyap pada sentuhan pertama
    addEventListener('pointerup', () => this.o.hidup && this.bukaBunyi(), { once: true });
    setInterval(() => this.jaga(), 1e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.jaga(); });
  }
  ubah(x) { Object.assign(this.o, x); this.ingat.tulis('azan', JSON.stringify(this.o)); this.siar(); }
  siar() { this.dispatchEvent(new Event('ubah')); }
  fail(id, pendek) { return `aset/azan/${id}${pendek ? '-p' : ''}.mp3`; }

  // salinan dalam ingatan supaya azan pilihan berbunyi walaupun internet terputus
  async sedia(u) { if (this.simpanan[u]) return; try { const r = await fetch(u); if (r.ok) this.simpanan[u] = URL.createObjectURL(await r.blob()); } catch { /* cuba lagi kemudian */ } }
  async bukaBunyi() { if (this.kini || this.suara) return; const a = this.suara = new Audio(this.fail(this.o.pilih, true)); a.muted = true; try { await a.play(); if (!this.kini) a.pause(); } catch { /* cuba semula bila perlu */ } a.muted = false; }
  // pulangkan 'main', 'sekat' (pelayar perlukan sentuhan) atau 'gagal'
  async main(id = this.o.pilih, pendek = false) {
    const a = this.suara ??= new Audio(), u = this.fail(id, pendek); a.onended = () => { this.kini = ''; this.siar(); }; a.muted = false; a.src = this.simpanan[u] || u; this.kini = id; this.siar();
    try { await a.play(); return 'main'; } catch (e) { if (e.name === 'AbortError') return 'main'; if (this.kini === id) { this.kini = ''; this.siar(); } return e.name === 'NotAllowedError' ? 'sekat' : 'gagal'; }
  }
  henti() { if (!this.kini) return; this.kini = ''; this.suara.pause(); this.siar(); }

  // disemak setiap 10 saat: bunyi hanya dalam 90 saat pertama, sekali sahaja bagi setiap waktu
  jaga(ms = Date.now()) {
    if (!this.o.hidup || !this.waktu.ada) return; const n = this.waktu.seterusnya(ms); if (n && n.t - ms < 15e4) this.sedia(this.fail(this.o.pilih, true));
    if (document.hidden || this.sibuk()) return; const k = this.waktu.kini(ms); if (!k || ms - k.t > 9e4 || !FARDU.includes(k.w)) return;
    const cap = `${k.w}${k.t}`; if (this.cap === cap || this.ingat.baca('azanAkhir') === cap) return; this.cap = cap; this.ingat.tulis('azanAkhir', cap); this.dispatchEvent(new CustomEvent('masuk', { detail: { w: k.w, nama: WAKTU[k.w], t: k.t } }));
  }
}
