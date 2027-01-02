// Kira Rakaat: titik badan (MoveNet, 17 titik) → posisi solat. Tiada kamera, tiada DOM, jadi boleh diuji dengan Node.
// Semua aras diukur dari lantai dan dibahagi tinggi badan semasa kalibrasi: 0 = tapak kaki, 1 = kepala semasa berdiri.
// Rukuk dan sujud TIDAK dibezakan dengan "kepala lebih rendah daripada pinggang" (punca pepijat beta pada 2.6 m),
// tetapi dengan aras bahu, kepala dan pinggang serentak. Ambang dan ukurannya: docs/rakaat.md.

export const AMBANG = {
  skor: .18, // titik di bawah skor ini dianggap tiada
  sujud: { kepala: [.27, .38], bahu: [.37, .47], bahuSahaja: [.24, .34] },
  berdiri: { kepala: [.78, .87], bahu: [.68, .77] },
  rukuk: { bahu: [.38, .46, .78, .86], pinggang: [.31, .39], kepalaMin: [.16, .30] },
  duduk: { bahu: [.24, .34, .66, .74], pinggang: [.33, .41], kepala: [.36, .44] },
  lutut: [148, 168], // darjah. Diukur: berdiri dan rukuk 172 ke atas, duduk 147 ke bawah
  toleh: { mula: .15, tamat: .07, lama: 550 }, // pusingan kepala semasa salam, dibahagi lebar bahu. Diukur: memandang depan 0 ± .04, salam .2 hingga .4
  yakin: .5, // di bawah ini posisi dianggap tidak pasti
};
const naik = (x, [a, b]) => Math.min(1, Math.max(0, (x - a) / (b - a))), turun = (x, j) => 1 - naik(x, j), antara = (x, [a, b, c, d]) => Math.min(naik(x, [a, b]), turun(x, [c, d]));
const tengah = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

// purata berpemberat beberapa titik; null jika semuanya kurang jelas
export function purata(k, titik, had = AMBANG.skor) { let y = 0, x = 0, s = 0, n = 0; for (const i of titik) { const w = k[i * 3 + 2]; if (w > had) { y += k[i * 3] * w; x += k[i * 3 + 1] * w; s += w; n++; } } return n ? { y: y / s, x: x / s, s: s / n } : null; }
export const bahagian = k => ({ kepala: purata(k, [0, 1, 2, 3, 4]), bahu: purata(k, [5, 6]), pinggang: purata(k, [11, 12]), lutut: purata(k, [13, 14]), kaki: purata(k, [15, 16]), tangan: purata(k, [9, 10], .22) });

// sudut lutut purata (darjah) jika pinggang, lutut dan kaki cukup jelas; null jika terlindung, contohnya oleh kain atau telekung
export function sudutLutut(k) {
  const L = []; for (const [a, b, c] of [[11, 13, 15], [12, 14, 16]]) {
    if (Math.min(k[a * 3 + 2], k[b * 3 + 2], k[c * 3 + 2]) < .3) continue; const uy = k[a * 3] - k[b * 3], ux = k[a * 3 + 1] - k[b * 3 + 1], vy = k[c * 3] - k[b * 3], vx = k[c * 3 + 1] - k[b * 3 + 1], n = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (n > 1e-7) L.push(Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / n))) * 180 / Math.PI);
  } return L.length ? L.reduce((a, b) => a + b) / L.length : null;
}
// pusingan kepala: hidung berbanding telinga dan bahu. Negatif = kanan pengguna (kamera hadapan tanpa cermin), 0 = depan, null = tidak jelas
export function toleh(k) {
  const s = i => k[i * 3 + 2], x = i => k[i * 3 + 1]; if (s(0) < .25 || Math.min(s(5), s(6)) < .22) return null; const w = Math.abs(x(5) - x(6)); if (w < .02) return null;
  const z = (x(0) - (x(5) + x(6)) / 2) / w; return Math.min(s(3), s(4)) > .15 ? (z + (x(0) - (x(3) + x(4)) / 2) / w) / 2 : z * .8;
}

