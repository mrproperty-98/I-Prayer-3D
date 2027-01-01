// Jalankan enjin huruf DigitalKhatt (wasm) dalam Node dan rekod bentuk huruf yang dilukisnya.
import { readFileSync as baca } from 'node:fs';
import { pathToFileURL } from 'node:url';

class Jejak { constructor() { this.d = []; } moveTo(...a) { this.d.push('M', ...a); } lineTo(...a) { this.d.push('L', ...a); } bezierCurveTo(...a) { this.d.push('C', ...a); } closePath() { this.d.push('Z'); } }
globalThis.Path2D = Jejak;

export async function enjin(folder) {
  const m = JSON.parse(baca(folder + '/runtime.json')), { default: buat } = await import(pathToFileURL(folder + '/dkayahwasm.js')), W = new WebAssembly.Module(baca(folder + '/dkayahwasm.wasm'));
  const mod = await buat({ instantiateWasm(i, siap) { const x = new WebAssembly.Instance(W, i); siap(x, W); return x.exports; } }), bait = baca(folder + '/' + m.pack.url); let o = 0;
  for (const [p, n] of m.pack.files) { const d = p.lastIndexOf('/'); if (d >= 0) mod.FS.mkdirTree('/' + p.slice(0, d)); mod.FS.writeFile('/' + p, bait.subarray(o, o + n)); o += n; }
  const S = new mod.Madina('fonts/madina/' + m.fonts.madina.project);
  // baris: [{ text, target }]; pulangan: [{ lebar, huruf: [{ jejak, x, y, warna }] }]
  return (baris, warna = true) => {
    const K = [], ctx = baris.map(() => () => {
      const z = { huruf: [] }, st = [{ x: 0, y: 0, w: '' }], a = () => st.at(-1); let j = null; K.push(z);
      return { scale() {}, save() { st.push({ ...a() }); }, restore() { st.pop(); }, translate(x, y) { a().x += x; a().y += y; }, set fillStyle(v) { a().w = v; }, get fillStyle() { return a().w; },
        beginPath() { j = new Jejak(); }, moveTo(...q) { j.moveTo(...q); }, lineTo(...q) { j.lineTo(...q); }, bezierCurveTo(...q) { j.bezierCurveTo(...q); }, closePath() { j.closePath(); }, fill(p) { const e = a(); z.huruf.push({ jejak: p || j, x: e.x, y: e.y, warna: e.w }); } };
    });
    const w = S.draw(baris, { tajweed: warna }, ctx); K.forEach((k, i) => { k.lebar = w[i]; }); return K;
  };
}
