// Kira Rakaat: menyelaraskan gerakan (kamera) dan ucapan (suara) menjadi satu kiraan. Tiada DOM.
// Setiap pengesan membuat tuntutan "rakaat selesai". Satu rakaat disahkan sekali sahaja, kemudian kedua-dua mesin diselaraskan supaya
// tuntutan lewat daripada pengesan yang satu lagi tidak dikira semula. Jika bercanggah, kiraan ditahan sehingga ada bukti tambahan.
import { TertibGerak, TertibSuara, F, solat } from './akal.js';

export const NAMA = { qiam: 'Qiam', rukuk: 'Rukuk', iktidal: 'Iktidal', sujud1: 'Sujud pertama', duduk: 'Duduk antara dua sujud', sujud2: 'Sujud kedua', sujud: 'Sujud', lain: 'Duduk', awal: 'Tahiyat awal', akhir: 'Tahiyat akhir', salam: 'Salam' };
export const BACAAN = { takbir: 'Allahu Akbar', samia: 'Sami’Allahu liman hamidah', rabbana: 'Rabbana lakal hamd', salam: 'Salam', qiam: 'Bacaan qiam', zikir: 'Zikir rukuk atau sujud', tahiyat: 'Bacaan tahiyat' };
const LALU = 2500; // ms duduk tanpa tertib yang jelas sebelum ia dinamakan Duduk. Lebih lama selepas sujud kedua: ada yang duduk sebentar sebelum bangun
const SUSULAN = { qiam: 5000, tahiyat: 9000 }; // ms bacaan berterusan sebelum ia boleh melengkapkan tertib. Tahiyat lebih lama: doa duduk antara dua sujud bunyinya hampir sama
const RAPAT = 12000; // ms: satu rakaat tidak mungkin sependek ini, jadi tuntutan suara kedua serapat ini ialah tuntutan yang sama
const TUNGGU = 2600; // ms bukti susulan sebelum tuntutan kamera yang bercanggah diterima
export class Penyelaras extends EventTarget {
  constructor({ jenis, mod = 'dua' }) { // mod: 'kamera' | 'suara' | 'dua'
    super(); this.solat = solat(jenis); this.jumlah = this.solat.rakaat; this.mod = mod; this.hidup = { kamera: mod !== 'suara', suara: mod !== 'kamera' };
    this.gerak = new TertibGerak(); this.suara = new TertibSuara(); this.selesai = 0; this.mula = false; this.tahan = null; this.tungguBerdiri = false; this.salam = false; this.nota = ''; this.posisi = ''; this.sebelum = ''; this.sejak = this.kini = 0; this.bacaan = ''; this.log = []; this.semulaBukti();
  }
  semulaBukti() { this.dengar = 0; this.lihat = 0; } // berapa bukti yang diterima daripada setiap pengesan dalam rakaat ini
  siar(n, d) { this.dispatchEvent(new CustomEvent(n, { detail: d })); }

  // rakaat yang sedang ditunaikan. Selepas rakaat kedua solat 3 atau 4 rakaat, nombor kekal 2 semasa tahiyat awal dan bertukar apabila berdiri
  get rakaat() { return Math.max(1, this.selesai >= this.jumlah ? this.jumlah : this.tungguBerdiri ? this.selesai : this.selesai + 1); }
  get tamat() { return this.selesai >= this.jumlah; }
  get tahiyat() { return this.tamat ? 'akhir' : this.tungguBerdiri ? 'awal' : ''; }
  // posisi badan penuh, daripada KAMERA sahaja: qiam | rukuk | iktidal | sujud1 | duduk | sujud2 | awal | akhir | salam | '' (tiada kamera atau belum dilihat)
  get posisiPenuh() {
    if (!this.hidup.kamera || !this.posisi) return ''; const k = this.posisi, f = this.gerak.fasa;
    if (k === 'berdiri') return f === F.iktidal || f === F.qiam && this.hidup.suara && this.suara.takbir === 0 ? 'iktidal' : 'qiam'; // rukuk terlepas pandang, tetapi Sami'Allah baru didengar
    if (k === 'sujud') return f === F.sujud1 ? 'sujud1' : f === F.sujud2 ? 'sujud2' : 'sujud';
    if (k === 'duduk') { if (this.salam) return 'salam'; if (this.tahiyat || f === F.duduk) return this.tahiyat || 'duduk'; return this.kini - this.sejak < (f === F.selesai ? 2.4 : 1) * LALU ? this.sebelum : 'lain'; } // berlutut sekejap semasa turun atau bangun: kekalkan posisi terakhir yang pasti
    return k;
  }
  // teks untuk paparan. Tanpa kamera, hanya bacaan yang didengar dipaparkan: suara tidak boleh mengetahui posisi badan
  get label() { return this.hidup.kamera ? NAMA[this.posisiPenuh] || 'Qiam' : BACAAN[this.bacaan] || (this.hidup.suara ? 'Mendengar bacaan' : ''); }