// Kawasan gambar yang dibaca AI selepas kalibrasi: petak di sekeliling sejadah, bukan seluruh bingkai. Pada 3 m badan hanya satu pertiga gambar,
// dan tanpa pemotongan ini AI kerap tersilap. Ruang lebih di bawah kerana kepala menghampiri telefon semasa sujud. Unit: pecahan petak gambar penuh
export function kotak(ref) { const H = ref.kaki - ref.atas, sisi = Math.min(1, H * 1.5); return { x: ref.x - sisi / 2, y: ref.atas - .1 * H, sisi }; }
export function keBingkai(k, q) { for (let i = 0; i < 17; i++) { k[i * 3] = q.y + k[i * 3] * q.sisi; k[i * 3 + 1] = q.x + k[i * 3 + 1] * q.sisi; } return k; }

// satu bingkai → { p, yakin, skor, aras }. p = '' apabila tidak pasti
export function kelas(k, ref) {
  const B = bahagian(k), H = ref.kaki - ref.atas, aras = b => (b ? (ref.kaki - b.y) / H : null), a = { kepala: aras(B.kepala), bahu: aras(B.bahu), pinggang: aras(B.pinggang), lutut: aras(B.lutut) }, M = AMBANG, n = v => v !== null;
  const s = { berdiri: 0, rukuk: 0, duduk: 0, sujud: 0 };
  if (!n(a.bahu) && !n(a.kepala)) return { p: 'hilang', yakin: 0, skor: s, aras: a, B };
  // AI kadangkala membaca badan yang membongkok secara terbalik (kaki di atas, kepala di bawah). Bacaan begitu dibuang
  const kakiA = aras(B.kaki), atas = Math.max(a.kepala ?? -9, a.bahu ?? -9); if (atas < .5 && (kakiA !== null && kakiA > atas + .12 || n(a.lutut) && a.lutut > atas + .1 && a.lutut > .36)) return { p: '', yakin: 0, skor: s, aras: a, B, terbalik: true };
  if (n(a.kepala) && n(a.bahu)) {
    s.sujud = Math.min(turun(a.kepala, M.sujud.kepala), turun(a.bahu, M.sujud.bahu)); // kedua-duanya mesti rendah: rukuk yang dalam masih mengekalkan bahu tinggi
    s.berdiri = Math.min(naik(a.kepala, M.berdiri.kepala), naik(a.bahu, M.berdiri.bahu));
  } else if (n(a.bahu)) { s.sujud = turun(a.bahu, M.sujud.bahuSahaja) * .8; s.berdiri = naik(a.bahu, M.berdiri.bahu) * .7; } else s.sujud = turun(a.kepala, [.12, .24]) * .7; // kepala sahaja: hanya jika benar-benar di lantai
  if (n(a.bahu) && n(a.pinggang)) {
    s.rukuk = Math.min(antara(a.bahu, M.rukuk.bahu), naik(a.pinggang, M.rukuk.pinggang), n(a.kepala) ? Math.min(naik(a.kepala, M.rukuk.kepalaMin), turun(a.kepala, [.84, .92])) : .75);
    s.duduk = Math.min(antara(a.bahu, M.duduk.bahu), turun(a.pinggang, M.duduk.pinggang), n(a.kepala) ? naik(a.kepala, M.duduk.kepala) : .75);
  }
  const lutut = sudutLutut(k); if (lutut !== null) { const lurus = naik(lutut, M.lutut); s.rukuk *= lurus; s.duduk *= 1 - lurus * .6; } // kaki lurus: bukan duduk. Lutut terlipat: bukan rukuk
  const [[p, t], [, kedua]] = Object.entries(s).sort((x, y) => y[1] - x[1]), jelas = Math.min(1, ((B.kepala?.s ?? .2) + (B.bahu?.s ?? .2)) / .5), yakin = Math.max(0, t - kedua * .5) * jelas;
  return { p: yakin >= M.yakin ? p : '', yakin, skor: s, aras: a, B, lutut };
}

