// Bunyi suasana lobi: muzik, dengung jemaah, burung, langkah kaki, kanak-kanak dan angin. Satu AudioContext dan satu sumber bagi setiap lapisan, jadi tiada bunyi bertindih.
// Tiada apa-apa dimuat sebelum sentuhan pertama pengguna (pelayar memang menyekat bunyi sebelum itu), atau semasa disenyapkan.
import { muatJSON } from '../teras/muat.js';

// lagu pertama ialah lagu utama. [nama fail, nama paparan]
export const LAGU = [['tenang', 'Quiet Resolution'], ['muzik', 'Ney dan oud']];
export const LALAI = { lagu: 'tenang', utama: 100, muzik: 34, alam: 100, jemaah: 26, burung: 14, langkah: 20, budak: 5, angin: 22, mainMuzik: true, mainAlam: true, senyap: false };
const ALAM = ['jemaah', 'burung', 'langkah', 'budak', 'angin'], SEMUA = ['muzik', ...ALAM], GELUNG = ['jemaah', 'angin'], antara = (a, b) => a + Math.random() * (b - a), pilih = s => s[Math.floor(Math.random() * s.length)];
// pengganda bagi setiap mod aplikasi. Tetapan pengguna tidak disentuh, jadi kembali ke lobi memulangkan aras asal
export const MOD = {
  lobi: { muzik: 1, jemaah: 1, burung: 1, langkah: 1, budak: 1, angin: 1 },
  kompas: { muzik: .4, jemaah: .5, burung: .35, langkah: 0, budak: 0, angin: .6 },
  tasbih: { muzik: .4, jemaah: .5, burung: .3, langkah: 0, budak: 0, angin: .5 },
  belajar: { muzik: .35, jemaah: .35, burung: 0, langkah: 0, budak: 0, angin: .4 },
  senyap: { muzik: 0, jemaah: 0, burung: 0, langkah: 0, budak: 0, angin: 0 }, // bacaan solat, al-Quran, doa atau azan sedang dimainkan
};
// malam: burung tidur, jemaah, kanak-kanak dan orang lalu berkurang sedikit
const WAKTU = { pagi: { burung: 1, budak: .9, langkah: 1 }, tengah: { burung: 1, budak: 1, langkah: 1 }, petang: { burung: .7, budak: 1, langkah: 1 }, malam: { burung: 0, budak: .55, langkah: .8, jemaah: .85 } };
const SELA = { burung: { pagi: [6, 15], tengah: [8, 18], petang: [12, 26], malam: [60, 90] }, langkah: [9, 20], budak: { malam: [35, 70], lain: [13, 30] } };

