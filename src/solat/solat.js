// Solat penuh: menyusun langkah, gerakan, bacaan dan kamera dari niat hingga salam.
// Tiada langkau: solat berjalan sendiri dari awal sampai akhir.
import { Suara } from './suara.js';

const KAMERA = {
  niat: { az: -22, el: 3 }, takbir: { az: 12, el: 4 }, qiam: { az: 16, el: 7 }, rukuk: { az: -82, el: 5 }, iktidal: { az: -28, el: 4 }, qunut: { az: 14, el: 7 }, bangun: { az: -48, el: 7 },
  sujud: { az: -52, el: 16 }, duduk: { az: -66, el: 9 }, awal: { az: -62, el: 10 }, akhir: { az: -62, el: 10 }, selawat: { az: -44, el: 9 }, kanan: { az: -10, el: 6 }, kiri: { az: 10, el: 6 },
};
// wirid dan doa: selang-seli antara depan dan belakang, supaya Kaabah kelihatan di hadapan avatar
const KAMERA_WIRID = [{ az: -34, el: 8 }, { az: 172, el: 5 }, { az: -30, el: 7 }, { az: 34, el: 8 }, { az: 174, el: 5 }];
const SERENTAK = new Set(['takbir', 'samia', 'salam']); // dibaca sambil bergerak

const SURAH = { 1: 'k', 2: 'i' }; // surah asal rakaat 1 dan 2: al-Kauthar, al-Ikhlas
// doa yang ditulis sendiri tiada rakaman: masa membaca mengikut panjang teks, cukup perlahan untuk dibaca kuat
export const masaBaca = ([arab, rumi]) => Math.max(4, (arab.match(/[\u0621-\u064a]/g) || []).length / 5 + (arab ? 0 : rumi.length / 9) + 2);

export class Solat extends EventTarget {
  constructor({ data, pemain, kamera }) { super(); Object.assign(this, { data, pemain, kamera }); this.suara = new Suara(data); this.giliran = 0; this.jam = 0; this.menunggu = []; this.keadaan = 'sedia'; }

  siar(n, d) { this.dispatchEvent(new CustomEvent(n, { detail: d })); }
  // niat Melayu ditukar kepada bahasa pengguna; dalam bahasa Arab lafaz Arab sudah memadai
  urutan(o) {
    if (o.wirid) return o.wirid;
    const b = o.bahasa || 'ms', S = this.data.surah; let L = this.data.urutan[`${o.waktu}_${o.penuh ? 'penuh' : 'ringkas'}`];
    // surah pilihan pengguna bagi rakaat 1 dan 2
    if (o.penuh) L = L.map(x => { const s = x[2] === 'Surah ' + S[SURAH[x[0]]]?.[0] && S[o['surah' + x[0]]]; return s ? [...x.slice(0, 2), 'Surah ' + s[0], x[3], s[1], ...x.slice(5)] : x; });
    if (b === 'ms') return L;
    return L.map((x, i) => (i ? x : [...x.slice(0, 4), x[4].flatMap(k => (!k.startsWith('niat_ms') ? k : b === 'ar' ? [] : k.replace('niat_ms', 'niat_' + b))), x[5]]));
  }
  jumlahRakaat(o) { return this.data.waktu[o.waktu][1]; }
  // anggaran minit berdasarkan panjang teks Arab
  minit(o) { let s = 0; for (const [, , , , l, , x = 1] of this.urutan(o)) { s += o.wirid ? 1 : 2.2; for (const k of l) { if (k[0] === '@') { s += masaBaca(this.data.bacaan[k]); continue; } const h = (this.data.bacaan[k][0].match(/[\u0621-\u064a]/g) || []).length / 8 + 1; s += x > 1 ? x * (h - 0.5) : h + (o.ikut && !SERENTAK.has(k) ? this.masaGiliran(h) : 0.4); } } return Math.max(1, Math.round(s / 60)); }
  masaGiliran(d) { return Math.max(2.5, d * 1.6 + 0.8); }