// Kalibrasi: seluruh badan kelihatan dan pegun dalam posisi berdiri, kemudian ambil ukuran badan pengguna
export class Kalibrasi {
  constructor({ masa = 1500, bingkai = 6 } = {}) { this.masa = masa; this.minBingkai = bingkai; this.L = []; this.ref = null; this.nampak = 'tiada'; this.maju = 0; }
  proses(k, t) {
    const B = bahagian(k), { kepala, bahu, pinggang, lutut, kaki } = B, batal = n => { this.nampak = n; this.L = []; this.maju = 0; return null; };
    if (!bahu || !(kepala || pinggang)) return batal('tiada');
    if (!kepala || !pinggang || !kaki) return batal('separuh');
    const badan = pinggang.y - bahu.y, tinggi = kaki.y - kepala.y; // berdiri: kaki lurus di bawah pinggang, kepala di atas bahu
    if (kaki.y > .985 || kepala.y < .01) return batal('separuh');
    if (badan <= 0 || kaki.y - pinggang.y < .8 * badan || kepala.y > bahu.y || lutut && !(lutut.y > pinggang.y && lutut.y < kaki.y)) return batal('belum');
    if (tinggi < .2) return batal('jauh');
    this.L.push({ t, atas: kepala.y, kaki: kaki.y, x: bahu.x, bahu: Math.abs(k[16] - k[19]), pinggang: pinggang.y }); while (this.L.length > 60 || this.L.length > this.minBingkai && t - this.L[1].t > this.masa) this.L.shift();
    const julat = s => Math.max(...this.L.map(x => x[s])) - Math.min(...this.L.map(x => x[s])), pegun = julat('atas') < .07 * tinggi && julat('kaki') < .1 * tinggi && julat('x') < .1 * tinggi;
    this.nampak = pegun ? 'penuh' : 'gerak'; if (!pegun) { this.L.splice(0, this.L.length >> 1); this.maju = 0; return null; }
    this.maju = Math.min(1, (t - this.L[0].t) / this.masa); if (this.maju < .98 || this.L.length < this.minBingkai) return null;
    const m = s => tengah(this.L.map(x => x[s])); return this.ref = { atas: m('atas'), kaki: m('kaki'), bahu: m('bahu'), x: m('x'), pinggang: (m('kaki') - m('pinggang')) / (m('kaki') - m('atas')) };
  }
}

// Kestabilan masa: posisi hanya berubah selepas beberapa bacaan yang sepakat dan yakin
const LAMA = { berdiri: 350, rukuk: 350, duduk: 220, sujud: 380 }; // duduk antara dua sujud boleh sangat singkat
const JARANG = { berdiri: 'duduk', rukuk: 'duduk', duduk: 'rukuk', sujud: 'rukuk' }; // peralihan yang tidak berlaku dalam tertib solat, atau hanya sekelip mata semasa bangun: perlu bukti lebih lama
export class PengesanPosisi {
  constructor(ref) { this.ref = { ...ref }; this.kini = 'berdiri'; this.calon = null; this.akhir = null; this.jejak = []; this.hilangSejak = 0; this.raguSejak = 0; this.duga = null; this.status = 'jelas'; this.tangan = 0; this.takbir = false; this.muka = []; this.pusing = null; }

  // pulangkan senarai peristiwa { p, t, yakin } untuk bingkai ini (biasanya kosong)
  proses(k, t) {
    const r = this.akhir = kelas(k, this.ref), E = []; this.jejak.push({ t, p: r.p, kepala: r.aras.kepala, bahu: r.aras.bahu }); while (this.jejak.length > 40 || t - this.jejak[0].t > 4000) this.jejak.shift();
    if (r.p === 'hilang') { this.hilang(t, E); this.calon = null; return E; } // badan langsung tidak kelihatan
    this.hilangSejak = 0;
    if (this.duga) { // badan muncul semula selepas sujud yang diagak: sah hanya jika ia muncul dari bawah
      const ar = r.aras.bahu ?? r.aras.kepala; if (ar < .66) { if (this.kini !== 'sujud') this.tukar('sujud', this.duga.t, .6, E); this.duga = null; } else if (ar > .72) { this.duga = null; this.status = 'ragu'; }
    }
    if (!r.p) { this.raguSejak ||= t; if (t - this.raguSejak > 2200) this.status = 'ragu'; if (this.calon && t - this.calon.akhir > 260) this.calon = null; } else {
      this.raguSejak = 0; if (this.kini === r.p) { this.status = 'jelas'; this.calon = null; this.yakin = r.yakin; } else {
        const c = this.calon; if (!c || c.p !== r.p) this.calon = { p: r.p, t, akhir: t, n: 1, y: r.yakin }; else { c.n++; c.y += r.yakin; c.akhir = t; if (c.n >= 2 && t - c.t >= LAMA[c.p] * (JARANG[this.kini] === c.p ? 1.6 : 1)) { this.status = 'jelas'; this.tukar(c.p, c.t, c.y / c.n, E); this.calon = null; } }
      }
    }
    if (this.kini === 'berdiri') this.berdiri(k, r, t, E); else this.tangan = 0;
    if (this.kini === 'duduk' && r.p === 'duduk') this.salam(k, t, E); else if (this.kini !== 'duduk') { this.pusing = null; this.muka = []; }
    return E;
  }
  tukar(p, t, yakin, E) { this.kini = p; this.yakin = yakin; E.push({ p, t, yakin }); }