  status(x) { Object.assign(this.hidup, x); if (this.tahan && !(this.hidup.kamera && this.hidup.suara)) this.sahkan(this.tahan); } // satu pengesan gagal: yang tinggal diterima
  mulakan(sebab, t) { if (this.mula) return; this.mula = true; this.masaMula = t; this.siar('mula', sebab); }

  // ---------- masukan kamera ----------
  gerakan({ p, t, yakin = 1 }) {
    this.kini = t; if (p === 'takbir') { this.posisi ||= 'berdiri'; this.mulakan('takbir', t); return; }
    if (p === 'salam') { if (this.mula && this.tahiyat === 'akhir' && this.posisi === 'duduk' && !this.salam) { this.salam = true; this.log.push([t, 'k', p, null]); this.siar('ubah'); } return; } // menoleh di tempat lain bukan salam
    if (p === 'sujud' || p === 'rukuk') this.salam = false; if (p === 'duduk') this.sebelum = this.posisiPenuh; this.sejak = t; this.posisi = p; if (!this.mula) { if (p !== 'rukuk' && p !== 'sujud') return; this.mulakan('gerakan', t); }
    this.lihat++; if ((p === 'berdiri' || p === 'rukuk') && this.tungguBerdiri && this.gerak.fasa !== F.sujud2) { this.tungguBerdiri = false; this.siar('ubah'); }
    const h = this.gerak.terima(p, t, yakin); this.log.push([t, 'k', p, h]);
    if (h === 'selesai') { this.tuntut('kamera', this.gerak.yakinAkhir, t); if (p === 'berdiri' && this.tungguBerdiri) this.tungguBerdiri = false; }
    if (h === 'batal') { if (this.tahan?.dari === 'suara') this.sahkan(this.tahan); else this.nota = this.gerak.adaRukuk ? 'semak' : 'tunggal'; } else if (p === 'rukuk' || p === 'sujud') this.nota = '';
    this.siar('ubah');
  }

  // ---------- masukan suara ----------
  ucapan({ u, t, yakin = 1 }) {
    if (!this.mula) { if (u !== 'takbir') return; this.bacaan = u; this.mulakan('suara', t); this.suara.akhir.takbir = t; this.siar('ubah'); return; }
    if (u !== 'salam' || this.tamat || this.selesai === this.jumlah - 1) this.bacaan = u; const h = this.suara.terima(u, t, yakin); this.dengar++; this.log.push([t, 's', u, h]);
    if (h === 'selesai' || h === 'lewat') this.tuntut('suara', this.suara.yakinAkhir, t, h === 'lewat');
    else if (this.tahan?.dari === 'suara' && (u === 'samia' || u === 'rabbana')) this.sahkan(this.tahan); // iktidal seterusnya: rakaat tadi memang sudah selesai
    if (this.tungguBerdiri && !(this.hidup.kamera && this.lihat) && (this.suara.takbir >= 5 && t - this.masaSah > 6000 || u === 'samia' || u === 'rabbana')) this.tungguBerdiri = false;
    // takbir >= 4: rakaat ini sudah dituntut, jadi salam yang didengar ialah 'Assalamualaika ayyuhan nabi' dalam tahiyat awal
    if (h === 'salam') { const v = this.suara, cukup = v.takbir < 4 && (v.takbir >= 3 || !v.samar && v.takbir >= 1 && v.iktidal >= .88 && t - v.sejak > 25000); if (this.selesai === this.jumlah - 1 && cukup && !this.hidup.kamera) this.sahkan({ dari: 'suara', t }); if (this.tamat && t - this.masaSah > 15000) this.salam = true; } // 15 s: salam kepada Nabi pada awal tahiyat bukan salam penutup
    if (this.suara.ragu) { this.suara.ragu = false; this.nota = 'semak'; }
    this.siar('ubah');
  }

