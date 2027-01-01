// Arah kiblat dan kompas telefon. Enjin sama seperti I Prayer (diuji dengan telefon tiruan: ujian/uji_kompas.mjs).
// Arah dikira dalam telefon daripada zon atau lokasi waktu solat. Kompas menunjuk utara magnet, jadi ia dibetulkan ke utara sebenar dengan World Magnetic Model 2025 (NOAA).
const R = Math.PI / 180, D = 180 / Math.PI, KAABAH = [21.422487, 39.826206];
const W = [[0,-29351.8,-1410.8,-2556.6,2951.1,1649.3,1361,-2404.1,1243.8,453.6,895,799.5,55.7,-281.1,12.1,-233.2,368.9,187.2,-138.7,-142,20.9,64.4,63.8,76.9,-115.7,-40.9,14.9,-60.7,79.5,-77,-8.8,59.3,15.8,2.5,-11.1,14.2,23.2,10.8,-17.5,2,-21.7,16.9,15,-16.8,0.9,4.6,7.8,3,-0.2,-2.5,-13.1,2.4,8.6,-8.7,-12.9,-1.3,-6.4,0.2,2,-1,-0.6,-0.9,1.5,0.9,-2.7,-3.9,2.9,-1.5,-2.5,2.4,-0.6,-0.1,-0.6,-0.1,1.1,-1,-0.2,2.6,-2,-0.2,0.3,1.2,-1.3,0.6,0.6,0.5,-0.1,-0.4,-0.2,-1.3,-0.7],[0,0,4545.4,0,-3133.6,-815.1,0,-56.6,237.5,-549.5,0,278.6,-133.9,212,-375.6,0,45.4,220.2,-122.9,43,106.1,0,-18.4,16.8,48.8,-59.8,10.9,72.7,0,-48.9,-14.4,-1,23.4,-7.4,-25.1,-2.3,0,7.1,-12.6,11.4,-9.7,12.7,0.7,-5.2,3.9,0,-24.8,12.2,8.3,-3.3,-5.2,7.2,-0.6,0.8,10,0,3.3,0,2.4,5.3,-9.1,0.4,-4.2,-3.8,0.9,-9.1,0,0,2.9,-0.6,0.2,0.5,-0.3,-1.2,-1.7,-2.9,-1.8,-2.3,0,-1.3,0.7,1,-1.4,0,0.6,-0.1,0.8,0.1,-1,0.1,0.2],[0,12,9.7,-11.6,-5.2,-8,-1.3,-4.2,0.4,-15.6,-1.6,-2.4,-6,5.6,-7,0.6,1.4,0,0.6,2.2,0.9,-0.2,-0.4,0.9,1.2,-0.9,0.3,0.9,0,-0.1,-0.1,0.5,-0.1,-0.8,-0.8,0.8,-0.1,0.2,0,0.5,-0.1,0.3,0.2,0,0.2,0,-0.1,0.1,0.3,-0.3,0,0.3,-0.1,0.1,-0.1,0.1,0,0.1,0.1,0,-0.3,0,-0.1,-0.1,0,0,0,0,0,0,0,-0.1,0,0,-0.1,-0.1,-0.1,-0.1,0,0,0,0,0,0,0.1,0,0,0,-0.1,0,-0.1],[0,0,-21.5,0,-27.7,-12.1,0,4,-0.3,-4.1,0,-1.1,4.1,1.6,-4.4,0,-0.5,2.2,0.4,1.7,1.9,0,0.3,-1.6,-0.4,0.9,0.7,0.9,0,0.6,0.5,-0.8,0,-1,0.6,-0.2,0,-0.2,0.5,-0.4,0.4,-0.5,-0.6,0.3,0.2,0,-0.3,0.3,-0.3,0.3,0.2,-0.1,-0.2,0.4,0.1,0,0,0,-0.2,0.1,-0.1,0.1,0,-0.1,0.2,0,0,0,0.1,0,0.1,0,0,0.1,0,0,0,0,0,0,0,-0.1,0.1,0,0,0,0,0,0,0,-0.1]];
export const pusing = x => ((x % 360) + 360) % 360, beza = x => pusing(x + 180) - 180;

