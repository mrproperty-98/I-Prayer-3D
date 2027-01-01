// Helaian kiblat: dail kompas, dan cara kamera dengan Kaabah serta anak panah di lantai. Kamera tidak dirakam dan tidak dihantar.
import { el } from './lobi.js';
import { IKON } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { arah, jarak, sudutMagnet, beza, pusing, skrin, Kompas } from '../ibadah/kiblat.js';

const t = Bahasa.t, $ = id => document.getElementById(id), R = Math.PI / 180, TEPAT = 4, MATA = { ms: ['U', 'T', 'S', 'B'], en: ['N', 'E', 'S', 'W'], zh: ['北', '东', '南', '西'], ta: ['வ', 'கி', 'தெ', 'மே'], ar: ['ش', 'ق', 'ج', 'غ'] };
const KUBUS = '<path d="M0-15 13-9 0-3-13-9Z" fill="#3b4048"/><path d="M-13-9 0-3V13L-13 6.5Z" fill="#15181d"/><path d="M13-9 0-3V13L13 6.5Z" fill="#23272e"/><path d="M-13-5 0 1.2V4.4L-13-1.8Z" fill="#d9b866"/><path d="M13-5 0 1.2V4.4L13-1.8Z" fill="#b69a64"/><path d="M4 5.2 8 3.3V8.9L4 10.9Z" fill="#d9b866"/>';
const tulis = (e, s) => { if (e && e.textContent !== s) e.textContent = s; };

export class PanelKiblat {
  constructor({ waktu, panelWaktu }) { Object.assign(this, { waktu, panelWaktu }); this.hidup = this.tepat = this.kamera = false; this.putar = null; this.getar = 0; this.bingkai = this.bingkai.bind(this); waktu.addEventListener('ubah', () => this.hidup && this.panel.isi()); document.addEventListener('visibilitychange', () => { if (document.hidden && this.kamera) this.tutupKamera(); }); }
  sambung(panel) { this.panel = panel; }

  // dipanggil terus daripada tekanan butang, supaya iPhone boleh meminta kebenaran kompas
  buka() { this.hidup = true; this.putar = null; this.mula = this.lalu = performance.now(); Kompas.minta(); cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame(this.bingkai); }
  tutup() { if (!this.hidup) return; this.hidup = this.tepat = false; cancelAnimationFrame(this.raf); this.tutupKamera(); Kompas.lepas(); }

  helaian() {
    const W = this.waktu, k = W.koordinat; if (!k || this.panelWaktu.tukar) { this.kiblat = null; return ['Kiblat', this.panelWaktu.pilihTempat('Arah kiblat dikira daripada tempat anda.')]; }
    const d = new Date(); this.kiblat = arah(...k); this.magnet = sudutMagnet(...k, d.getFullYear() + d.getMonth() / 12);
    const km = new Intl.NumberFormat(Bahasa.kini === 'ar' ? 'en' : undefined).format(Math.round(jarak(...k)));
    return ['Kiblat', [el('div', { class: 'kDail', html: this.dail() }), el('div', { class: 'kTeks', role: 'status' }, el('b', { id: 'kTajuk' }), el('p', { id: 'kNota' })),
      el('div', { class: 'lSeg kButang' }, el('button', { id: 'kIzin', hidden: true, 'data-f': 'izin', teks: t('Benarkan'), klik: () => { this.mula = performance.now(); Kompas.minta(); } }), el('button', { id: 'kKamera', class: 'lTuntut', 'data-f': 'kamera', teks: t('Cari kiblat dengan kamera'), klik: () => this.bukaKamera() })), el('p', { class: 'lKata', id: 'kSilap', role: 'alert', hidden: true }),
      el('div', { class: 'wTempat' }, el('div', {}, el('b', { dir: 'auto', teks: W.namaTempat }), el('small', { teks: `${t('Kiblat {n}° dari utara', { n: Math.round(this.kiblat) })} · ${km} km` })), el('button', { class: 'wPaut', 'data-f': 'tukar', teks: t('Tukar tempat'), klik: () => { this.panelWaktu.tukar = true; this.panel.isi(); } })),
      el('p', { class: 'lNota', teks: t('Letak telefon rata di tapak tangan, jauh daripada besi, magnet dan sarung telefon bermagnet.') }), el('p', { class: 'lNota', teks: t('Kompas telefon boleh lari beberapa darjah. Kalau ada masjid berdekatan, ikut kiblat masjid.') })]];
  }
  dail() {
    let g = ''; for (let i = 0; i < 72; i++) { const b = i % 18 === 0, s = i % 6 === 0; g += `<line x1="160" y1="${b ? 42 : 44}" x2="160" y2="${b ? 58 : s ? 55 : 50}" class="${b ? 'a' : s ? 'b' : 'c'}" transform="rotate(${i * 5} 160 160)"/>`; }
    const m = (MATA[Bahasa.kini] || MATA.ms).map((x, i) => `<g transform="rotate(${i * 90} 160 160)"><text class="kMata${i ? '' : ' u'}" data-i="${i}" x="160" y="80">${x}</text></g>`).join('');
    return `<svg viewBox="0 -16 320 336" aria-hidden="true"><circle class="kLuar" cx="160" cy="160" r="122"/><circle class="kGaris" cx="160" cy="160" r="116"/><g id="kPutar">${g}${m}<g transform="rotate(${this.kiblat.toFixed(2)} 160 160)"><path class="kJarum" d="M160 74L169 160H151Z"/><path class="kEkor" d="M160 216L169 160H151Z"/><circle class="kBulat" cx="160" cy="26" r="25"/><g transform="translate(160 26)"><g id="kKaabah">${KUBUS}</g></g></g></g><circle class="kPusat" cx="160" cy="160" r="9"/><path class="kAtas" d="M160 -2L150 -15H170Z"/></svg>`;
  }

