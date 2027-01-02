// Kira Rakaat: muat dan jalankan model posisi badan (MoveNet Lightning, Google, Apache 2.0) dengan TensorFlow.js. Semuanya dari folder projek ini.
// Dimuat hanya apabila kamera dipilih, sekali sahaja, dan disimpan dalam cache telefon.
const P = 'pustaka/tfjs/', A = 'aset/rakaat/', SIMPAN = 'iprayer3d-rakaat-2', N = 192;
const skrip = u => new Promise((y, n) => { if (document.querySelector(`script[data-tf="${u}"]`)) return y(); const s = document.createElement('script'); s.src = u; s.dataset.tf = u; s.onload = y; s.onerror = () => { s.remove(); n(new Error('pustaka AI tidak dimuat')); }; document.head.append(s); });

// fail besar: dari cache jika ada, dengan kemajuan muat turun
export async function ambil(u, maju = () => {}) {
  for (const k of await globalThis.caches?.keys().catch(() => []) || []) if (k.startsWith('iprayer3d-rakaat-') && k !== SIMPAN) caches.delete(k); // model versi lama
  const c = await globalThis.caches?.open(SIMPAN).catch(() => null), ada = await c?.match(u); if (ada) { maju(1); return ada.arrayBuffer(); }
  const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); const jumlah = +r.headers.get('content-length') || 0, b = r.body.getReader(), K = []; let n = 0;
  for (;;) { const { done, value } = await b.read(); if (done) break; K.push(value); n += value.length; maju(jumlah ? Math.min(.99, n / jumlah) : .5); }
  const d = new Uint8Array(n); let i = 0; for (const k of K) { d.set(k, i); i += k.length; } c?.put(u, new Response(d, { headers: { 'content-type': 'application/octet-stream' } })).catch(() => {}); maju(1); return d.buffer;
}

// bilik gelap: cerahkan gambar sebelum dibaca AI. Tanpa ini badan tidak dikesan langsung apabila purata kecerahan rendah
export function cerahkan(d) { let j = 0, n = 0; for (let i = 0; i < d.length; i += 16) { const v = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; if (v > 0) { j += v; n++; } } const g = n ? Math.min(4, 110 / (j / n)) : 1; if (g > 1.35) for (let i = 0; i < d.length; i += 4) { d[i] *= g; d[i + 1] *= g; d[i + 2] *= g; } return g; }

export class ModelPosisi {
  constructor() { this.elak = null; this.janji = null; this.model = null; this.lama = 0; const k = this.kanvas = document.createElement('canvas'); k.width = k.height = N; this.g = k.getContext('2d', { willReadFrequently: true }); }
  sedia(maju = () => {}) { return this.janji ||= this.muat(maju).catch(e => { this.janji = null; throw e; }); } // panggilan serentak berkongsi satu pemuatan
  async muat(maju) {
    await skrip(P + 'tf-core.min.js'); await Promise.all([skrip(P + 'tf-converter.min.js'), skrip(P + 'tf-backend-wasm.min.js')]); maju(.1);
    const [t, w] = await Promise.all([ambil(A + 'posisi.json'), ambil(A + 'posisi.bin', x => maju(.1 + x * .75))]), j = JSON.parse(new TextDecoder().decode(t)); this.data = { modelTopology: j.modelTopology, weightSpecs: j.weightSpecs, weightData: w };
    tf.wasm.setWasmPaths({ 'tfjs-backend-wasm.wasm': P + 'tfjs-backend-wasm.wasm', 'tfjs-backend-wasm-simd.wasm': P + 'tfjs-backend-wasm-simd.wasm', 'tfjs-backend-wasm-threaded-simd.wasm': P + 'tfjs-backend-wasm-simd.wasm' }); tf.env().set('WASM_HAS_MULTITHREAD_SUPPORT', false);
    // Pemproses (WASM) dahulu: sedia serta-merta dan tidak berebut kad grafik dengan babak 3D. Jika telefon ini lambat, cuba kad grafik (WebGL) dan pilih yang lebih laju
    const ms = {}; for (const b of ['wasm', 'webgl']) { if (b === this.elak) continue; try { if (b === 'webgl') await skrip(P + 'tf-backend-webgl.min.js'); if (await this.pasang(b)) { ms[b] = await this.ukur(); if (ms[b] < 130) { maju(1); return; } } } catch (e) { console.warn('Kira Rakaat:', b, e.message); } maju(.92); this.buang(); }
    const b = Object.keys(ms).sort((x, y) => ms[x] - ms[y])[0]; if (!b || !await this.pasang(b)) throw new Error('AI tidak dapat dijalankan dalam pelayar ini'); maju(1);
  }
  async ukur() { const L = []; for (let i = 0; i < 4; i++) { const t0 = performance.now(); await this.jalan(); L.push(performance.now() - t0); } return Math.min(...L); }
  async pasang(b) {
    if (!await tf.setBackend(b)) return false; await tf.ready(); this.model = await tf.loadGraphModel(tf.io.fromMemory(this.data)); this.enjin = b; this.g.fillRect(0, 0, N, N); const k = await this.jalan(); return k.length === 51 && k.every(Number.isFinite);
  }
  async jalan() { const G = this.g.getImageData(0, 0, N, N); this.gelap = cerahkan(G.data) > 2.6; const x = tf.tidy(() => tf.expandDims(tf.cast(tf.browser.fromPixels(G), 'int32'), 0)); let o; try { o = this.model.execute(x); return await (Array.isArray(o) ? o[0] : o).data(); } finally { tf.dispose([x, o]); } }

  // baca kawasan q (pecahan petak gambar penuh, lihat kotak() dalam posisi.js) dan pulangkan 17 titik dalam unit petak yang sama
  async baca(v, q = { x: 0, y: 0, sisi: 1 }) {
    const t0 = performance.now(), w = v.videoWidth, h = v.videoHeight, M = Math.max(w, h), s = N / (q.sisi * M), g = this.g; if (!w) return null;
    g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.imageSmoothingQuality = 'medium'; g.drawImage(v, ((M - w) / 2 - q.x * M) * s, ((M - h) / 2 - q.y * M) * s, w * s, h * s);
    const k = Float32Array.from(await this.jalan()); for (let i = 0; i < 17; i++) { k[i * 3] = q.y + k[i * 3] * q.sisi; k[i * 3 + 1] = q.x + k[i * 3 + 1] * q.sisi; }
    const d = performance.now() - t0; this.lama = this.lama ? this.lama * .85 + d * .15 : d; return k;
  }
  buang() { try { this.model?.dispose(); } catch { /* sudah dilepaskan */ } this.model = null; }
  lepas() { this.buang(); this.data = null; this.janji = null; this.lama = 0; }
}
