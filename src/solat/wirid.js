// Wirid dan doa selepas solat: pilihan pengguna, doa sendiri dan susunan langkah. Teks, turutan dan peraturan susunan daripada I Prayer.
const LALAI = { set: 'biasa', milik: null, cara: 'auto', caraMilik: 'auto', pb: 0, pn: 1, kira: 33, sendiri: [], simpanan: [] };
export const HAD = { tajuk: 60, teks: 600, nama: 40 };
const polos = t => t.replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/\u0671/g, '\u0627').replace(/^[^\u0621-\u064a]+/, '');

// jenis doa daripada perkataan pertama: 0 Allahumma, 1 doa lain dan Rabbi, 2 Rabbana
export function jenisDoa({ d = '', a = '' }) {
  const p = polos(a), m = d.trim().toLowerCase(); if (p) return p.startsWith('اللهم') ? 0 : p.startsWith('ربنا') ? 2 : 1;
  return /^(ya allah|allahumma|allaahumma)/.test(m) ? 0 : /^(rabbana|rabbanaa|ya tuhan kami|wahai tuhan kami)/.test(m) ? 2 : 1;
}
// teks panjang dipecahkan di hujung baris, ayat atau perkataan, supaya setiap bahagian muat pada skrin
export function pecah(teks, had = 130) {
  const keluar = [], muat = (kini, x) => (kini + x).trim().length <= had;
  for (const baris of teks.split(/\n+/).map(x => x.trim()).filter(Boolean)) {
    let kini = ''; const tambah = x => { if (kini && !muat(kini, x)) { keluar.push(kini.trim()); kini = ''; } kini += x; };
    for (const ayat of baris.match(/[^.!?؟۔。！？]*[.!?؟۔。！？]+\s*|[^.!?؟۔。！？]+$/g) || [baris]) {
      if (muat('', ayat)) tambah(ayat); else for (const kata of ayat.match(/\S+\s*/g)) for (let i = 0, h = [...kata]; i < h.length; i += had) tambah(h.slice(i, i + had).join(''));
    }
    if (kini.trim()) keluar.push(kini.trim());
  }
  return keluar;
}

export class Wirid {
  constructor(data, ingat, bacaan = data.bacaan) {
    this.data = data; this.ingat = ingat; this.bacaan = bacaan; this.peta = new Map(data.doa.map(d => [d.id, d])); let o = null; try { o = JSON.parse(ingat.baca('wirid', 'null')); } catch { /* data rosak */ }
    o = { ...LALAI, ...o }; if (!data.pembuka[o.pb]) o.pb = LALAI.pb; if (!data.penutup[o.pn]) o.pn = LALAI.pn; if (![10, 33].includes(o.kira)) o.kira = 33; if (o.cara !== 'sendiri') o.cara = 'auto';
    const s = x => typeof x === 'string'; o.sendiri = (Array.isArray(o.sendiri) ? o.sendiri : []).filter(x => x && s(x.id) && x.id[0] === '@' && s(x.tajuk) && s(x.d) && s(x.a)); this.o = o; for (const x of o.sendiri) this.daftar(x);
    const sah = l => l.filter(i => this.peta.has(i)); o.milik = Array.isArray(o.milik) ? sah(o.milik) : null;
    o.simpanan = (Array.isArray(o.simpanan) ? o.simpanan : []).filter(x => x && s(x.id) && s(x.nama) && Array.isArray(x.doa)).map(x => ({ ...x, doa: sah(x.doa), cara: x.cara === 'sendiri' ? 'sendiri' : 'auto', pb: data.pembuka[x.pb] ? x.pb : LALAI.pb, pn: data.penutup[x.pn] ? x.pn : LALAI.pn }));
    if (!(o.set === 'milik' ? o.milik : this.siapSedia(o.set) || this.simpanan(o.set))) o.set = LALAI.set;
  }

  ubah(x) { Object.assign(this.o, x); this.ingat.tulis('wirid', JSON.stringify(this.o)); }
  siapSedia(id) { return this.data.susunan.find(s => s.id === id); }
  simpanan(id) { return this.o.simpanan.find(s => s.id === id); }
  jenis(id) { return this.peta.get(id).jenis; }
  // Allahumma dahulu, kemudian doa lain dan Rabbi, kemudian Rabbana; "Rabbana atina fid-dunya" sentiasa paling akhir
  susun(l) { const a = [0, 1, 2].flatMap(k => l.filter(i => i !== 'dunia' && this.jenis(i) === k)); return l.includes('dunia') ? [...a, 'dunia'] : a; }
  get cara() { return this.siapSedia(this.o.set) ? 'auto' : this.o.cara; }
  get doa() { const { o } = this, l = o.set === 'milik' ? o.milik : (this.simpanan(o.set) || this.siapSedia(o.set)).doa; return this.cara === 'auto' ? this.susun(l) : [...l]; }
  get nama() { return this.o.set === 'milik' ? 'Susunan anda' : (this.simpanan(this.o.set) || this.siapSedia(this.o.set)).nama; }