  // ---------- bantuan tertib kepada pengesan suara ----------
  // Ambang setiap ucapan mengikut tempatnya dalam solat: yang dijangka lebih mudah diterima, yang mustahil perlu sangat jelas
  get jangka() {
    const v = this.suara.takbir, akhir = this.tamat || this.selesai === this.jumlah - 1 && v >= 2, bangun = v < 0 || v >= 4, k = this.posisiPenuh, rendah = ['sujud1', 'sujud2', 'sujud', 'duduk'].includes(k), J = { takbir: .7, samia: bangun ? .6 : v === 0 ? .7 : .85, rabbana: bangun || v === 0 ? .6 : .85, salam: akhir ? .6 : .95, lemah: bangun && !this.tamat };
    if (rendah) J.samia = J.rabbana = .9, J.lemah = false; else if (k === 'rukuk' || k === 'iktidal') J.samia = J.rabbana = .5; return J; // kamera melihat badan di lantai: Sami'Allah tidak mungkin dibaca sekarang
  }
  // Bacaan panjang mengesahkan takbir yang terlepas: Fatihah selepas dua sujud bermakna sudah bangun, dan tahiyat bermakna sujud kedua sudah selesai.
  // Ia hanya melengkapkan tertib yang hampir cukup, tidak pernah mengira sendirian
  bacaanJenis(jenis, lama, t) {
    const b = ['qiam', 'zikir', 'tahiyat'].includes(jenis) ? jenis : ''; if (!b) return; if (this.bacaan !== b) { this.bacaan = b; this.siar('ubah'); }
    const v = this.suara, tempat = this.selesai + 1 === this.jumlah || this.selesai + 1 === 2; if (this.tamat || this.tahan || lama < SUSULAN[b] || t - v.sejak < 12000 || v.takbir < (v.samar ? 3 : 2) || v.takbir > 3) return;
    if (b === 'qiam' || b === 'tahiyat' && tempat) { this.log.push([t, 's', b, 'susulan']); v.semula(4); this.tuntut('suara', .6, t); this.siar('ubah'); } // semula(4): bacaan yang masih berterusan tidak menuntut rakaat yang sama lagi
  }

  // ---------- pengesahan ----------
  bercanggah(dari) {
    if (!this.hidup.kamera || !this.hidup.suara) return false;
    if (dari === 'kamera') return this.dengar > 0 && this.suara.takbir >= 0 && this.suara.takbir < 2; // suara mendengar iktidal, tetapi belum mendengar cukup takbir untuk dua sujud
    return this.lihat > 0 && this.gerak.fasa < F.sujud2; // kamera aktif tetapi belum melihat sujud kedua
  }
  tuntut(dari, yakin, t, susulan = false) {
    if (this.tamat || dari === 'suara' && t - (this.masaSah ?? -1e9) < RAPAT) return; if (this.tahan && this.tahan.dari !== dari || susulan) return this.sahkan({ dari, yakin, t });
    if (yakin >= .5 && !this.bercanggah(dari)) return this.sahkan({ dari, yakin, t });
    this.tahan = { dari, yakin, t }; this.siar('tahan', this.tahan);
  }
  // dipanggil beberapa kali sesaat. Tuntutan kamera yang ditahan diterima jika badan kekal dalam keadaan selepas sujud kedua
  detik(t) { this.kini = t; const h = this.tahan; if (h?.dari === 'kamera' && h.yakin >= .5 && t - h.t > TUNGGU && [F.selesai, F.qiam, F.rukuk].includes(this.gerak.fasa)) { this.sahkan(h); this.siar('ubah'); } }
  sahkan({ dari, t }) {
    this.tahan = null; if (this.tamat) return; this.selesai++; this.masaSah = t; this.nota = ''; this.tungguBerdiri = this.selesai === 2 && this.jumlah > 2; this.segerak(dari); this.siar('rakaat', { selesai: this.selesai, dari });
  }
  segerak(dari) { // pengesan yang satu lagi dianggap sudah melepasi rakaat ini juga
    if (dari !== 'suara') this.suara.semula(4); if (dari !== 'kamera' && this.gerak.fasa !== F.qiam) this.gerak.semula(F.selesai); this.semulaBukti();
  }

  // pembetulan pengguna sentiasa menang
  betul(n) {
    const lama = this.rakaat, baru = Math.max(1, Math.min(this.jumlah, lama + n)); if (baru === lama && !(n < 0 && this.tamat)) return false;
    this.tahan = null; this.nota = ''; this.selesai = baru - 1; this.tungguBerdiri = false; this.salam = false; this.suara.semula(-1); this.gerak.semula(this.posisi === 'berdiri' || !this.posisi ? F.qiam : this.posisi === 'rukuk' ? F.rukuk : F.selesai); this.semulaBukti(); this.siar('ubah'); return true;
  }
}
