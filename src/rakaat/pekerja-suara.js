// Kira Rakaat: pekerja pengesan ucapan. Berjalan dalam benang sendiri supaya paparan tidak tersangkut.
// Bunyi 16 kHz → spektrum mel (32 jalur, setiap 10 ms) → benam pertuturan (Google speech_embedding, Apache 2.0) setiap 80 ms → pengelas kecil projek ini.
// Kelas: lain, takbir, samia, rabbana, salam. Tiada teks bacaan dihasilkan dan tiada bunyi disimpan.
'use strict';
let I, W, B, mula = false, siap = false;
const TINGKAP = 512, LANGKAH = 160, MEL = 32, RANGKA = 76, LONCAT = 8;
let bunyi = new Float32Array(0), mel = [], benam = [], baki = [], kadar = 16000, fasa = 0, sebelum = 0;

// ---------- spektrum ----------
const kos = new Float32Array(256), sin = new Float32Array(256), balik = new Uint16Array(512); for (let i = 0; i < 256; i++) { kos[i] = Math.cos(2 * Math.PI * i / 512); sin[i] = Math.sin(2 * Math.PI * i / 512); } for (let i = 0; i < 512; i++) { let r = 0; for (let b = 0; b < 9; b++) r |= (i >> b & 1) << 8 - b; balik[i] = r; }
const re = new Float32Array(512), im = new Float32Array(512);
function spektrum(x, mulaDi) { // satu bingkai mel. Skala sama seperti semasa latihan (ujian: beza < 1e-3)
  for (let i = 0; i < 512; i++) { re[balik[i]] = x[mulaDi + i] * 32767 * B.tingkap[i]; im[i] = 0; }
  for (let n = 2; n <= 512; n <<= 1) { const h = n >> 1, s = 512 / n; for (let i = 0; i < 512; i += n) for (let j = 0; j < h; j++) { const a = i + j, b = a + h, c = kos[j * s], d = sin[j * s], r = re[b] * c + im[b] * d, m = im[b] * c - re[b] * d; re[b] = re[a] - r; im[b] = im[a] - m; re[a] += r; im[a] += m; } }
  const o = new Float32Array(MEL); for (let k = 0; k < 257; k++) { const p = re[k] * re[k] + im[k] * im[k]; for (let m = 0; m < MEL; m++) { const w = B.mel[k * MEL + m]; if (w) o[m] += p * w; } } for (let m = 0; m < MEL; m++) o[m] = Math.log10(Math.max(1, o[m])) + 2; return o;
}

// ---------- rangkaian ----------
const berat = n => { const [mulaDi, bentuk] = I.berat[n], p = bentuk.reduce((a, b) => a * b, 1); return new Float32Array(W, mulaDi, p); };
function bina() { const T = {}; for (const n in I.berat) { const v = berat(n); if (n === 'tingkap' || n === 'mel') T[n] = v; else T[n] = tf.tensor(v, I.berat[n][1]); } return T; }
function kiraBenam(m) { // [1,76,32,1] → [96]
  let x = m; for (const o of I.lapis) { if (o.kolam) { x = tf.maxPool(x, o.kolam, o.langkah, 'valid'); continue; } x = tf.conv2d(x, B[o.w], 1, o.pad ? [[0, 0], [0, 0], [1, 1], [0, 0]] : 'valid'); x = tf.add(x, B[o.b]); if (o.aktif) x = tf.maximum(tf.leakyRelu(x, .2), I.had); } return x;
}
function kiraKelas(e) { // [1,32,96] → 5
  let x = tf.div(tf.sub(e, B.purata), B.sisih); x = tf.reshape(x, [1, 1, I.T, 96]);
  x = tf.relu(tf.add(tf.conv2d(x, B.c1, [1, 2], 'valid'), B.c1b)); x = tf.relu(tf.add(tf.conv2d(x, B.c2, [1, 2], 'valid'), B.c2b)); x = tf.reshape(x, [1, -1]); x = tf.relu(tf.add(tf.matMul(x, B.d1), B.d1b)); return tf.softmax(tf.add(tf.matMul(x, B.d2), B.d2b));
}

