// Kira Rakaat: menyelaraskan gerakan (kamera) dan ucapan (suara) menjadi satu kiraan. Tiada DOM.
// Setiap pengesan membuat tuntutan "rakaat selesai". Satu rakaat disahkan sekali sahaja, kemudian kedua-dua mesin diselaraskan supaya
// tuntutan lewat daripada pengesan yang satu lagi tidak dikira semula. Jika bercanggah, kiraan ditahan sehingga ada bukti tambahan.
import { TertibGerak, TertibSuara, F, solat } from './akal.js';

const TUNGGU = 2600; // ms bukti susulan sebelum tuntutan kamera yang bercanggah diterima
export class Penyelaras extends EventTarget {
  constructor({ jenis, mod = 'dua' }) { // mod: 'kamera' | 'suara' | 'dua'
    super(); this.solat = solat(jenis); this.jumlah = this.solat.rakaat; this.mod = mod; this.hidup = { kamera: mod !== 'suara', suara: mod !== 'kamera' };
    this.gerak = new TertibGerak(); this.suara = new TertibSuara(); this.selesai = 0; this.mula = false; this.tahan = null; this.tungguBerdiri = false; this.salam = false; this.nota = ''; this.posisi = ''; this.log = []; this.semulaBukti();
  }
  semulaBukti() { this.dengar = 0; this.lihat = 0; } // berapa bukti yang diterima daripada setiap pengesan dalam rakaat ini
  siar(n, d) { this.dispatchEvent(new CustomEvent(n, { detail: d })); }

  // rakaat yang sedang ditunaikan. Selepas rakaat kedua solat 3 atau 4 rakaat, nombor kekal 2 semasa tahiyat awal dan bertukar apabila berdiri
  get rakaat() { return Math.max(1, this.selesai >= this.jumlah ? this.jumlah : this.tungguBerdiri ? this.selesai : this.selesai + 1); }
  get tamat() { return this.selesai >= this.jumlah; }
  get tahiyat() { return this.tamat ? 'akhir' : this.tungguBerdiri ? 'awal' : ''; }
  // nama posisi untuk paparan
  get label() {
    const k = this.hidup.kamera ? this.posisi : { [F.qiam]: 'berdiri', [F.rukuk]: 'rukuk', [F.iktidal]: 'berdiri', [F.sujud1]: 'sujud', [F.duduk]: 'duduk', [F.sujud2]: 'sujud', [F.selesai]: this.tahiyat ? 'duduk' : 'berdiri' }[this.suara.fasa];
    if (k === 'sujud') return (this.hidup.kamera ? this.gerak.fasa : this.suara.fasa) === F.sujud2 ? 'Sujud kedua' : (this.hidup.kamera ? this.gerak.fasa : this.suara.fasa) === F.sujud1 ? 'Sujud pertama' : 'Sujud';
    if (k === 'duduk') return this.tahiyat === 'akhir' ? 'Tahiyat akhir' : this.tahiyat === 'awal' ? 'Tahiyat awal' : (this.hidup.kamera ? this.gerak.fasa : this.suara.fasa) === F.duduk ? 'Duduk antara dua sujud' : 'Duduk';
    return k === 'rukuk' ? 'Rukuk' : 'Berdiri';
  }

  status(x) { Object.assign(this.hidup, x); if (this.tahan && !(this.hidup.kamera && this.hidup.suara)) this.sahkan(this.tahan); } // satu pengesan gagal: yang tinggal diterima
  mulakan(sebab, t) { if (this.mula) return; this.mula = true; this.masaMula = t; this.siar('mula', sebab); }

  // ---------- masukan kamera ----------
  gerakan({ p, t, yakin = 1 }) {
    if (p === 'takbir') { this.mulakan('takbir', t); return; }
    this.posisi = p; if (!this.mula) { if (p !== 'rukuk' && p !== 'sujud') return; this.mulakan('gerakan', t); }
    this.lihat++; if ((p === 'berdiri' || p === 'rukuk') && this.tungguBerdiri && this.gerak.fasa !== F.sujud2) { this.tungguBerdiri = false; this.siar('ubah'); }
    const h = this.gerak.terima(p, t, yakin); this.log.push([t, 'k', p, h]);
    if (h === 'selesai') { this.tuntut('kamera', this.gerak.yakinAkhir, t); if (p === 'berdiri' && this.tungguBerdiri) this.tungguBerdiri = false; }
    if (h === 'batal') { if (this.tahan?.dari === 'suara') this.sahkan(this.tahan); else this.nota = this.gerak.adaRukuk ? 'semak' : 'tunggal'; } else if (p === 'rukuk' || p === 'sujud') this.nota = '';
    this.siar('ubah');
  }

  // ---------- masukan suara ----------
  ucapan({ u, t, yakin = 1 }) {
    if (!this.mula) { if (u !== 'takbir') return; this.mulakan('suara', t); this.suara.akhir.takbir = t; this.siar('ubah'); return; }
    const h = this.suara.terima(u, t, yakin); this.dengar++; this.log.push([t, 's', u, h]);
    if (h === 'selesai' || h === 'lewat') this.tuntut('suara', this.suara.yakinAkhir, t, h === 'lewat');
    else if (this.tahan?.dari === 'suara' && (u === 'samia' || u === 'rabbana')) this.sahkan(this.tahan); // iktidal seterusnya: rakaat tadi memang sudah selesai
    if (this.tungguBerdiri && !(this.hidup.kamera && this.lihat) && (this.suara.takbir >= 5 && t - this.masaSah > 6000 || u === 'samia' || u === 'rabbana')) this.tungguBerdiri = false;
    if (h === 'salam') { const v = this.suara, cukup = v.takbir >= 3 || v.takbir >= 1 && v.iktidal >= .88 && t - v.sejak > 25000; if (this.selesai === this.jumlah - 1 && cukup && !this.hidup.kamera) this.sahkan({ dari: 'suara', t }); if (this.tamat) this.salam = true; }
    if (this.suara.ragu) { this.suara.ragu = false; this.nota = 'semak'; }
    this.siar('ubah');
  }

  // ---------- pengesahan ----------
  bercanggah(dari) {
    if (!this.hidup.kamera || !this.hidup.suara) return false;
    if (dari === 'kamera') return this.dengar > 0 && this.suara.takbir >= 0 && this.suara.takbir < 2; // suara mendengar iktidal, tetapi belum mendengar cukup takbir untuk dua sujud
    return this.lihat > 0 && this.gerak.fasa < F.sujud2; // kamera aktif tetapi belum melihat sujud kedua
  }
  tuntut(dari, yakin, t, susulan = false) {
    if (this.tamat) return; if (this.tahan && this.tahan.dari !== dari || susulan) return this.sahkan({ dari, yakin, t });
    if (yakin >= .5 && !this.bercanggah(dari)) return this.sahkan({ dari, yakin, t });
    this.tahan = { dari, yakin, t }; this.siar('tahan', this.tahan);
  }
  // dipanggil beberapa kali sesaat. Tuntutan kamera yang ditahan diterima jika badan kekal dalam keadaan selepas sujud kedua
  detik(t) { const h = this.tahan; if (h?.dari === 'kamera' && h.yakin >= .5 && t - h.t > TUNGGU && [F.selesai, F.qiam, F.rukuk].includes(this.gerak.fasa)) { this.sahkan(h); this.siar('ubah'); } }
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
