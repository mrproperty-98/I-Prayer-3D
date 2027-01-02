// Kira Rakaat: pengesan ucapan solat dalam telefon. Mikrofon → AudioWorklet → pekerja (src/rakaat/pekerja-suara.js).
// Audio tidak dirakam, disimpan atau dihantar: hanya kira-kira 4 saat terakhir kekal dalam ingatan pekerja, dan ditindih berterusan.
import { ambil } from './model.js';
import { Mikrofon } from './mikrofon.js';
import { PutusanSuara } from './putusan.js';

export class PengesanSuara extends EventTarget { // peristiwa: 'ucapan' { u, t, yakin }, 'keadaan' (setiap 160 ms, lihat this.putusan), 'bisu', 'terputus'
  constructor() {
    super(); this.giliran = 0; this.putusan = null; this.bisu = false; this.mik = new Mikrofon(); this.mik.addEventListener('terputus', () => { this.tutup(); this.dispatchEvent(new Event('terputus')); });
    for (const n of ['bisu', 'bunyi']) this.mik.addEventListener(n, () => { this.bisu = n === 'bisu'; this.dispatchEvent(new Event('bisu')); });
  }
  get hidup() { return this.mik.hidup && this.ac?.state === 'running'; }
  // 'mati' jika mikrofon tidak dibuka; selainnya keadaan daripada putusan.js
  get keadaan() { return !this.mik.hidup ? 'mati' : this.bisu ? 'tiada' : this.putusan?.keadaan || 'mendengar'; }
  get mikrofon() { return this.mik.info; } // { nama, dipilih, gema, hingar, aras, ... } selepas dibuka

  async buka(maju = () => {}) { // pulangkan 'ok' | ditolak | tiada | sibuk | gagal | batal
    const g = ++this.giliran; if (!window.AudioWorkletNode) return 'tiada'; this.bisu = false;
    const r = await this.mik.buka(); if (g !== this.giliran) return 'batal'; if (r !== 'ok') return r; const s = this.mik.aliran;
    try {
      const [w, j] = await Promise.all([ambil('aset/rakaat/suara.bin', maju), ambil('aset/rakaat/suara.json')]); if (g !== this.giliran) return 'batal';
      const W = this.pekerja = new Worker('src/rakaat/pekerja-suara.js'), siap = new Promise((y, n) => { W.onerror = e => { n(new Error(e.message)); if (this.pekerja === W) { this.tutup(); this.dispatchEvent(new Event('terputus')); } }; W.onmessage = ({ data: d }) => { if (d.siap) return y(); if (d.ralat) return n(new Error(d.ralat)); if (!d.skor || this.pekerja !== W) return; const e = this.putusan.terima(d, performance.now()); if (e?.sebelum) this.dispatchEvent(new CustomEvent('ucapan', { detail: e.sebelum })); if (e) this.dispatchEvent(new CustomEvent('ucapan', { detail: e })); this.dispatchEvent(new Event('keadaan')); }; });
      let ac; try { ac = new AudioContext({ sampleRate: 16000 }); ac.createMediaStreamSource(s); } catch { ac?.close(); ac = new AudioContext(); } this.ac = ac; await ac.audioWorklet.addModule('src/rakaat/tangkap.js'); if (g !== this.giliran) return 'batal';
      const info = JSON.parse(new TextDecoder().decode(j)); this.putusan = new PutusanSuara(info);
      W.postMessage({ mula: { kadar: ac.sampleRate, berat: w, info, asas: new URL('pustaka/tfjs/', location.href).href } }); await siap; if (g !== this.giliran) return 'batal';
      const n = new AudioWorkletNode(ac, 'tangkap', { numberOfOutputs: 1 }), m = ac.createGain(); m.gain.value = 0; ac.createMediaStreamSource(s).connect(n).connect(m).connect(ac.destination); n.port.onmessage = e => this.pekerja === W && W.postMessage(e.data, [e.data.buffer]); this.nod = n; await ac.resume(); return 'ok';
    } catch (e) { console.warn('Kira Rakaat, suara:', e.message); if (g !== this.giliran) return 'batal'; this.tutup(); return 'gagal'; }
  }
  tutup() { this.giliran++; this.mik.tutup(); this.bisu = false; this.pekerja?.terminate(); this.pekerja = null; if (this.nod) this.nod.port.onmessage = null; this.nod = null; this.ac?.close().catch(() => {}); this.ac = null; this.putusan = null; }
}