  // jam sendiri: berhenti apabila dijeda, jadi semua masa tunggu ikut berhenti
  kemaskini(dt) { if (this.keadaan !== 'jalan') return; this.jam += dt; this.menunggu = this.menunggu.filter(x => this.jam < x.t || (x.y(), false)); }
  tunggu(s) { return new Promise(y => this.menunggu.push({ t: this.jam + s, y })); }

  async mula(o) {
    const g = ++this.giliran; this.pilihan = o; this.menunggu = []; this.keadaan = 'jalan'; this.badan = null; this.duduk = o.duduk;
    await this.suara.buka();
    this.pemain.modSolat = true; this.pemain.laju = 1;
    this.siar('keadaan');
    const L = this.urutan(o); this.panaskan(L, 0, 0);
    try {
      for (let i = 0; i < L.length; i++) { await this.langkah(L, i, g); if (g !== this.giliran) return; }
      await this.pemain.klip(o.wirid ? 'turun_doa' : 'salam_selesai'); if (g !== this.giliran) return;
      this.keadaan = 'tamat'; this.siar('keadaan');
    } catch (e) { if (g === this.giliran) { console.error(e); this.tamat(); } }
  }

  // muat beberapa bacaan di hadapan supaya tiada jeda
  panaskan(L, i, j) { let n = 0; for (; i < L.length && n < 5; i++, j = 0) for (; j < L[i][4].length && n < 5; j++, n++) if (L[i][4][j][0] !== '@') this.suara.ambil(L[i][4][j], this.pilihan).catch(() => {}); }

  klipUntuk(p) {
    const d = this.badan;
    if (p === 'iktidal') return !d ? ['berdiri'] : d === 'rukuk' ? ['iktidal'] : d === 'awal' ? ['bangun_awal'] : ['bangun'];
    return { takbir: ['takbiratul_ihram'], qiam: d === 'takbir' ? ['bersedekap'] : [], rukuk: ['rukuk'], qunut: ['qunut'], sujud: d === 'qunut' ? ['selepas_qunut', 'sujud'] : d === 'duduk' ? ['sujud_kedua'] : ['sujud'],
      duduk: ['duduk_antara_dua_sujud'], awal: ['duduk_awal'], akhir: ['duduk_akhir'], selawat: [], kanan: ['salam_kanan'], kiri: ['salam_tengah', 'salam_kiri'] }[p] || [];
  }

  // satu langkah wirid atau doa. Zikir berulang dikira pada skrin
  async langkahWirid(L, i, g) {
    const [, p, tajuk, , baris, nota, kali = 1, kumpulan] = L[i], o = this.pilihan, sah = () => g === this.giliran;
    this.siar('langkah', { i, jumlah: L.length, p, tajuk, nota, kumpulan }); this.kamera.ke({ ...KAMERA_WIRID[i % KAMERA_WIRID.length], fokus: 'badan', s: 2.2 });
    if (!this.badan && !this.duduk) { await this.pemain.klip('turun_duduk', 0.4, 1.6); if (!sah()) return; }
    if (!this.badan && this.duduk !== 'salam') { await this.pemain.klip('turun_doa', 0.6); if (!sah()) return; }
    if (p === 'doa' && this.badan !== 'doa') { await this.pemain.klip('doa_duduk', 0.3); if (!sah()) return; }
    this.badan = p;
    for (let j = 0; j < baris.length; j++) for (let n = 1; n <= kali; n++) {
      const k = baris[j], teks = this.data.bacaan[k]; if (n === 1) this.panaskan(L, i, j + 1);
      if (k[0] === '@') { const m = masaBaca(teks); this.siar('baris', { k, teks, fasa: 'baca', masa: m }); await this.tunggu(m + 0.35); if (!sah()) return; continue; }
      this.siar('baris', { k, teks, fasa: kali > 1 ? 'kira' : 'dengar', kira: n, kali });
      const s = await this.suara.main(k, o); if (!sah()) { this.suara.diam(); return; }
      const d = s.tempoh ?? Math.max(1.5, teks[1].length / 11); if (s.tempoh === null && kali === 1) this.siar('baris', { k, teks, fasa: 'baca', masa: d });
      await (s.habis ?? this.tunggu(d)); if (!sah()) return;
      if (o.ikut && kali === 1 && k !== 'amin2') { const m = this.masaGiliran(d); this.siar('baris', { k, teks, fasa: 'giliran', masa: m }); await this.tunggu(m); } else await this.tunggu(kali > 1 ? 0.45 : 0.35);
      if (!sah()) return;
    }
    await this.tunggu(0.4);
  }