// ---------- aliran ----------
let kira = 0, rehat = {}, puncak = null, aras = 0;
function terima(x) {
  if (kadar !== 16000) { const r = kadar / 16000, o = []; for (; fasa < x.length; fasa += r) { const i = Math.floor(fasa), a = i ? x[i - 1] : sebelum; o.push(a + (x[i] - a) * (fasa - i)); } fasa -= x.length; sebelum = x[x.length - 1]; x = Float32Array.from(o); } // pelayar yang tidak membenarkan 16 kHz
  let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); aras = Math.max(p, aras * .8);
  const g = new Float32Array(bunyi.length + x.length); g.set(bunyi); g.set(x, bunyi.length); let i = 0; for (; i + TINGKAP <= g.length; i += LANGKAH) mel.push(spektrum(g, i)); bunyi = g.slice(i);
  while (mel.length >= RANGKA) {
    const d = new Float32Array(RANGKA * MEL); for (let j = 0; j < RANGKA; j++) d.set(mel[j], j * MEL); mel.splice(0, LONCAT);
    const e = tf.tidy(() => kiraBenam(tf.tensor4d(d, [1, RANGKA, MEL, 1])).dataSync()); benam.push(e); if (benam.length > I.T) benam.shift(); kira++;
    if (kira % 2 === 0) { putus(); if (kira % 4 === 0) postMessage({ aras: Math.min(1, aras * 3) }); }
  }
}
function putus() { // setiap 160 ms
  const d = new Float32Array(I.T * 96), lebih = I.T - benam.length; for (let j = 0; j < I.T; j++) d.set(benam[Math.max(0, j - lebih)], j * 96);
  const s = tf.tidy(() => kiraKelas(tf.tensor3d(d, [1, I.T, 96])).dataSync()); baki.push(s); if (baki.length > 2) baki.shift(); const m = Array.from(s, (_, i) => baki.reduce((a, b) => a + b[i], 0) / baki.length); if (ujian) postMessage({ skor: m, kira });
  for (const k in rehat) if (rehat[k] > 0) rehat[k]--;
  let b = 1; for (let i = 2; i < 5; i++) if (m[i] > m[b]) b = i; const u = I.kelas[b];
  // tunggu puncak supaya satu ucapan hanya menghasilkan satu peristiwa
  if (m[b] >= I.ambang[u] && !rehat[u]) { if (!puncak || m[b] > puncak.y) puncak = { u, y: m[b], n: puncak?.u === u ? puncak.n + 1 : 1 }; else puncak.n++; if (puncak.n >= 2) { postMessage({ u: puncak.u, yakin: puncak.y, kira }); rehat[puncak.u] = I.rehat; puncak = null; } } else puncak = null;
}

let ujian = false;
onmessage = async ({ data }) => {
  if (data instanceof Float32Array) { if (siap) terima(data); return; }
  if (!data.mula || mula) return; mula = true;
  try {
    const a = data.mula.asas; importScripts(a + 'tf-core.min.js', a + 'tf-backend-wasm.min.js'); tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false); tf.wasm.setWasmPaths({ 'tfjs-backend-wasm.wasm': a + 'tfjs-backend-wasm.wasm', 'tfjs-backend-wasm-simd.wasm': a + 'tfjs-backend-wasm-simd.wasm', 'tfjs-backend-wasm-threaded-simd.wasm': a + 'tfjs-backend-wasm-simd.wasm' });
    await tf.setBackend('wasm'); await tf.ready(); I = data.mula.info; W = data.mula.berat; kadar = data.mula.kadar; ujian = !!data.mula.ujian; B = bina(); tf.tidy(() => kiraBenam(tf.zeros([1, RANGKA, MEL, 1])).dataSync()); siap = true; postMessage({ siap: true });
  } catch (e) { postMessage({ ralat: String(e.message || e) }); }
};
