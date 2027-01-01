// Tasbih digital: kiraan zikir, sasaran dan jumlah harian. Teks zikir diambil daripada data wirid dan solat, tidak ditaip di sini.
import { kodHari } from './jejak.js';

// id: [nama, kunci bacaan, sasaran asal]
export const ZIKIR = { solat: ['Selepas solat', ['z1', 'z2', 'z3'], 33], z1: ['Subhanallah', ['z1'], 33], z2: ['Alhamdulillah', ['z2'], 33], z3: ['Allahu akbar', ['z3'], 33], ist: ['Istighfar', ['ist1'], 100], selawat: ['Selawat', ['s1'], 100], bebas: ['Kiraan bebas', [], 0] };
export const PENUTUP = ['w3', 'w4a', 'w4b', 'w4c']; // tahlil selepas 33, 33, 33

export class Tasbih extends EventTarget {
  constructor(ingat) {
    super(); this.ingat = ingat; let d = null; try { d = JSON.parse(ingat.baca('tasbih', 'null')); } catch { /* data rosak */ }
    const nombor = (x, l = 0) => (Number.isInteger(x) && x >= 0 && x < 1e7 ? x : l), pilih = Object.hasOwn(ZIKIR, d?.pilih) ? d.pilih : 'solat';
    this.o = { pilih, n: nombor(d?.n), langkah: Math.min(nombor(d?.langkah), ZIKIR[pilih][1].length), pusing: nombor(d?.pusing), sasar: [0, 33, 100].includes(d?.sasar) ? d.sasar : ZIKIR[pilih][2], getar: d?.getar !== false, hari: typeof d?.hari === 'string' ? d.hari : kodHari(), jumlah: nombor(d?.jumlah) };
  }
  get berangkai() { return this.o.pilih === 'solat'; } // tiga zikir bersambung, 33 setiap satu
  get sasar() { return this.berangkai ? 33 : this.o.sasar; }
  get selesai() { return this.berangkai && this.o.langkah >= 3; }
  get kunci() { const k = ZIKIR[this.o.pilih][1]; return this.selesai ? PENUTUP : k.length ? [k[Math.min(this.o.langkah, k.length - 1)]] : []; }
  get jumlah() { return this.o.hari === kodHari() ? this.o.jumlah : 0; }
  simpan() { this.ingat.tulis('tasbih', JSON.stringify(this.o)); this.dispatchEvent(new Event('ubah')); }

  // pulangkan 'kira', 'cukup' (sasaran dicapai) atau 'selesai' (rangkaian selepas solat habis)
  kira() {
    const o = this.o; if (this.selesai) return 'habis'; this.lama = { ...o, jumlah: this.jumlah, hari: kodHari() }; o.jumlah = this.jumlah + 1; o.hari = kodHari(); o.n++; let hasil = 'kira';
    if (this.sasar && o.n >= this.sasar) { o.n = 0; hasil = 'cukup'; if (this.berangkai) { if (++o.langkah >= 3) hasil = 'selesai'; } else o.pusing++; }
    this.simpan(); return hasil;
  }
  undur() { // satu kiraan sahaja, termasuk merentas sasaran
    const o = this.o; if (this.lama) { this.o = { ...this.lama, getar: o.getar }; this.lama = null; } else if (o.n) { o.n--; if (this.jumlah) o.jumlah--; } else return; this.simpan();
  }
  get bolehUndur() { return !!this.lama || this.o.n > 0; }
  get kosong() { return !this.o.n && !this.o.pusing && !this.o.langkah; }
  semula() { const { getar, jumlah, hari } = this.o, s = { ...this.o }; Object.assign(this.o, { n: 0, pusing: 0, langkah: 0, getar, jumlah, hari }); this.lama = null; this.simpan(); return () => { this.o = { ...s, jumlah: this.o.jumlah, hari: this.o.hari }; this.simpan(); }; }
  pilih(id) { if (id === this.o.pilih) return; Object.assign(this.o, { pilih: id, n: 0, pusing: 0, langkah: 0, sasar: ZIKIR[id][2] }); this.lama = null; this.simpan(); }
  tetapSasar(n) { if (n === this.o.sasar) return; Object.assign(this.o, { sasar: n, n: 0, pusing: 0 }); this.lama = null; this.simpan(); }
  getar(b) { this.o.getar = b; this.simpan(); }
}
