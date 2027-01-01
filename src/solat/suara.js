// Suara bacaan. Ayat al-Quran: rakaman imam sebenar dari EveryAyah. Bacaan lain: rakaman dalam aset/suara.
const QURAN = 'https://everyayah.com/data/';

export class Suara {
  constructor(data) { this.data = data; this.simpanan = new Map(); this.sumber = null; }

  // mesti dipanggil daripada sentuhan pengguna, kalau tidak pelayar menyekat bunyi
  buka() { this.ac ||= new (window.AudioContext || window.webkitAudioContext)(); return this.ac.resume(); }

  alamat(k, o) {
    const q = this.data.kursi?.[k]; if (q) return { url: `${QURAN}${this.data.imam.s.folder}/${q[0]}.mp3`, mula: q[1], tempoh: q[2], kuat: q[3], imam: true }; // ayat Kursi: Sheikh Sudais
    const a = this.data.imam[o.imam]?.ayat[k];
    return a ? { url: `${QURAN}${this.data.imam[o.imam].folder}/${a[0]}.mp3`, mula: a[1], tempoh: a[2], kuat: a[3], imam: true } : { url: `aset/suara/${/^niat_(en|zh|ta)/.test(k) ? 'niat' : o.jantina}/${k}.mp3`, mula: 0, kuat: 1 };
  }

  ambil(k, o) {
    const a = this.alamat(k, o);
    if (!this.simpanan.has(a.url)) {
      const j = fetch(a.url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => this.ac.decodeAudioData(b));
      this.simpanan.set(a.url, j); j.catch(() => this.simpanan.delete(a.url));
      if (this.simpanan.size > 40) this.simpanan.delete(this.simpanan.keys().next().value);
    }
    return this.simpanan.get(a.url).then(b => ({ ...a, b, tempoh: a.tempoh || b.duration }));
  }

  // pulangkan { tempoh, habis }. Tanpa internet: { tempoh: null }, teks tetap dipaparkan
  async main(k, o) {
    let r;
    try { r = await Promise.race([this.ambil(k, o), new Promise((_, x) => setTimeout(() => x(new Error('lambat')), 9000))]); } catch { return { tempoh: null }; }
    const s = this.ac.createBufferSource(), g = this.ac.createGain(), t = this.ac.currentTime;
    s.buffer = r.b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(r.kuat, t + 0.015);
    g.gain.setValueAtTime(r.kuat, t + Math.max(0.02, r.tempoh - 0.06)); g.gain.linearRampToValueAtTime(0, t + r.tempoh);
    s.connect(g).connect(this.ac.destination); s.start(0, r.mula, r.tempoh);
    this.sumber = s;
    return { tempoh: r.tempoh, habis: new Promise(y => { s.onended = y; }) };
  }

  jeda() { return this.ac?.suspend(); }
  sambung() { return this.ac?.resume(); }
  diam() { try { this.sumber?.stop(); } catch { /* sudah berhenti */ } this.sumber = null; }
}