  // pilih susunan siap, susunan bernama atau susunan semasa
  pilih(set) { const x = this.simpanan(set); this.ubah(x ? { set, cara: x.cara, pb: x.pb, pn: x.pn } : { set, cara: set === 'milik' ? this.o.caraMilik : 'auto' }); }
  // sebarang perubahan: susunan bernama dikemas kini terus, yang lain menjadi susunan anda
  tetap(doa, cara = this.cara) {
    const x = this.simpanan(this.o.set); if (cara === 'auto') doa = this.susun(doa);
    if (x) { Object.assign(x, { doa, cara }); this.ubah({ cara }); } else this.ubah({ set: 'milik', milik: doa, cara, caraMilik: cara });
  }
  tukarCara(c) { this.tetap(this.doa, c); }
  hujung(k, v) { const x = this.simpanan(this.o.set); if (x) x[k] = v; this.ubah({ [k]: v }); }
  togol(id) { const d = this.doa, n = d.at(-1) === 'dunia' ? d.length - 1 : d.length; this.tetap(d.includes(id) ? d.filter(i => i !== id) : [...d.slice(0, n), id, ...d.slice(n)]); }
  alih(id, n) { const d = this.doa, i = d.indexOf(id), j = i + n; if (i < 0 || j < 0 || j >= d.length) return; [d[i], d[j]] = [d[j], d[i]]; this.tetap(d, 'sendiri'); }
  simpan(nama) { const id = '#' + Date.now(), x = { id, nama: nama.trim().slice(0, HAD.nama), doa: this.doa, cara: this.cara, pb: this.o.pb, pn: this.o.pn }; this.ubah({ simpanan: [...this.o.simpanan, x], set: id, cara: x.cara, milik: null }); return x; }
  padamSusunan() { const x = this.simpanan(this.o.set); if (!x) return null; this.ubah({ simpanan: this.o.simpanan.filter(y => y !== x), set: 'milik', milik: [...x.doa], cara: x.cara, caraMilik: x.cara }); return x; }

  // ---------- doa sendiri: tiada rakaman, jadi dibaca sendiri mengikut panjang teks ----------
  daftar(x) {
    for (const k of Object.keys(this.bacaan)) if (k.startsWith(x.id + '/')) delete this.bacaan[k];
    const a = pecah(x.a, 120), d = pecah(x.d), pasang = a.length === d.length, l = pasang ? a.map((y, i) => [y, d[i], '']) : [...a.map(y => [y, '', '']), ...d.map(y => ['', y, ''])];
    this.peta.set(x.id, { id: x.id, tajuk: x.tajuk, sumber: '', baris: l.map((y, i) => { const k = `${x.id}/${i}`; this.bacaan[k] = y; return k; }), jenis: jenisDoa(x), sendiri: true });
  }
  tulis({ id, tajuk, d, a }) {
    const baru = !id, x = { id: id || '@' + Date.now(), tajuk: tajuk.trim().slice(0, HAD.tajuk) || 'Doa sendiri', d: d.trim().slice(0, HAD.teks), a: a.trim().slice(0, HAD.teks) };
    this.daftar(x); this.ubah({ sendiri: baru ? [...this.o.sendiri, x] : this.o.sendiri.map(y => (y.id === id ? x : y)) }); if (baru) this.togol(x.id); return x;
  }
  padam(id) {
    const x = this.o.sendiri.find(y => y.id === id), buang = l => l.filter(i => i !== id); if (!x) return null; for (const s of this.o.simpanan) s.doa = buang(s.doa);
    this.ubah({ sendiri: this.o.sendiri.filter(y => y !== x), milik: this.o.milik && buang(this.o.milik) }); for (const k of this.peta.get(id).baris) delete this.bacaan[k]; this.peta.delete(id); return x;
  }

  // langkah dalam bentuk yang sama seperti solat: [rakaat, gerakan, tajuk, rukun, baris, nota, kali, kumpulan]
  urutan() {
    const { data: D, o } = this, d = (t, l, n = '') => [0, 'doa', t, 0, l, n, 1, 'Doa'];
    return [...D.wirid.map(([k, t, l, n, x]) => [0, 'wirid', t, 0, l, n, x ? o.kira : 1, k]), d('Pembuka doa', D.pembuka[o.pb][1], 'Angkat kedua-dua tangan.'),
      // "terima" sudah ada dalam penutup ketiga
      ...this.doa.filter(i => i !== 'terima' || o.pn !== 2).map(i => { const x = this.peta.get(i); return d(x.tajuk, x.baris, x.sumber); }), d('Penutup doa', [...D.penutup[o.pn][1], 'amin2'], 'Tutup doa dengan selawat dan puji Allah.')];
  }
}