  ayat(d) { return Math.abs(d) <= TEPAT ? t('Anda menghadap kiblat') : t(d > 0 ? 'Pusing ke kanan {n}°' : 'Pusing ke kiri {n}°', { n: Math.abs(Math.round(d)) }); }
  bingkai(kini) {
    if (!this.hidup) return; this.raf = requestAnimationFrame(this.bingkai); if (this.kiblat == null) return;
    const dt = Math.min(.1, Math.max(.001, (kini - this.lalu) / 1e3)); this.lalu = kini; const baca = Kompas.baca(), ada = baca !== null;
    if (ada) { const h = baca + this.magnet; this.putar = this.putar === null ? h : this.putar + beza(h - this.putar) * (1 - Math.exp(-dt * (this.kamera ? 11 : 8))); }
    const h = this.putar ?? 0, d = beza(this.kiblat - h), lama = kini - this.mula > 2500, y = ada && Math.abs(d) <= TEPAT + (this.tepat ? 2 : 0);
    if (y !== this.tepat) { this.tepat = y; if (y && kini - this.getar > 1500) { this.getar = kini; navigator.vibrate?.(35); } }
    const teks = ada ? y ? t('Anda menghadap kiblat') : this.ayat(d) : Kompas.ditolak ? t('Kompas belum dibenarkan') : lama ? t('Kiblat {n}° dari utara', { n: Math.round(this.kiblat) }) : t('Menyediakan kompas');
    if (this.kamera) return this.lukisKamera(h, d, ada, kini, ada || !lama ? teks : t('Sensor kompas tak dapat dibaca'));
    const p = $('kPutar'); if (!p) return; p.setAttribute('transform', `rotate(${(-h).toFixed(2)} 160 160)`); p.closest('.kDail').classList.toggle('tepat', y);
    for (const e of p.querySelectorAll('.kMata')) e.setAttribute('transform', `rotate(${(h - e.dataset.i * 90).toFixed(2)} 160 74)`); $('kKaabah').setAttribute('transform', `rotate(${(h - this.kiblat).toFixed(2)})`);
    tulis($('kTajuk'), teks); tulis($('kNota'), ada ? y ? t('Kekalkan arah ini.') : t(Kompas.kurangTepat ? 'Kompas kurang tepat. Gerakkan telefon bentuk angka 8.' : 'Letak telefon rata, kemudian pusing badan.') : Kompas.ditolak ? t('Tekan Benarkan untuk guna kompas telefon.') : lama ? t('Sensor kompas tak dapat dibaca di sini. Dail ini kekal dengan utara di atas.') : '');
    $('kIzin').hidden = !Kompas.ditolak; $('kKamera').hidden = !ada && (lama || Kompas.ditolak);
  }

