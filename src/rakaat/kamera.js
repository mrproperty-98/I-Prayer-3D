// Kira Rakaat: kebenaran dan kitar hayat kamera depan. Video kekal dalam ingatan elemen <video>; tiada rakaman, simpanan atau penghantaran.
const SEBAB = { NotAllowedError: 'ditolak', SecurityError: 'ditolak', NotFoundError: 'tiada', OverconstrainedError: 'tiada', NotReadableError: 'sibuk', AbortError: 'sibuk' };
const tutup = s => s?.getTracks().forEach(t => t.stop());

export class KameraRakaat extends EventTarget {
  constructor(video) { super(); this.video = video; this.giliran = 0; this.aliran = null; this.depan = null; }
  get hidup() { return !!this.aliran?.getVideoTracks().some(t => t.readyState === 'live'); }

  // pulangkan 'ok', atau sebab gagal: ditolak | tiada | sibuk | batal
  async buka() {
    const g = ++this.giliran, media = navigator.mediaDevices, minta = v => media.getUserMedia({ audio: false, video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 }, resizeMode: { ideal: 'none' }, ...v } });
    if (!media?.getUserMedia) return 'tiada'; tutup(this.aliran); this.aliran = null; let s;
    try { s = await minta({ facingMode: { ideal: 'user' } }); } catch (e) { return g === this.giliran ? SEBAB[e.name] || 'sibuk' : 'batal'; }
    if (g !== this.giliran) { tutup(s); return 'batal'; } // pengguna sudah keluar semasa tetingkap kebenaran masih terbuka: tutup terus
    // "ideal" hanya permintaan. Semak kamera yang benar-benar dibuka, dan cari kamera depan jika yang dibuka ialah kamera belakang
    if (this.hala(s) === 'environment') {
      try {
        const lain = (await media.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId !== s.getVideoTracks()[0].getSettings().deviceId).sort((a, b) => /front|user|depan|selfie/i.test(b.label) - /front|user|depan|selfie/i.test(a.label));
        for (const d of lain) { tutup(s); s = await minta({ deviceId: { exact: d.deviceId } }); if (g !== this.giliran) { tutup(s); return 'batal'; } if (this.hala(s) !== 'environment') break; }
      } catch { try { if (!s.active) s = await minta({}); } catch (e) { return SEBAB[e.name] || 'sibuk'; } if (g !== this.giliran) { tutup(s); return 'batal'; } }
    }
    this.depan = this.hala(s) !== 'environment'; this.aliran = s; const t = s.getVideoTracks()[0];
    t.onended = () => { if (this.aliran === s) { this.aliran = null; this.dispatchEvent(new Event('terputus')); } }; // kamera diambil aplikasi lain, atau kebenaran ditarik balik
    this.video.srcObject = s; this.video.muted = true; this.video.playsInline = true; try { await this.video.play(); } catch { /* dimainkan apabila bingkai pertama tiba */ }
    if (g !== this.giliran) { tutup(s); return 'batal'; } return 'ok';
  }
  hala(s) { const t = s.getVideoTracks()[0], h = t.getSettings?.().facingMode; return h || (/back|rear|environment|belakang/i.test(t.label) ? 'environment' : 'user'); } // komputer riba tidak menyatakan arah: kamera tunggalnya menghadap pengguna

  tutup() { this.giliran++; const s = this.aliran; this.aliran = null; tutup(s); this.video.srcObject = null; }
}