export class Bunyi extends EventTarget {
  constructor({ ingat, mod, suasana }) { // mod: () => kunci MOD; suasana: () => pagi, tengah, petang atau malam
    super(); Object.assign(this, { ingat, mod, suasana }); let d = null; try { d = JSON.parse(ingat.baca('bunyi', 'null')); } catch { /* data rosak */ }
    this.o = { ...LALAI }; for (const k in LALAI) if (typeof d?.[k] === typeof LALAI[k]) this.o[k] = typeof LALAI[k] === 'number' ? Math.min(100, Math.max(0, d[k])) : d[k]; if (!LAGU.some(l => l[0] === this.o.lagu)) this.o.lagu = LALAI.lagu;
    this.fail = {}; this.sumber = {}; this.seterusnya = {}; this.bermain = 0; this.kini = null;
    // pelayar hanya membenarkan bunyi selepas sentuhan. Pendengar ini kekal: telefon boleh menghentikan bunyi semasa panggilan masuk
    for (const n of ['pointerup', 'keydown']) addEventListener(n, e => e.target.closest?.('#lBunyi') || this.sentuh(), { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => this.latar(document.hidden)); addEventListener('pagehide', () => this.latar(true)); addEventListener('pageshow', () => this.latar(document.hidden));
  }

  ubah(x) { const ganti = x.lagu && x.lagu !== this.o.lagu; Object.assign(this.o, x); if (ganti) this.gantiLagu(); this.ingat.tulis('bunyi', JSON.stringify(this.o)); this.sentuh(); this.detik(); this.dispatchEvent(new Event('ubah')); }
  gantiLagu() { // pudarkan lagu lama, lepaskan ingatannya, kemudian muat lagu baharu. Satu lagu sahaja disimpan pada satu masa
    const c = this.ac; if (!c) return; clearTimeout(this.beralih); const p = this.nod.muzik.gain, t = c.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(0, t, .18);
    this.beralih = setTimeout(() => { this.beralih = null; this.hentiGelung('muzik'); this.sambung = 0; delete this.fail.muzik; delete this.seterusnya.muzik; if (this.terap) this.terap = { ...this.terap, muzik: undefined }; this.detik(); }, 800);
  }
  asal() { this.ubah({ ...LALAI }); }
  get hidup() { const o = this.o; return !o.senyap && o.utama > 0 && (o.mainMuzik && o.muzik > 0 || o.mainAlam && o.alam > 0 && ALAM.some(k => o[k] > 0)); }

  sentuh() {
    if (!this.hidup || document.hidden) return; if (!this.ac) this.bina(); if (this.ac.state !== 'running' && this.kini !== 'senyap') this.ac.resume().catch(() => {});
  }
  bina() {
    const A = window.AudioContext || window.webkitAudioContext; try { this.ac = new A({ sampleRate: 32000, latencyHint: 'playback' }); } catch { this.ac = new A(); } // 32 kHz: ingatan dan kerja pemproses lebih rendah
    const g = (ke, v = 0) => { const n = this.ac.createGain(); n.gain.value = v; n.connect(ke); return n; };
    this.nod = { utama: g(this.ac.destination) }; this.nod.alam = g(this.nod.utama, 1); this.nod.muzik = g(this.nod.utama); for (const k of ALAM) this.nod[k] = g(this.nod.alam);
    this.jam = setInterval(() => this.detik(), 250); this.detik();
  }

  // ---------- aras ----------
  sasaran() {
    const o = this.o, m = MOD[this.mod()] || MOD.lobi, w = WAKTU[this.suasana()] || WAKTU.tengah, s = { utama: this.hidup ? o.utama / 100 : 0, alam: o.mainAlam ? o.alam / 100 : 0, muzik: o.mainMuzik ? o.muzik / 100 * m.muzik : 0 };
    for (const k of ALAM) s[k] = o[k] / 100 * m[k] * (w[k] ?? 1); return s;
  }
  detik() { // empat kali sesaat: ikut mod aplikasi, pudarkan aras, dan mulakan bunyi yang tiba gilirannya
    const c = this.ac; if (!c || document.hidden) return; const s = this.aras = this.sasaran(), mod = this.mod(), t = c.currentTime, cepat = mod === 'senyap' && this.kini !== 'senyap';
    this.kini = mod;
    const lama = this.terap || {}; for (const k in s) if ((lama[k] !== s[k] || cepat) && !(k === 'muzik' && this.beralih)) { const p = this.nod[k].gain; p.cancelScheduledValues(t); p.setTargetAtTime(s[k], t, cepat ? .16 : lama[k] === undefined ? 1.1 : .55); } this.terap = s;
    const ada = k => s.utama * s[k] * (k === 'muzik' ? 1 : s.alam) > 0, perlu = SEMUA.filter(ada);
    if (!perlu.length) { this.diam ??= t; if (t - this.diam > 1.6 && c.state === 'running') { this.hentiGelung(); c.suspend(); } return; } // semuanya sudah pudar: rehatkan pemproses
    this.diam = null; if (c.state !== 'running') { if (performance.now() - (this.cuba || 0) > 1500) { this.cuba = performance.now(); c.resume().catch(() => {}); } return; }
    for (const k of perlu) if (!(k === 'muzik' && this.beralih)) this.muat(k); if (ada('burung')) this.muat('jauh'); for (const k of ['muzik', ...GELUNG]) if (!ada(k) && this.sumber[k]) { this.rehat ??= {}; if (t - (this.rehat[k] ??= t) > 3) this.hentiGelung(k); } else if (this.rehat) delete this.rehat[k];
    for (const k of GELUNG) if (ada(k) && this.fail[k]?.b && !this.sumber[k]) this.gelung(k); if (ada('muzik') && !this.beralih && this.fail.muzik?.b && !this.sumber.muzik && t >= (this.seterusnya.muzik || 0)) this.lagu();
    for (const k of ['burung', 'langkah', 'budak']) { if (!ada(k) || !this.fail[k]?.b) { delete this.seterusnya[k]; continue; } if (this.seterusnya[k] === undefined) this.seterusnya[k] = t + { burung: .8, langkah: 2.5, budak: 7 }[k] * antara(.7, 1.4); if (t >= this.seterusnya[k]) { this.seterusnya[k] = t + antara(...this.sela(k)); this[k](); } }
  }
  sela(k) { const S = SELA[k], w = this.suasana(); return Array.isArray(S) ? S : S[w] || S.lain; }
  muat(k) { // dimuat sekali sahaja, hanya apabila lapisan itu benar-benar akan didengar
    if (this.fail[k]) return; const f = this.fail[k] = {}; this.data ??= muatJSON('data/suasana.json');
    Promise.all([this.data, fetch(`aset/suasana/${k === 'muzik' ? this.o.lagu : k}.mp3`).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status)))).then(b => this.ac.decodeAudioData(b))]).then(([d, b]) => { f.d = d[k]; f.b = b; }, () => { this.data = undefined; setTimeout(() => { delete this.fail[k]; }, 20000); }); // tiada internet: cuba lagi kemudian
  }

  // ---------- lapisan ----------
  main(b, { ke, bila = 0, mula = 0, panjang, kadar = 1, kuat = 1 }) { const c = this.ac, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = kadar; g.gain.value = kuat; s.connect(g).connect(ke); this.bermain++; s.onended = () => { this.bermain--; g.disconnect(); }; s.start(c.currentTime + bila, mula, panjang); return s; }
  tempat(ke, pan, tapis) { // kiri atau kanan, dekat atau jauh
    const c = this.ac, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tapis; if (!c.createStereoPanner) { f.connect(ke); return { masuk: f }; } const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); f.connect(p).connect(ke); return { masuk: f, pan: p.pan };
  }
  gelung(k) { const { b, d } = this.fail[k], s = this.ac.createBufferSource(); s.buffer = b; s.loop = true; [s.loopStart, s.loopEnd] = d; s.connect(this.nod[k]); s.start(0, antara(...d)); this.sumber[k] = { s }; }
  lagu() { // lagu pudar sendiri di kedua-dua hujung. Selepas tamat, sunyi seketika sebelum bermula semula
    const { b } = this.fail.muzik, s = this.ac.createBufferSource(), m = this.sumber.muzik = { s, mula: this.ac.currentTime - (this.sambung || 0) }; s.buffer = b; s.connect(this.nod.muzik); s.onended = () => { if (this.sumber.muzik !== m) return; this.sumber.muzik = null; this.sambung = 0; this.seterusnya.muzik = this.ac.currentTime + antara(5, 11); }; s.start(0, this.sambung || 0);
  }
  hentiGelung(k) { for (const n of k ? [k] : ['muzik', ...GELUNG]) { const m = this.sumber[n]; if (!m) continue; this.sumber[n] = null; if (n === 'muzik') this.sambung = Math.max(0, this.ac.currentTime - m.mula) % m.s.buffer.duration; m.s.onended = null; m.s.stop(); m.s.disconnect(); } }

  burungJauh() { // sekawan burung tinggi di langit, selalunya inilah yang kedengaran
    const { b, d } = this.fail.jauh, [, mula, panjang] = this.jauhAkhir = pilih(d.filter(x => x !== this.jauhAkhir)), { masuk } = this.tempat(this.nod.burung, antara(-.8, .8), antara(5200, 7600));
    this.main(b, { ke: masuk, mula, panjang, kadar: antara(.95, 1.05), kuat: antara(.5, .85) });
  }
  burung(o = {}) { // sekawan di kejauhan, atau siulan, kicauan dan dekut merpati yang juga dari jauh
    if (!o.jenis && this.fail.jauh?.b && Math.random() < .6) return this.burungJauh();
    const { b, d } = this.fail.burung, r = Math.random(), jenis = o.jenis || (r < .14 ? 'siul' : r < .62 ? 'kicau' : 'dekut'), S = d.filter(x => x[0] === jenis && x !== this.akhir), [, mula, panjang] = this.akhir = pilih(S), jauh = o.jauh ?? antara(.5, 1), { masuk } = this.tempat(this.nod.burung, o.pan ?? antara(-.85, .85), 8200 - jauh * 5400);
    this.main(b, { ke: masuk, mula, panjang, kadar: antara(.94, 1.07), kuat: (1 - jauh * .62) * (jenis === 'siul' ? .8 : 1) });
  }
  burungLalu({ pan, ramai }) { // burung yang kelihatan melintas: sahut sekali dari arah itu, bukan bagi setiap kepakan
    const c = this.ac; if (!c || c.state !== 'running' || !this.fail.burung?.b || !(this.aras?.burung * this.aras?.alam * this.aras?.utama > 0) || c.currentTime - (this.sahut || -99) < 12) return false;
    this.sahut = c.currentTime; this.burung({ pan, jauh: antara(.5, .75), jenis: ramai > 2 ? 'kicau' : pilih(['kicau', 'siul']) }); this.seterusnya.burung = Math.max(this.seterusnya.burung || 0, c.currentTime + antara(3, 7)); return true;
  }
  langkah() { // seorang berjalan lalu: rentak, arah dan jarak sendiri, setiap tapak dipilih rawak
    const { b, d } = this.fail.langkah, n = Math.round(antara(6, 12)), jauh = antara(.55, 1), // tiada sesiapa berjalan betul-betul di sebelah pendengar
      rentak = antara(.52, .68), p0 = antara(-.9, .9), p1 = p0 + antara(.5, 1.2) * (p0 > 0 ? -1 : 1), { masuk, pan } = this.tempat(this.nod.langkah, p0, 6500 - jauh * 4900), c = this.ac; pan?.linearRampToValueAtTime(Math.max(-1, Math.min(1, p1)), c.currentTime + n * rentak);
    let akhir = null; for (let i = 0; i < n; i++) { const x = akhir = pilih(d.filter(q => q !== akhir)), u = (i + .5) / n; this.main(b, { ke: masuk, bila: i * rentak + antara(-.025, .025) + .03, mula: x[1], panjang: x[2], kadar: antara(.9, 1.08), kuat: (1 - jauh * .68) * (.25 + .75 * Math.sin(Math.PI * u)) * antara(.8, 1.1) }); }
    this.seterusnya.langkah = Math.max(this.seterusnya.langkah, c.currentTime + n * rentak + 1.5);
  }
  budak() { const { b, d } = this.fail.budak, x = this.budakAkhir = pilih(d.filter(q => q !== this.budakAkhir)), jauh = antara(.25, 1), { masuk } = this.tempat(this.nod.budak, antara(-.9, .9), 4200 - jauh * 2200); this.main(b, { ke: masuk, mula: x[1], panjang: x[2], kadar: antara(.96, 1.05), kuat: 1 - jauh * .5 }); }

  // aplikasi di latar belakang: berhenti terus. Kembali: naik semula perlahan-lahan
  latar(b) {
    const c = this.ac; if (!c) return; clearTimeout(this.tidur); const g = this.nod.utama.gain, t = c.currentTime;
    if (b) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, .04); this.tidur = setTimeout(() => c.suspend(), 180); } else { this.terap = null; if (this.hidup && this.mod() !== 'senyap') c.resume().catch(() => {}); this.detik(); }
  }
}
