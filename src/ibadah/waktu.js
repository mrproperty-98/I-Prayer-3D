// Waktu solat ikut tempat pengguna. Malaysia: jadual rasmi JAKIM (api.waktusolat.app), disimpan dalam telefon. Negara lain: dikira dalam telefon.
import { Kira } from './kira.js';
import { ZON } from './zon.js';

export const WAKTU = { subuh: 'Subuh', syuruk: 'Syuruk', zuhur: 'Zuhur', asar: 'Asar', maghrib: 'Maghrib', isyak: 'Isyak' };
const IDS = Object.keys(WAKTU), HARI = 864e5, dua = n => String(n).padStart(2, '0'), API = 'https://api.waktusolat.app/';
const HIJRI = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jamadilawal', 'Jamadilakhir', 'Rejab', 'Syaaban', 'Ramadan', 'Syawal', 'Zulkaedah', 'Zulhijah'];

export class Waktu extends EventTarget {
  constructor(ingat) {
    super(); this.ingat = ingat; let d = null; try { d = JSON.parse(ingat.baca('tempat2', 'null')); } catch { /* data rosak */ }
    this.d = d && (ZON[d.zon] || Number.isFinite(d.lat) && Number.isFinite(d.lon)) ? { ...d, data: d.data || {} } : { data: {} }; this.sibuk = null; this.nota = '';
    addEventListener('online', () => this.muat()); document.addEventListener('visibilitychange', () => { if (!document.hidden) { this.siar(); this.muat(); } });
  }

