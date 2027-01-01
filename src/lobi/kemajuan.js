// Jejak belajar pengguna. Disimpan dalam telefon sahaja; tiada akaun dan tiada pelayan.
// Setiap nilai datang daripada perbuatan sebenar dalam aplikasi (gerakan ditonton sampai habis, solat sampai salam).
const HARI = t => { const d = new Date(t ?? Date.now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const semalam = h => { const [y, m, d] = h.split('-').map(Number); return HARI(new Date(y, m - 1, d - 1).getTime()); };
export const MISI = [
  { id: 'posisi', nama: 'Tonton tiga posisi solat hingga habis', sasar: 3, mata: 20 },
  { id: 'terang', nama: 'Baca penerangan satu posisi', sasar: 1, mata: 10 },
  { id: 'solat', nama: 'Ikut satu solat penuh hingga salam', sasar: 1, mata: 50 },
  { id: 'wirid', nama: 'Habiskan wirid dan doa selepas solat', sasar: 1, mata: 30 },
];
export const GANJARAN = [{ hari: 3, mata: 30 }, { hari: 7, mata: 100 }];
const TAHAP = n => 50 * n * (n - 1); // mata untuk memulakan tahap n: 0, 100, 300, 600, 1000 ...
const kosong = () => ({ v: 1, nama: '', mata: 0, posisi: [], waktu: [], solat: 0, turut: 0, terakhir: '', dituntut: [], hari: { tarikh: '', posisi: [], terang: 0, solat: 0, wirid: 0, dituntut: [] } });

export class Kemajuan extends EventTarget {
  constructor(ingat) { super(); this.ingat = ingat; let d = null; try { d = JSON.parse(ingat.baca('jejak', 'null')); } catch { /* data rosak: mula semula */ } this.d = d?.v === 1 ? { ...kosong(), ...d } : kosong(); this.hariIni(); }
  hariIni() { const h = HARI(), d = this.d; if (d.hari.tarikh !== h) d.hari = { ...kosong().hari, tarikh: h }; if (d.terakhir && d.terakhir !== h && d.terakhir !== semalam(h)) { d.turut = 0; d.dituntut = []; } return d.hari; }
  simpan() { this.ingat.tulis('jejak', JSON.stringify(this.d)); this.dispatchEvent(new Event('ubah')); }
  aktifHariIni() { const d = this.d, h = d.hari.tarikh; if (d.terakhir === h) return; d.turut = d.terakhir === semalam(h) ? d.turut + 1 : 1; if (d.turut === 1 || d.turut > 7) { if (d.turut > 7) d.turut = 1; d.dituntut = []; } d.terakhir = h; }

  tontonPosisi(id) { const h = this.hariIni(), d = this.d; if (h.posisi.includes(id) && d.posisi.includes(id)) return; if (!h.posisi.includes(id)) h.posisi.push(id); if (!d.posisi.includes(id)) d.posisi.push(id); this.aktifHariIni(); this.simpan(); }
  bacaPenerangan() { const h = this.hariIni(); if (h.terang) return; h.terang = 1; this.aktifHariIni(); this.simpan(); }
  siapSolat(waktu) { const h = this.hariIni(), d = this.d; h.solat++; d.solat++; if (!d.waktu.includes(waktu)) d.waktu.push(waktu); this.aktifHariIni(); this.simpan(); }

  siapWirid() { const h = this.hariIni(); h.wirid = (h.wirid || 0) + 1; this.aktifHariIni(); this.simpan(); }

  misi() { const h = this.hariIni(), n = { posisi: h.posisi.length, terang: h.terang, solat: h.solat, wirid: h.wirid || 0 }; return MISI.map(m => ({ ...m, kini: Math.min(m.sasar, n[m.id]), siap: n[m.id] >= m.sasar, dituntut: h.dituntut.includes(m.id) })); }
  ganjaran() { return GANJARAN.map(g => ({ ...g, siap: this.d.turut >= g.hari, dituntut: this.d.dituntut.includes(g.hari) })); }
  tuntutMisi(id) { const m = this.misi().find(x => x.id === id); if (!m?.siap || m.dituntut) return 0; this.d.hari.dituntut.push(id); this.d.mata += m.mata; this.simpan(); return m.mata; }
  tuntutGanjaran(h) { const g = this.ganjaran().find(x => x.hari === h); if (!g?.siap || g.dituntut) return 0; this.d.dituntut.push(h); this.d.mata += g.mata; this.simpan(); return g.mata; }
  get menunggu() { return { misi: this.misi().filter(m => m.siap && !m.dituntut).length, ganjaran: this.ganjaran().filter(g => g.siap && !g.dituntut).length }; }
  tahap() { let n = 1; while (TAHAP(n + 1) <= this.d.mata) n++; const a = TAHAP(n), b = TAHAP(n + 1); return { n, mata: this.d.mata, baki: b - this.d.mata, nisbah: (this.d.mata - a) / (b - a) }; }
  pencapaian() { const d = this.d; return [
    { nama: 'Langkah pertama', info: 'Tonton satu posisi hingga habis', kini: d.posisi.length, sasar: 1 }, { nama: 'Sepuluh posisi', info: 'Tonton kesemua 10 posisi solat', kini: d.posisi.length, sasar: 10 },
    { nama: 'Solat pertama', info: 'Ikut satu solat penuh hingga salam', kini: d.solat, sasar: 1 }, { nama: 'Lima waktu', info: 'Ikut solat penuh bagi kelima-lima waktu', kini: d.waktu.length, sasar: 5 },
  ].map(p => ({ ...p, kini: Math.min(p.kini, p.sasar), siap: p.kini >= p.sasar })); }
  namakan(n) { this.d.nama = n.trim().slice(0, 24); this.simpan(); }
}