  // badan hilang semasa sedang turun: biasanya kepala terlalu dekat atau di luar bingkai semasa sujud. Ini hanya agakan sehingga badan muncul semula dari bawah.
  // Hilang terus dari duduk juga diterima: sujud kedua bermula dari duduk. Dalam tahiyat ia tidak memberi kesan (lihat TertibGerak)
  hilang(t, E) {
    this.hilangSejak ||= t; const lama = t - this.hilangSejak; if (this.kini === 'sujud' || this.duga) return; if (lama > 1500) this.status = 'hilang';
    const a = this.jejak.filter(x => x.p !== 'hilang' && x.t > this.hilangSejak - 1600 && x.bahu !== null); if (a.length < 2) return;
    const akhir = a.at(-1).bahu, puncak = Math.max(...a.map(x => x.bahu)); if (lama > 450 && akhir < .52 && puncak - akhir > .08 || lama > 900 && akhir < .58 && this.kini === 'duduk') this.duga = { t: this.hilangSejak };
  }

  // kepala menoleh semasa duduk. Peristiwa { p: 'salam', sisi } sekali bagi setiap pusingan; Penyelaras yang menentukan sama ada ia memang salam
  salam(k, t, E) {
    const v = toleh(k), M = AMBANG.toleh; if (v === null) return; const A = this.muka; A.push({ t, v }); while (t - A[0].t > 12000) A.shift(); if (t - A[0].t < 1500) return;
    const d = v - tengah(A.map(x => x.v)), sisi = d < 0 ? 'kanan' : 'kiri'; if (Math.abs(d) < M.tamat) { this.pusing = null; return; } // arah "depan" ialah tengah bacaan sejak duduk, jadi telefon boleh senget sedikit
    const q = this.pusing; if (q && q.sisi !== sisi) this.pusing = null; if (Math.abs(d) < M.mula) return; const c = this.pusing ||= { sisi, t, n: 0 }; c.n++; if (!c.siap && c.n >= 2 && t - c.t >= M.lama) { c.siap = true; E.push({ p: 'salam', sisi, t: c.t, yakin: Math.min(1, Math.abs(d) / .3) }); }
  }

  berdiri(k, r, t, E) { // kemas kini ukuran perlahan-lahan, dan kesan tangan diangkat untuk takbiratul ihram
    const { kepala, kaki, tangan, bahu } = r.B; if (r.p !== 'berdiri') { this.tangan = 0; return; }
    if (kepala && kaki && r.yakin > .8) { this.ref.atas += (kepala.y - this.ref.atas) * .02; this.ref.kaki += (kaki.y - this.ref.kaki) * .02; }
    const H = this.ref.kaki - this.ref.atas, dua = k[29] > .2 && k[32] > .2, tinggi = dua && bahu && Math.max(k[27], k[30]) < bahu.y + .07 * H; // kedua-dua pergelangan di aras bahu atau lebih tinggi
    if (!tinggi) this.tangan = 0; else { this.tangan ||= t; if (t - this.tangan >= 260 && !this.takbir) { this.takbir = true; E.push({ p: 'takbir', t, yakin: Math.min(k[29], k[32]) * 2 }); } }
  }
}
