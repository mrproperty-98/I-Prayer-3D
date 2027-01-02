// Kira Rakaat: pengesan ucapan solat dalam telefon. Mikrofon → AudioWorklet → pekerja (src/rakaat/pekerja-suara.js).
// Audio tidak dirakam, disimpan atau dihantar: hanya kira-kira 4 saat terakhir kekal dalam ingatan pekerja, dan ditindih berterusan.
import { ambil } from './model.js';
const SEBAB = { NotAllowedError: 'ditolak', SecurityError: 'ditolak', NotFoundError: 'tiada' }, tutup = s => s?.getTracks().forEach(t => t.stop());

export class PengesanSuara extends EventTarget { // peristiwa: 'ucapan' { u, t, yakin }, 'aras' (0-1), 'terputus'
  constructor() { super(); this.giliran = 0; this.aras = 0; }
  get hidup() { return !!this.aliran?.getAudioTracks().some(t => t.readyState === 'live') && this.ac?.state === 'running'; }

  async buka(maju = () => {}) { // pulangkan 'ok' | ditolak | tiada | gagal | batal
    const g = ++this.giliran, media = navigator.mediaDevices; if (!media?.getUserMedia || !window.AudioWorkletNode) return 'tiada'; let s;
    try { s = await media.getUserMedia({ video: false, audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch (e) { return g === this.giliran ? SEBAB[e.name] || 'gagal' : 'batal'; }
    if (g !== this.giliran) { tutup(s); return 'batal'; } this.aliran = s; s.getAudioTracks()[0].onended = () => { if (this.aliran === s) { this.tutup(); this.dispatchEvent(new Event('terputus')); } };
    try {
      const [w, j] = await Promise.all([ambil('aset/rakaat/suara.bin', maju), ambil('aset/rakaat/suara.json')]); if (g !== this.giliran) return 'batal';
      const W = this.pekerja = new Worker('src/rakaat/pekerja-suara.js'), siap = new Promise((y, n) => { W.onerror = e => { n(new Error(e.message)); if (this.pekerja === W) { this.tutup(); this.dispatchEvent(new Event('terputus')); } }; W.onmessage = ({ data: d }) => { if (d.siap) return y(); if (d.ralat) return n(new Error(d.ralat)); if (d.aras !== undefined) { this.aras = d.aras; this.dispatchEvent(new Event('aras')); } if (d.u) this.dispatchEvent(new CustomEvent('ucapan', { detail: { u: d.u, yakin: d.yakin, t: performance.now() } })); }; });
      let ac; try { ac = new AudioContext({ sampleRate: 16000 }); ac.createMediaStreamSource(s); } catch { ac?.close(); ac = new AudioContext(); } this.ac = ac; await ac.audioWorklet.addModule('src/rakaat/tangkap.js'); if (g !== this.giliran) return 'batal';
      W.postMessage({ mula: { kadar: ac.sampleRate, berat: w, info: JSON.parse(new TextDecoder().decode(j)), asas: new URL('pustaka/tfjs/', location.href).href } }); await siap; if (g !== this.giliran) return 'batal';
      const n = new AudioWorkletNode(ac, 'tangkap', { numberOfOutputs: 1 }), m = ac.createGain(); m.gain.value = 0; ac.createMediaStreamSource(s).connect(n).connect(m).connect(ac.destination); n.port.onmessage = e => this.pekerja === W && W.postMessage(e.data, [e.data.buffer]); this.nod = n; await ac.resume(); return 'ok';
    } catch (e) { console.warn('Kira Rakaat, suara:', e.message); if (g !== this.giliran) return 'batal'; this.tutup(); return 'gagal'; }
  }
  tutup() { this.giliran++; const s = this.aliran; this.aliran = null; tutup(s); this.pekerja?.terminate(); this.pekerja = null; if (this.nod) this.nod.port.onmessage = null; this.nod = null; this.ac?.close().catch(() => {}); this.ac = null; this.aras = 0; }
}
