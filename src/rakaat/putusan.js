// Kira Rakaat: daripada skor pekerja suara (setiap 160 ms) kepada ucapan, jenis bacaan dan status pengesanan. Tiada mikrofon atau DOM, jadi boleh diuji dengan Node.
// Status ditentukan oleh apa yang DIKENALI, bukan oleh kelantangan: kipas yang kuat tidak pernah menjadi "dikesan".
// Keadaan: 'mendengar' | 'dikesan' | 'kurang' (bacaan kurang jelas) | 'bising' | 'tiada' (mikrofon tidak memberi bunyi)

const LAMA = { dikesan: 1600, kurang: 1600 }, HAMPIR = .38, KOSONG = 20000, KOSONG_AWAL = 4000;
export const BISING = { aras: -42, bahagian: .8, tetingkap: 6000 }; // dB; bahagian masa yang diisi hingar sahaja
const LEMAH = { had: .35, takbir: .8, dari: 2000, hingga: 12000 }; // iktidal yang samar hanya diterima jika takbir yang jelas menyusul: turun ke sujud
const JELAS = { qiam: .6, zikir: .6, tahiyat: .6 }, BACA = 3200; // ms bacaan jenis yang sama sebelum ia dinamakan

export class PutusanSuara {
  constructor({ kelas = ['lain', 'takbir', 'samia', 'rabbana', 'salam'], ambang = {}, rehat = 7, jenis = null } = {}) { Object.assign(this, { kelas, ambang, rehat, namaJenis: jenis }); this.semula(); this.jangka = {}; }
  semula() { this.cuti = {}; this.baki = []; this.puncak = null; this.hampir = null; this.lemah = null; this.samar = 0; this.keadaan = 'mendengar'; this.yakin = 0; this.ucap = ''; this.tUcap = -1e9; this.tKurang = -1e9; this.J = []; this.jenis = ''; this.adaBunyi = false; this.sejakBunyi = null; this.D = []; this.tuturan = 0; }

  // ambang satu ucapan sekarang. jangka = { ucapan: ambang } daripada tertib solat (Penyelaras.jangka)
  had(u) { return this.jangka[u] ?? this.ambang[u] ?? .7; }

  // x = { skor: [5], jenis: [n] | null, db: aras RMS, kosong: tiada sebarang isyarat }. Pulangkan ucapan { u, yakin, t, sebelum? } atau null.
  // sebelum = iktidal samar yang kini disahkan oleh takbir ini; ia perlu diproses dahulu
  terima(x, t) {
    for (const k in this.cuti) if (this.cuti[k] > 0) this.cuti[k]--;
    this.baki.push(x.skor); if (this.baki.length > 2) this.baki.shift(); const m = x.skor.map((_, i) => this.baki.reduce((a, b) => a + b[i], 0) / this.baki.length); let b = 1; for (let i = 2; i < m.length; i++) if (m[i] > m[b]) b = i; const u = this.kelas[b]; let hasil = null;
    // tunggu puncak supaya satu ucapan hanya menghasilkan satu peristiwa
    if (m[b] >= this.had(u) && !this.cuti[u]) { const p = this.puncak; if (!p || m[b] > p.y) this.puncak = { u, y: m[b], n: p?.u === u ? p.n + 1 : 1 }; else p.n++; if (this.puncak.n >= 2) { hasil = { u: this.puncak.u, yakin: this.puncak.y, t }; this.cuti[hasil.u] = this.rehat; this.puncak = null; this.hampir = null; this.ucap = hasil.u; this.tUcap = t; } } else this.puncak = null;
    if (this.jangka.lemah && !hasil && (u === 'samia' || u === 'rabbana') && m[b] >= LEMAH.had) { if (++this.samar >= 2 && m[b] >= (t - (this.lemah?.t ?? -1e9) < LEMAH.hingga ? this.lemah.yakin : 0)) this.lemah = { u, yakin: m[b], t }; } else this.samar = 0;
    if (hasil) { const l = this.lemah, d = l && t - l.t; if (l && hasil.u === 'takbir' && this.jangka.lemah && hasil.yakin >= LEMAH.takbir && d >= LEMAH.dari && d <= LEMAH.hingga) hasil.sebelum = l; this.lemah = null; }
    this.jenisBacaan(x.jenis, t); this.isyarat(x, t);
    // hampir dikenali tetapi tidak cukup yakin, dan ia memang suara orang: bacaan kurang jelas
    if (!hasil && t - this.tUcap > 1200) { if (m[b] >= HAMPIR && (!x.jenis || this.tuturan > .5)) this.hampir = { t, n: (this.hampir?.n || 0) + 1 }; else if (this.hampir && t - this.hampir.t > 480) { if (this.hampir.n >= 2) this.tKurang = t; this.hampir = null; } }
    this.yakin = hasil ? hasil.yakin : t - this.tUcap < LAMA.dikesan ? this.yakin : this.jenis ? this.J.at(-1).p : m[b] >= HAMPIR ? m[b] : 0;
    this.keadaan = this.mati(t) ? 'tiada' : t - this.tUcap < LAMA.dikesan ? 'dikesan' : t - this.tKurang < LAMA.kurang ? 'kurang' : this.bising(t) ? 'bising' : this.jenis ? 'dikesan' : 'mendengar'; return hasil;
  }

  // qiam, zikir atau tahiyat: purata kira-kira 3 saat, supaya satu perkataan tidak menukarnya
  jenisBacaan(j, t) {
    if (!j) return; const N = this.namaJenis, A = this.J; this.tuturan = 1 - j[0]; A.push({ t, j, p: 0 }); while (t - A[0].t > BACA) A.shift(); const r = j.map((_, i) => A.reduce((a, b) => a + b.j[i], 0) / A.length); let b = 0; for (let i = 1; i < r.length; i++) if (r[i] > r[b]) b = i;
    A.at(-1).p = r[b]; const n = N[b], lama = t - A[0].t > BACA * .8; if (lama && r[b] >= (JELAS[n] ?? 9)) { if (this.jenis !== n) { this.jenis = n; this.tJenis = A[0].t; } } else if (!lama || !this.jenis || r[N.indexOf(this.jenis)] < .5) this.jenis = '';
  }
  get lamaJenis() { return this.jenis ? this.J.at(-1).t - this.tJenis : 0; }

  isyarat(x, t) { this.mula ??= t; if (!x.kosong) { this.adaBunyi = true; this.sejakBunyi = t; } this.D.push({ t, db: x.db, h: x.jenis ? x.jenis[0] > .6 : false }); while (t - this.D[0].t > BISING.tetingkap) this.D.shift(); }
  mati(t) { return t - (this.sejakBunyi ?? this.mula) > (this.adaBunyi ? KOSONG : KOSONG_AWAL); } // penapis hingar telefon boleh memberi senyap penuh, jadi tunggu lama jika mikrofon pernah berbunyi
  bising(t) { const A = this.D; return t - A[0].t > BISING.tetingkap * .8 && A.filter(d => d.h && d.db > BISING.aras).length / A.length >= BISING.bahagian; }
}