export const arah = (la, lo) => { const f = la * R, k = KAABAH[0] * R, d = (KAABAH[1] - lo) * R; return pusing(Math.atan2(Math.sin(d), Math.cos(f) * Math.tan(k) - Math.sin(f) * Math.cos(d)) * D); };
export const jarak = (la, lo) => { const a = Math.sin((KAABAH[0] - la) * R / 2) ** 2 + Math.cos(la * R) * Math.cos(KAABAH[0] * R) * Math.sin((KAABAH[1] - lo) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(a)); };
// sudut antara utara magnet dan utara sebenar (timur positif)
export function sudutMagnet(la, lo, tahun) {
  const t = Math.max(0, Math.min(5, tahun - 2025)), f = la * R, l = lo * R, A = 6378.137, B = 6356.7523142, N = A * A / Math.sqrt((A * Math.cos(f)) ** 2 + (B * Math.sin(f)) ** 2), p = N * Math.cos(f), z = N * (B / A) ** 2 * Math.sin(f), r = Math.hypot(p, z), q = Math.atan2(z, p), c = Math.sin(q), s = Math.max(1e-6, Math.cos(q));
  const P = [[1]], Q = [[0]]; let X = 0, Y = 0, Z = 0;
  for (let n = 1; n <= 12; n++) {
    P[n] = []; Q[n] = []; const g = (6371.2 / r) ** (n + 2);
    for (let m = 0; m <= n; m++) {
      if (m === n) { const k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n)); P[n][n] = k * s * P[n - 1][n - 1]; Q[n][n] = k * (s * Q[n - 1][n - 1] + c * P[n - 1][n - 1]); }
      else { const a = Math.sqrt((n - 1) ** 2 - m * m) || 0, b = Math.sqrt(n * n - m * m), p2 = P[n - 2]?.[m] || 0, q2 = Q[n - 2]?.[m] || 0; P[n][m] = ((2 * n - 1) * c * P[n - 1][m] - a * p2) / b; Q[n][m] = ((2 * n - 1) * (c * Q[n - 1][m] - s * P[n - 1][m]) - a * q2) / b; }
      const i = n * (n + 1) / 2 + m, G = W[0][i] + t * W[2][i], H = W[1][i] + t * W[3][i], C = Math.cos(m * l), S = Math.sin(m * l), v = G * C + H * S;
      X += g * v * Q[n][m]; Y += g * m * (G * S - H * C) * P[n][m] / s; Z -= (n + 1) * g * v * P[n][m];
    }
  }
  const e = q - f; return Math.atan2(Y, X * Math.cos(e) - Z * Math.sin(e)) * D;
}

// ---------- sensor ----------
let M = null, lari = null, baru = 0, mutu = null, mutlak = false, izin = '', dengar = false, mula = 0, pertama = 0;
// penapis ikut kelajuan (One Euro): goyangan semasa diam ditapis kuat, tetapi pusingan sebenar diikut terus. Dikira pada setiap bacaan sensor, jadi telefon yang perlahan pun tidak bergoyang
let licin = null, lajuL = 0, licinPada = 0;
function tapis(h, t) { if (licin === null || t - licinPada > 1000) { licin = h; lajuL = 0; licinPada = t; return; } const dt = Math.max(.002, (t - licinPada) / 1e3), a = f => 1 / (1 + 1 / (2 * Math.PI * f * dt)), b = beza(h - licin); licinPada = t; lajuL += (b / dt - lajuL) * a(1); licin += b * a(1 + .022 * Math.abs(lajuL)); }
// gangguan magnet: kompas dibandingkan dengan giroskop, yang tidak terkesan oleh besi dan magnet. Jika kompas lari sedangkan giroskop tidak, bacaan disyaki terganggu
let relatif = null, relatifPada = 0, asas = null, lariSejak = 0, ganggu = 0;
function banding(d, t) { if (asas === null) { asas = d; return; } const b = beza(d - asas); if (Math.abs(b) > 12) { lariSejak ||= t; if (t - lariSejak > 300) { ganggu = t; asas = beza(asas + b * .05); } } else { lariSejak = 0; asas = beza(asas + b * .01); } }
const matriks = (a, b, g) => { const A = a * R, B = b * R, G = g * R, cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B), cG = Math.cos(G), sG = Math.sin(G); return [cA * cG - sA * sB * sG, -cB * sA, cA * sG + cG * sA * sB, cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB, -cB * sG, sB, cB * cG]; };
// window.orientation dahulu: di iPad, screen.orientation.angle dikira dari kedudukan melintang, jadi iPad tegak memberi 90 dan bukan 0
export const skrin = () => (window.orientation ?? screen.orientation?.angle ?? 0) * R;
// arah yang dihadap: atas skrin bila telefon rata, kamera belakang bila tegak. Bertukar beransur antara 35 dan 55 darjah, supaya telefon yang senget tidak melarikan arah
const hala = m => {
  const t = skrin(), x = Math.sin(t), y = Math.cos(t), ae = m[0] * x + m[1] * y, an = m[3] * x + m[4] * y, au = m[6] * x + m[7] * y, p = Math.hypot(ae, an) || 1, q = Math.hypot(m[2], m[5]) || 1;
  let w = m[8] < 0 ? 1 : Math.max(0, Math.min(1, (Math.asin(Math.min(1, Math.abs(au))) * D - 35) / 20)); w = w * w * (3 - 2 * w);
  return Math.atan2(ae / p * (1 - w) - m[2] / q * w, an / p * (1 - w) - m[5] / q * w) * D;
};
// iPhone dan iPad: beza antara kompas dan alpha. Kompas mengikut atas telefon bila rata dan kamera bila tegak; berhampiran 45 darjah kita tunggu, kecuali kedua-dua arah sama
let kira = 0, ganjil = 0, akhirA = null, akhirT = 0;
function sukat(e, m) {
  const naik = Math.asin(Math.min(1, Math.abs(m[7]))) * D, a = Math.atan2(m[1], m[4]) * D, k = Math.atan2(-m[2], -m[5]) * D, rata = naik < 38, tegak = naik > 52 && Math.abs(m[8]) < .8;
  if (!rata && !tegak && Math.abs(beza(a - k)) > 6) return;
  const t = performance.now(), laju = akhirA === null ? 0 : Math.abs(beza(e.alpha - akhirA)) / Math.max(.008, (t - akhirT) / 1e3); akhirA = e.alpha; akhirT = t;
  const d = beza(e.webkitCompassHeading - (rata ? a : k));
  if (lari === null) { lari = d; kira = ganjil = 0; return; }
  /* semasa tegak, bacaan yang tiba-tiba lari jauh tidak dipercayai melainkan ia kekal. Terbalik separuh pusingan ialah telefon yang condong melepasi tegak, jadi ia diabaikan. */
  const b = Math.abs(beza(d - lari)); if (rata || kira < 60 || b < 25) ganjil = 0; else { ganjil = ganjil || t; if (t - ganjil > 300) ganggu = t; if (b > 120 || t - ganjil < 1500) return; }
  kira++; lari = beza(lari + beza(d - lari) * (kira < 60 ? .15 : laju > 25 ? .015 : .06));
}
function terima(e) {
  if (e.alpha == null || e.beta == null || e.gamma == null) return;
  const ios = typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading);
  if (e.type === 'deviceorientationabsolute' || (e.absolute && !ios)) mutlak = true; else if (mutlak || !ios) { relatif = matriks(e.alpha, e.beta, e.gamma); relatifPada = performance.now(); return; }
  const m = matriks(e.alpha, e.beta, e.gamma);
  if (ios) {
    /* iPhone: alpha licin tetapi tiada utara. Utara diambil daripada kompas. */
    mutu = e.webkitCompassAccuracy; if (mutu < 0) { if (lari === null) return; }
    else sukat(e, m);
    if (lari === null) return;
  }
  M = m; baru = performance.now(); pertama ||= baru; if (!ios && relatif && baru - relatifPada < 250) banding(beza(hala(m) - hala(relatif)), baru); tapis(hala(m) + (lari || 0), baru);
}
function sedia() { if (dengar) return; dengar = true; addEventListener('deviceorientationabsolute', terima); addEventListener('deviceorientation', terima); }