  siar() { this.dispatchEvent(new Event('ubah')); }
  simpan() { this.ingat.tulis('tempat2', JSON.stringify(this.d)); }
  get tz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } }
  get ada() { return !!this.d.zon || this.d.lat != null; }
  get koordinat() { const z = ZON[this.d.zon]; return z ? [z[2], z[3]] : this.d.lat != null ? [this.d.lat, this.d.lon] : null; }
  // untuk pelayan notifikasi: kod zon, atau koordinat yang dibundarkan kepada 0.1 darjah
  get tempat() { const d = this.d; return d.zon ? { zon: d.zon } : d.lat != null ? { lat: +d.lat.toFixed(1), lon: +d.lon.toFixed(1), hanafi: !!d.hanafi } : null; }
  get zonMasa() { return this.d.zon ? 'Asia/Kuala_Lumpur' : undefined; }

  // zon JAKIM sentiasa ikut tarikh Malaysia; tempat lain ikut tarikh telefon
  tarikh(ms = Date.now()) { const z = this.d.zon, d = new Date(z ? ms + 288e5 : ms); return z ? [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()] : [d.getFullYear(), d.getMonth() + 1, d.getDate()]; }
  // { t: [subuh, syuruk, zuhur, asar, maghrib, isyak] dalam saat unix, jakim, hijri }
  sehari(ms = Date.now()) {
    if (!this.ada) return null; const { zon, lat, lon, hanafi, data } = this.d, [y, m, d] = this.tarikh(ms);
    if (zon) { const h = data[`${zon}-${y}-${dua(m)}`]?.[d - 1]; if (h) return { t: h.slice(0, 6), jakim: true, hijri: h[6] }; const z = ZON[zon], k = Kira.sehari(y, m, d, z[2], z[3], 'JAKIM', false); return k && { t: k, jakim: false }; }
    const k = Kira.sehari(y, m, d, lat, lon, this.tz, hanafi); return k && { t: k, jakim: false };
  }
  // waktu fardu seterusnya: { w, t (ms), hari (0 hari ini, 1 esok) }
  seterusnya(ms = Date.now()) { for (let h = 0; h < 3; h++) { const s = this.sehari(ms + h * HARI); if (!s) return null; for (let i = 0; i < 6; i++) if (i !== 1 && s.t[i] * 1e3 > ms) return { w: IDS[i], t: s.t[i] * 1e3, hari: h }; } return null; }
  // waktu fardu yang sedang berjalan, atau null selepas syuruk
  kini(ms = Date.now()) { const s = this.sehari(ms); if (!s) return null; let w = 'isyak', t = 0; for (let i = 0; i < 6; i++) if (s.t[i] * 1e3 <= ms) { w = IDS[i]; t = s.t[i] * 1e3; } return w === 'syuruk' ? null : { w, t }; }
  // tanpa tempat: agakan kasar mengikut jam telefon
  agak() { if (this.ada) return this.kini()?.w ?? null; const d = new Date(), j = d.getHours() + d.getMinutes() / 60; return j < 5 ? 'isyak' : j < 11 ? 'subuh' : j < 16.4 ? 'zuhur' : j < 19.2 ? 'asar' : j < 20.4 ? 'maghrib' : 'isyak'; }

  // jadual JAKIM bulan ini, dan bulan depan selepas 15 hari bulan
  async muat() {
    const { zon, data } = this.d; if (!zon || !navigator.onLine || this.memuat) return; const [y, m, d] = this.tarikh(), P = [[y, m]]; if (d > 15) P.push(m === 12 ? [y + 1, 1] : [y, m + 1]);
    const guna = P.map(([a, b]) => `${zon}-${a}-${dua(b)}`); let baru = false; this.memuat = true;
    for (let i = 0; i < P.length; i++) if (!data[guna[i]]) try {
      const j = await (await fetch(`${API}v2/solat/${zon}?year=${P[i][0]}&month=${P[i][1]}`)).json(), H = j.prayers.map(p => [p.fajr, p.syuruk, p.dhuhr, p.asr, p.maghrib, p.isha, p.hijri || '']);
      if (j.zone === zon && H.length > 27 && H.every(h => h.slice(0, 6).every((v, n) => Number.isInteger(v) && (!n || v > h[n - 1])))) { data[guna[i]] = H; baru = true; }
    } catch { /* tiada internet: kiraan dalam telefon dipakai dahulu */ }
    this.memuat = false; if (this.d.zon !== zon) return this.muat(); if (baru) { for (const k of Object.keys(data)) if (!guna.includes(k)) delete data[k]; this.simpan(); this.siar(); }
  }
  tetap(x) { this.d = { hanafi: this.d.hanafi, ...x, data: this.d.zon && this.d.zon === x.zon ? this.d.data : {} }; this.nota = ''; this.simpan(); this.siar(); return this.muat(); }
  hanafi(b) { this.d.hanafi = b; this.simpan(); this.siar(); }

  // mesti dipanggil dari satu tekanan butang. Koordinat dibundarkan (kira-kira 1 km) dan hanya dipakai untuk mencari zon
  lokasi() {
    if (this.sibuk) return this.sibuk; this.nota = 'Mencari lokasi';
    this.sibuk = (async () => {
      const p = await new Promise((y, x) => { if (!navigator.geolocation) return x({ code: 2 }); navigator.geolocation.getCurrentPosition(y, x, { timeout: 15000, maximumAge: 6e5, enableHighAccuracy: false }); }).catch(e => ({ e }));
      if (p.e) { this.nota = p.e.code === 1 ? 'Lokasi tak dibenarkan. Pilih zon di bawah, atau benarkan lokasi dalam tetapan telefon.' : 'Lokasi tak dapat dicari. Pilih zon di bawah.'; this.siar(); return false; }
      const la = +p.coords.latitude.toFixed(2), lo = +p.coords.longitude.toFixed(2);
      if (la > 0.8 && la < 7.6 && lo > 99.5 && lo < 119.5) {
        let z = null, pasti = false; try { const j = await (await fetch(`${API}zones/${la}/${lo}`)).json(); pasti = true; if (ZON[j.zone]) z = j.zone; } catch { /* cari zon terdekat */ }
        const jauh = k => Math.hypot(la - ZON[k][2], (lo - ZON[k][3]) * Math.cos(la * Math.PI / 180)); if (!pasti && /^Asia\/(Kuala_Lumpur|Kuching)$/.test(this.tz)) z = Object.keys(ZON).sort((a, b) => jauh(a) - jauh(b))[0];
        if (z) { await this.tetap({ zon: z }); return true; }
      }
      await this.tetap({ lat: +la.toFixed(1), lon: +lo.toFixed(1) }); return true;
    })().finally(() => { this.sibuk = null; }); this.siar(); return this.sibuk;
  }

  // ---------- paparan ----------
  get namaTempat() { return this.d.zon ? ZON[this.d.zon][1] : this.tz.split('/').pop().replace(/_/g, ' '); }
  get kaedah() { return Kira.kaedah(this.tz)[0]; }
  jam(ms, tempat) { return new Intl.DateTimeFormat(tempat, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: this.zonMasa }).format(ms); }
  hijri() { const h = this.sehari()?.hijri; if (!h) return null; const [y, m, d] = h.split('-').map(Number); return HIJRI[m - 1] && { d, bulan: HIJRI[m - 1], y }; }
}
export { ZON, IDS, HIJRI };
