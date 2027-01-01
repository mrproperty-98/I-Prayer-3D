// Jejak solat: lima waktu setiap hari, solat sunat dan qada. Disimpan dalam telefon sahaja. Peraturan sama seperti I Prayer.
export const FARDU = ['subuh', 'zuhur', 'asar', 'maghrib', 'isyak'];
export const SUNAT = [['rawatib', 'Rawatib'], ['tahajud', 'Tahajud'], ['witir', 'Witir'], ['dhuha', 'Dhuha'], ['tarawih', 'Tarawih'], ['taubat', 'Taubat'], ['hajat', 'Hajat'], ['istikharah', 'Istikharah'], ['tasbih', 'Solat tasbih'], ['tmasjid', 'Tahiyatul masjid']];
export const kodHari = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hariKod = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

export class JejakSolat extends EventTarget {
  constructor(ingat) {
    super(); this.ingat = ingat; let d = null; try { d = JSON.parse(ingat.baca('solat', 'null')); } catch { /* data rosak */ }
    const R = {}; for (const [k, v] of Object.entries(d?.hari || {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && Array.isArray(v) && v.length) R[k] = v.filter(x => typeof x === 'string'); this.R = R; this.sunat = (Array.isArray(d?.sunat) ? d.sunat : []).filter(k => SUNAT.some(x => x[0] === k));
  }
  simpan() { this.ingat.tulis('solat', JSON.stringify({ hari: this.R, sunat: this.sunat })); this.dispatchEvent(new Event('ubah')); }
  hari(s) { return this.R[s] || []; }
  siap(s) { return this.hari(s).filter(w => FARDU.includes(w)); }
  uzur(s) { return this.hari(s).includes('uzur'); }
  // solat tertinggal ditanda 'x' + waktu. Hari uzur tidak perlu diqada
  tinggal(s) { const h = this.hari(s); return this.uzur(s) ? [] : FARDU.filter(w => h.includes('x' + w) && !h.includes(w)); }
  qada() { return Object.keys(this.R).sort().flatMap(s => this.tinggal(s).map(w => [s, w])); }

  letak(s, a) { a = [...new Set(a)]; if (a.length) this.R[s] = a; else delete this.R[s]; this.simpan(); }
  // k: 'ya', 'x' (tertinggal) atau '' (buang tanda)
  tetap(s, w, k) { this.letak(s, [...this.hari(s).filter(x => x !== w && x !== 'x' + w), ...(k === 'x' ? ['x' + w] : k ? [w] : [])]); }
  togol(s, w) { const h = this.hari(s); this.letak(s, h.includes(w) ? h.filter(x => x !== w) : [...h, w]); }
  semua(s) { const x = this.tinggal(s), penuh = this.siap(s).length + x.length === 5, lain = this.hari(s).filter(w => w === 'uzur' || w.startsWith('s_')); this.letak(s, penuh ? lain : [...lain, ...FARDU.map(w => (x.includes(w) ? 'x' + w : w))]); }
  pilihSunat(k) { this.sunat = this.sunat.includes(k) ? this.sunat.filter(x => x !== k) : [...this.sunat, k]; this.simpan(); }

  // solat dihabiskan dalam aplikasi. Isyak selepas tengah malam masuk hari sebelumnya
  tanda(w) { if (!FARDU.includes(w)) return; const d = new Date(); if (w === 'isyak' && d.getHours() < 5) d.setDate(d.getDate() - 1); this.tetap(kodHari(d), w, 'ya'); }
  // hari lengkap berturut-turut. Hari ini yang belum lengkap tidak memutuskan, hari uzur dilangkau
  turut() { let n = 0; const d = new Date(), h = kodHari(d); if (this.siap(h).length < 5 && !this.uzur(h)) d.setDate(d.getDate() - 1); for (let i = 0; i < 4000; i++, d.setDate(d.getDate() - 1)) { const s = kodHari(d); if (this.siap(s).length === 5) n++; else if (!this.uzur(s)) break; } return n; }
  bulan(y, m) { const n = new Date(y, m + 1, 0).getDate(), r = { solat: 0, lengkap: 0, sunat: {} }; for (let d = 1; d <= n; d++) { const s = kodHari(new Date(y, m, d)), b = this.siap(s).length; r.solat += b; r.lengkap += b === 5; for (const k of this.hari(s)) if (k.startsWith('s_')) r.sunat[k.slice(2)] = (r.sunat[k.slice(2)] || 0) + 1; } return r; }
}