export const Kompas = {
  // mesti dipanggil dari satu tekanan butang (iPhone meminta kebenaran)
  async minta() {
    izin = ''; mula = performance.now(); try { const O = window.DeviceOrientationEvent; if (O?.requestPermission && await O.requestPermission() !== 'granted') izin = 'tolak'; } catch { izin = 'tolak'; }
    if (!izin) sedia(); return !izin;
  },
  sedia, terima,
  lepas() { dengar = false; removeEventListener('deviceorientationabsolute', terima); removeEventListener('deviceorientation', terima); M = null; lari = null; akhirA = null; mutlak = false; mutu = null; relatif = asas = licin = null; pertama = lariSejak = ganggu = relatifPada = 0; },
  cubaSemula() { this.lepas(); return this.minta(); },
  // arah dari utara magnet, atau null jika tiada bacaan dalam 4 saat
  baca() { return M && performance.now() - baru < 4000 ? hala(M) + (lari || 0) : null; },
  // bacaan yang sama, selepas goyangan ditapis
  halus() { return this.baca() === null ? null : licin; },
  get matriks() { return M; }, get lari() { return lari || 0; }, get ditolak() { return !!izin; },
  get gangguan() { return ganggu > 0 && performance.now() - ganggu < 5000; },
  // ketepatan dalam darjah, hanya jika telefon sendiri memberitahunya (iPhone dan iPad)
  get ralat() { return mutu !== null && mutu >= 0 ? mutu : null; },
  // mula, kalibrasi, sedia, rendah, ditolak, relatif (tiada utara), tiada
  get status() {
    const t = performance.now(); if (izin) return 'ditolak';
    if (this.baca() === null) return t - mula < 2500 ? 'mula' : t - relatifPada < 4000 && relatifPada ? 'relatif' : 'tiada';
    if (mutu !== null && mutu < 0 || t - pertama < 900) return 'kalibrasi'; return this.gangguan || mutu > 25 ? 'rendah' : 'sedia';
  },
};