  // ---------- kamera ----------
  async bukaKamera() {
    const s = $('kSilap'), n = this.cuba = (this.cuba || 0) + 1; s.hidden = true; let a;
    try { a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); } catch { const q = $('kSilap'); if (q) { q.textContent = t('Kamera tak dapat dihidupkan di sini. Benarkan kamera dalam tetapan pelayar, atau guna kompas biasa.'); q.hidden = false; } return; }
    if (n !== this.cuba || !this.hidup) return a.getTracks().forEach(x => x.stop());
    this.aliran = a; const k = this.kotak = el('div', { class: 'kKamera', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('Cari kiblat dengan kamera'), 'data-siap': '' }, el('video', { playsinline: '', muted: '', autoplay: '' }), el('canvas'), el('button', { class: 'kTutup', 'aria-label': t('Tutup kamera'), html: IKON.tutup, klik: () => this.tutupKamera() }), el('div', { class: 'kArah', role: 'status' }, el('i', { class: 'kiri', html: IKON.undur }), el('b'), el('i', { class: 'kanan', html: IKON.maju })));
    k.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); this.tutupKamera(); } }; document.body.append(k); const v = k.querySelector('video'); v.muted = true; v.srcObject = a; v.play().catch(() => {}); this.kamera = true; k.querySelector('button').focus({ preventScroll: true });
    try { this.kunci = await navigator.wakeLock?.request('screen'); } catch { /* tidak disokong */ }
    const T = await import('three'); if (this.kotak === k) this.bina(T, k.querySelector('canvas'));
  }
  tutupKamera() { this.cuba = (this.cuba || 0) + 1; if (!this.kamera) return; this.kamera = false; this.aliran?.getTracks().forEach(x => x.stop()); this.kunci?.release?.(); this.kotak.remove(); if (this.G) { this.G.r.dispose(); this.G.r.forceContextLoss(); } this.aliran = this.kunci = this.kotak = this.G = null; $('kKamera')?.focus({ preventScroll: true }); }
  bina(T, kanvas) {
    const r = new T.WebGLRenderer({ canvas: kanvas, alpha: true, antialias: true }), s = new T.Scene(), c = new T.PerspectiveCamera(60, 1, .05, 60); c.position.set(0, 1.45, 0);
    s.add(new T.HemisphereLight(0xffffff, 0x8b8f98, 3)); const l = new T.DirectionalLight(0xffffff, 1.8); l.position.set(2, 5, 3); s.add(l); const K = new T.Group(); s.add(K);
    const kain = pintu => { const v = document.createElement('canvas'); v.width = v.height = 512; const g = v.getContext('2d'); g.fillStyle = '#17191d'; g.fillRect(0, 0, 512, 512); const e = g.createLinearGradient(0, 118, 0, 178); e.addColorStop(0, '#f1cf73'); e.addColorStop(.5, '#d3a43a'); e.addColorStop(1, '#b8872a'); g.fillStyle = e; g.fillRect(0, 118, 512, 58); g.fillRect(0, 108, 512, 4); g.fillRect(0, 182, 512, 4);
      const wajik = (x, y, f) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = f; g.fillRect(-9, -9, 18, 18); g.restore(); }; for (let i = 0; i < 9; i++) wajik(28 + i * 57, 147, '#17191d'); for (let i = 0; i < 5; i++) wajik(60 + i * 98, 212, '#d3a43a');
      if (pintu) { g.fillStyle = '#a97a22'; g.fillRect(300, 262, 116, 214); g.fillStyle = '#e6bd55'; g.fillRect(308, 270, 100, 198); g.strokeStyle = '#a97a22'; g.lineWidth = 4; for (const [x, y] of [[318, 282], [364, 282], [318, 376], [364, 376]]) g.strokeRect(x, y, 34, 80); } const x = new T.CanvasTexture(v); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return new T.MeshStandardMaterial({ map: x, roughness: .85 }); };
    const a = kain(false), atas = new T.MeshStandardMaterial({ color: '#2a2d33', roughness: .9 }), q = new T.Mesh(new T.BoxGeometry(1.02, 1.1, 1.02), [a, a, atas, atas, kain(true), a]); q.position.set(0, 1.72, -6.2); q.rotation.y = .5; K.add(q);
    const f = new T.Shape(), w = .3, h = .17, k = .085; f.moveTo(0, h + k); f.quadraticCurveTo(.03, h + k, .06, h + k - .025); f.lineTo(w - .02, .03 + k * .3); f.quadraticCurveTo(w + .05, -.03, w - .01, -.075); f.quadraticCurveTo(w - .05, -.1, w - .09, -.07); f.lineTo(0, h - k * .55); f.lineTo(-w + .09, -.07); f.quadraticCurveTo(-w + .05, -.1, -w + .01, -.075); f.quadraticCurveTo(-w - .05, -.03, -w + .02, .03 + k * .3); f.lineTo(-.06, h + k - .025); f.quadraticCurveTo(-.03, h + k, 0, h + k);
    const gm = new T.ExtrudeGeometry(f, { depth: .055, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 8 }), P = [];
    for (let i = 0; i < 6; i++) { const m = new T.Mesh(gm, [new T.MeshStandardMaterial({ color: '#ffffff', roughness: .5, transparent: true }), new T.MeshStandardMaterial({ color: '#7f8792', roughness: .7, transparent: true })]); m.rotation.x = -Math.PI / 2; m.position.set(0, .02, -1.55 - i * .68); K.add(m); P.push(m); }
    this.G = { r, s, c, K, P, q, T, m: new T.Matrix4(), Q: new T.Quaternion(), putih: new T.Color('#ffffff'), hijau: new T.Color('#7fd3a0'), w: 0, h: 0 };
  }
  lukisKamera(h, d, ada, kini, teks) {
    const k = this.kotak, G = this.G, w = k.clientWidth, H = k.clientHeight, v = k.querySelector('video'), u = k.querySelector('.kArah'); tulis(u.querySelector('b'), teks); u.dataset.ke = !ada ? '' : this.tepat ? 'y' : d > 0 ? 'r' : 'l'; if (!G || !w) return;
    if (G.w !== w || G.h !== H) { G.w = w; G.h = H; G.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); G.r.setSize(w, H, false); G.c.aspect = w / H; }
    // sudut pandang: sisi panjang kamera belakang telefon lebih kurang 62 darjah, ditolak bahagian video yang terpotong
    const vw = v.videoWidth || 9, vh = v.videoHeight || 16, s = Math.max(w / vw, H / vh), pj = Math.tan(31 * R), tv = vh >= vw ? pj : pj * vh / vw; G.c.fov = 2 * Math.atan(tv * H / (vh * s)) / R; G.c.updateProjectionMatrix();
    const M = Kompas.matriks; G.K.visible = ada && !!M; if (G.K.visible) {
      const a = skrin(), x = Math.sin(a), y = Math.cos(a), b = (Kompas.lari + this.magnet) * R, cb = Math.cos(b), sb = Math.sin(b), j = (i, p, l) => { const E = M[0] * i + M[1] * p + M[2] * l, N = M[3] * i + M[4] * p + M[5] * l; return new G.T.Vector3(E * cb + N * sb, M[6] * i + M[7] * p + M[8] * l, -(N * cb - E * sb)); };
      G.m.makeBasis(j(y, -x, 0), j(x, y, 0), j(0, 0, 1)); G.Q.setFromRotationMatrix(G.m); if (G.mula) G.c.quaternion.slerp(G.Q, .28); else { G.c.quaternion.copy(G.Q); G.mula = true; }
      G.K.rotation.y = -this.kiblat * R; const diam = matchMedia('(prefers-reduced-motion:reduce)').matches; G.q.position.y = 1.72 + (diam ? 0 : Math.sin(kini / 900) * .035);
      G.P.forEach((m, i) => { const g = diam ? 1 : .78 + .22 * Math.max(0, Math.sin(kini / 330 - i * .8)); m.material[0].opacity = g * (1 - i * .07); m.material[1].opacity = .9 - i * .08; m.material[0].color.lerp(this.tepat ? G.hijau : G.putih, .12); });
    }
    G.r.render(G.s, G.c);
  }
}
export { pusing };