  async langkah(L, i, g) {
    if (this.pilihan.wirid) return this.langkahWirid(L, i, g);
    const [r, p, tajuk, rukun, baris, nota] = L[i], o = this.pilihan, klip = this.klipUntuk(p), sah = () => g === this.giliran;
    const bangun = p === 'iktidal' && this.badan && this.badan !== 'rukuk', kam = KAMERA[!this.badan ? 'niat' : bangun ? 'bangun' : p];
    const niat = !this.badan; // teks niat terus dipaparkan sementara avatar berdiri tegak
    this.badan = p === 'iktidal' && !bangun ? 'iktidal' : bangun ? 'qiam' : p;
    this.siar('langkah', { i, jumlah: L.length, r, p, tajuk, rukun, nota });
    this.kamera.ke({ ...kam, fokus: 'badan' });
    // salam kedua: muka kembali ke hadapan dahulu, kemudian salam diucap sambil berpaling
    if (p === 'kiri') { await this.pemain.klip(klip.shift()); if (!sah()) return; }
    const gerak = (async () => { for (const k of klip) { if (sah()) await this.pemain.klip(k); } })();
    for (let j = 0; j < baris.length; j++) {
      const k = baris[j], serentak = j === 0 && SERENTAK.has(k);
      if (!serentak && !(niat && j === 0)) { await gerak; if (!sah()) return; }
      if (p === 'awal' || p === 'akhir') this.tahiyat(p, k);
      this.panaskan(L, i, j + 1);
      this.siar('baris', { k, teks: this.data.bacaan[k], fasa: 'dengar' });
      const s = await this.suara.main(k, o); if (!sah()) { this.suara.diam(); return; }
      const d = s.tempoh ?? Math.max(1.5, this.data.bacaan[k][1].length / 11 || 4);
      if (s.tempoh === null) this.siar('baris', { k, teks: this.data.bacaan[k], fasa: 'baca', masa: d });
      if (k === 't4') this.tunggu(d * 0.62).then(() => sah() && this.pemain.klip(p === 'awal' ? 'telunjuk_awal_naik' : 'telunjuk_akhir_naik'));
      await (s.habis ?? this.tunggu(d)); if (!sah()) return;
      if (o.ikut && !serentak) { const m = this.masaGiliran(d); this.siar('baris', { k, teks: this.data.bacaan[k], fasa: 'giliran', masa: m }); await this.tunggu(m); } else await this.tunggu(serentak ? 0.5 : 0.35);
      if (!sah()) return;
      if (k === 't5') { this.pemain.klip(p === 'awal' ? 'telunjuk_awal_turun' : 'telunjuk_akhir_turun'); this.kamera.ke({ ...KAMERA[p], fokus: 'badan' }); }
    }
    await gerak; if (sah()) await this.tunggu(0.5);
  }

  // tahiyat: tunjuk kaki dari belakang, kemudian telunjuk semasa syahadah
  tahiyat(p, k) {
    if (k === 't2') this.kamera.ke({ az: -160, el: 16, fokus: 'kaki' });
    if (k === 't3') this.kamera.ke({ ...KAMERA[p], fokus: 'badan' });
    if (k === 't4') this.kamera.ke({ az: -50, el: 17, fokus: 'jari' });
  }

  jeda() { if (this.keadaan !== 'jalan') return; this.keadaan = 'jeda'; this.pemain.bekuSolat = true; this.suara.jeda(); this.siar('keadaan'); }
  sambung() { if (this.keadaan !== 'jeda') return; this.keadaan = 'jalan'; this.pemain.bekuSolat = false; this.suara.sambung(); this.siar('keadaan'); }
  tamat() { this.giliran++; this.pilihan = null; this.menunggu = []; this.suara.diam(); this.suara.sambung(); this.keadaan = 'sedia'; this.pemain.modSolat = this.pemain.bekuSolat = false; this.siar('keadaan'); }
}
