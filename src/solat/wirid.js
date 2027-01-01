// Wirid dan doa selepas solat: pilihan pengguna dan susunan langkah. Teks, turutan dan peraturan susunan daripada I Prayer.
const LALAI = { set: 'biasa', milik: null, pb: 0, pn: 1, kira: 33 };

export class Wirid {
  constructor(data, ingat) {
    this.data = data; this.ingat = ingat; this.peta = new Map(data.doa.map(d => [d.id, d])); let o = null; try { o = JSON.parse(ingat.baca('wirid', 'null')); } catch { /* data rosak */ }
    o = { ...LALAI, ...o }; if (!data.pembuka[o.pb]) o.pb = LALAI.pb; if (!data.penutup[o.pn]) o.pn = LALAI.pn; if (![10, 33].includes(o.kira)) o.kira = 33;
    o.milik = Array.isArray(o.milik) ? o.milik.filter(i => this.peta.has(i)) : null; if (!(o.set === 'milik' ? o.milik : data.susunan.some(s => s.id === o.set))) o.set = LALAI.set; this.o = o;
  }

  ubah(x) { Object.assign(this.o, x); this.ingat.tulis('wirid', JSON.stringify(this.o)); }
  // Allahumma dahulu, kemudian doa lain dan Rabbi, kemudian Rabbana; "Rabbana atina fid-dunya" sentiasa paling akhir
  susun(l) { const a = [0, 1, 2].flatMap(k => l.filter(i => i !== 'dunia' && this.peta.get(i).jenis === k)); return l.includes('dunia') ? [...a, 'dunia'] : a; }
  get doa() { return this.susun(this.o.set === 'milik' ? this.o.milik : this.data.susunan.find(s => s.id === this.o.set).doa); }
  get nama() { return this.o.set === 'milik' ? 'Susunan anda' : this.data.susunan.find(s => s.id === this.o.set).nama; }
  // tambah atau buang satu doa: susunan siap menjadi susunan anda sendiri
  togol(id) { const d = this.doa; this.ubah({ set: 'milik', milik: d.includes(id) ? d.filter(i => i !== id) : [...d, id] }); }

  // langkah dalam bentuk yang sama seperti solat: [rakaat, gerakan, tajuk, rukun, baris, nota, kali, kumpulan]
  urutan() {
    const { data: D, o } = this, d = (t, l, n = '') => [0, 'doa', t, 0, l, n, 1, 'Doa'];
    return [...D.wirid.map(([k, t, l, n, x]) => [0, 'wirid', t, 0, l, n, x ? o.kira : 1, k]), d('Pembuka doa', D.pembuka[o.pb][1], 'Angkat kedua-dua tangan.'),
      // "terima" sudah ada dalam penutup ketiga
      ...this.doa.filter(i => i !== 'terima' || o.pn !== 2).map(i => { const x = this.peta.get(i); return d(x.tajuk, x.baris, x.sumber); }), d('Penutup doa', [...D.penutup[o.pn][1], 'amin2'], 'Tutup doa dengan selawat dan puji Allah.')];
  }
}
