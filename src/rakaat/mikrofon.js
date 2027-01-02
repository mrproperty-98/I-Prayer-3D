// Kira Rakaat: buka dan pilih mikrofon. Kebenaran, penapis bunyi, pilihan peranti, dan peranti yang dicabut.
// Pelayar Android tidak menjamin mikrofon fizikal tertentu boleh dipaksa. Jika pilihan gagal, mikrofon asal pelayar dipakai.
const SEBAB = { NotAllowedError: 'ditolak', SecurityError: 'ditolak', NotFoundError: 'tiada', NotReadableError: 'sibuk', AbortError: 'sibuk' }, tutup = s => s?.getTracks().forEach(t => t.stop());
const LUAR = /bluetooth|hands-?free|airpods|buds|headset(?! earpiece)|headphone|wired|usb|webcam|virtual|stereo mix|monitor of|cable/i, DALAM = /speakerphone|built-?in|internal|terbina|\bphone\b|macbook|microphone array/i, EARPIECE = /earpiece/i;

// ?penapis=0 mematikan penapis bunyi pelayar, hanya untuk membandingkan pada telefon sebenar
export const kekangan = (tapis = true) => ({ channelCount: { ideal: 1 }, echoCancellation: { ideal: tapis }, noiseSuppression: { ideal: tapis }, autoGainControl: { ideal: true } });

// skor peranti: terbina dalam dahulu, kemudian tidak diketahui, akhir sekali fon telinga dan Bluetooth
export const skorPeranti = d => (LUAR.test(d.label) ? -2 : DALAM.test(d.label) ? 2 : EARPIECE.test(d.label) ? 1 : 0);
// peranti yang patut dibuka menggantikan yang sedang dipakai, atau null jika yang sekarang sudah sesuai. Label kosong (tiada kebenaran) tidak memberi maklumat
export function pilihPeranti(L, kini) {
  const A = L.filter(d => d.kind === 'audioinput' && d.deviceId && d.label && !['default', 'communications'].includes(d.deviceId)); if (!A.length) return null;
  const k = A.find(d => d.deviceId === kini.deviceId) || { label: kini.label || '', deviceId: kini.deviceId }, b = [...A].sort((x, y) => skorPeranti(y) - skorPeranti(x))[0], n = skorPeranti(k);
  // tukar hanya jika yang sekarang jelas peranti luar, atau ia "Default" sedangkan ada peranti luar yang mungkin diambil oleh sistem
  return n < 0 && skorPeranti(b) > n || n === 0 && skorPeranti(b) === 2 && A.some(d => skorPeranti(d) < 0) ? b : null;
}

export class Mikrofon extends EventTarget { // peristiwa: 'terputus', 'bisu' (peranti tidak menghantar bunyi), 'bunyi'
  constructor({ tapis = new URLSearchParams(globalThis.location?.search).get('penapis') !== '0' } = {}) { super(); this.tapis = tapis; this.aliran = null; this.info = null; this.giliran = 0; this.semak = () => this.peranti(); }
  get hidup() { return !!this.aliran?.getAudioTracks().some(t => t.readyState === 'live'); }

  async buka() { // pulangkan 'ok' | ditolak | tiada | sibuk | batal
    const media = navigator.mediaDevices, g = ++this.giliran, K = kekangan(this.tapis); if (!media?.getUserMedia) return 'tiada'; tutup(this.aliran); this.aliran = null; let s;
    const minta = async a => { try { return await media.getUserMedia({ video: false, audio: a }); } catch (e) { if (!['OverconstrainedError', 'TypeError'].includes(e.name)) throw e; return media.getUserMedia({ video: false, audio: true }); } };
    try { s = await minta(K); } catch (e) { return g === this.giliran ? SEBAB[e.name] || 'tiada' : 'batal'; }
    if (g !== this.giliran) { tutup(s); return 'batal'; }
    // nama peranti hanya diketahui selepas kebenaran diberi
    let dipilih = false; try {
      const t = s.getAudioTracks()[0], b = pilihPeranti(await media.enumerateDevices?.() || [], { deviceId: t.getSettings?.().deviceId, label: t.label });
      if (b && g === this.giliran) { const lain = await media.getUserMedia({ video: false, audio: { ...K, deviceId: { exact: b.deviceId } } }); tutup(s); s = lain; dipilih = true; }
    } catch { /* pilihan peranti tidak disokong: kekal dengan mikrofon asal */ }
    if (g !== this.giliran) { tutup(s); return 'batal'; }
    const t = s.getAudioTracks()[0]; if (!t || t.readyState !== 'live') { tutup(s); return 'sibuk'; }
    const q = t.getSettings?.() || {}; this.aliran = s; this.info = { nama: t.label, dipilih, deviceId: q.deviceId, gema: q.echoCancellation, hingar: q.noiseSuppression, aras: q.autoGainControl, saluran: q.channelCount, kadar: q.sampleRate };
    t.onended = () => this.putus(s); t.onmute = () => this.aliran === s && this.dispatchEvent(new Event('bisu')); t.onunmute = () => this.aliran === s && this.dispatchEvent(new Event('bunyi'));
    media.addEventListener?.('devicechange', this.semak); return 'ok';
  }
  putus(s) { if (this.aliran !== s) return; this.tutup(); this.dispatchEvent(new Event('terputus')); }
  // sesetengah telefon tidak menamatkan aliran apabila fon telinga dicabut: semak senarai peranti juga
  async peranti() { const s = this.aliran, id = this.info?.deviceId; if (!s || !id || ['default', 'communications'].includes(id)) return; const L = await navigator.mediaDevices.enumerateDevices().catch(() => null); if (L && this.aliran === s && L.some(d => d.kind === 'audioinput' && d.deviceId) && !L.some(d => d.kind === 'audioinput' && d.deviceId === id)) this.putus(s); }
  tutup() { this.giliran++; const s = this.aliran; this.aliran = null; tutup(s); globalThis.navigator?.mediaDevices?.removeEventListener?.('devicechange', this.semak); }
}
