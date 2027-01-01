// Antara muka Pocket Qibla: lokasi, arah, jarak, status sensor, kalibrasi dan cara kamera. Kompas 3D sendiri dipandu oleh src/poket/poket.js.
import * as THREE from 'three';
import { el } from './lobi.js';
import { IKON } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { arah, jarak, sudutMagnet, beza, pusing, skrin, Kompas } from '../ibadah/kiblat.js';

const t = Bahasa.t, $ = id => document.getElementById(id), R = Math.PI / 180, TEPAT = 4;
export const MATA = { ms: ['U', 'T', 'S', 'B'], en: ['N', 'E', 'S', 'W'], zh: ['北', '东', '南', '西'], ta: ['வ', 'கி', 'தெ', 'மே'], ar: ['ش', 'ق', 'ج', 'غ'] };
const ANGIN = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
const STATUS = { mula: ['Menyediakan sensor', 'k'], kalibrasi: ['Kalibrasi', 'k'], sedia: ['Sensor sedia', 'y'], rendah: ['Ketepatan rendah', 'r'], ditolak: ['Sensor belum dibenarkan', 'x'], relatif: ['Sensor terhad', 'x'], tiada: ['Sensor tiada', 'x'] };
const LOKASI = { ditolak: 'Lokasi tak dibenarkan. Benarkan lokasi dalam tetapan pelayar, kemudian cuba lagi.', tiada: 'Lokasi tak dapat dicari. Hidupkan GPS telefon, kemudian cuba lagi.', lambat: 'GPS terlalu lama. Cuba di tempat yang lebih terbuka.' };
const tulis = (e, s) => { if (e && e.textContent !== s) e.textContent = s; };

export class PanelPoket {
  constructor({ lokasi, waktu, panelWaktu, poket, pentas, aksi }) { // aksi: { keluar() }
    Object.assign(this, { lokasi, waktu, panelWaktu, poket, pentas, aksi }); this.buka = this.sejajar = this.kamera = false; this.hala = null; this.getar = this.teksPada = 0;
    lokasi.addEventListener('ubah', () => this.kira()); waktu.addEventListener('ubah', () => this.kira()); Bahasa.apabila(() => this.buka && this.bina());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.tutupKamera(); }); addEventListener('resize', () => this.buka && this.ruang());
    $('poket').addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (this.kamera) this.tutupKamera(); else if (!$('pKalibrasi').hidden) this.kalibrasi(false); else if (!$('pTempatLain').hidden) this.tukarLokasi(false); else this.aksi.keluar(); });
  }
  // mesti dipanggil dari satu tekanan butang, supaya iPhone boleh meminta kebenaran sensor
  papar() { this.buka = true; this.hala = null; this.sejajar = false; Kompas.minta(); this.bina(); $('poket').hidden = false; document.body.classList.add('diPoket'); this.kira(); this.lokasi.mula(); this.ruang(); $('pKeluar').focus({ preventScroll: true }); }
  sorok() { this.tutupKamera(); this.buka = false; $('poket').hidden = true; document.body.classList.remove('diPoket'); Kompas.lepas(); this.lokasi.lupa(); }

  bina() {
    const nilai = (id, label) => el('div', {}, el('dt', { teks: t(label) }), el('dd', { id }));
    $('poket').replaceChildren(
      el('header', {}, el('button', { id: 'pKeluar', 'aria-label': t('Kembali ke lobi'), html: IKON.undur, klik: () => this.aksi.keluar() }), el('h1', { teks: t('Kompas Kiblat') }), el('button', { id: 'pStatus', klik: () => this.kalibrasi(true) }, el('i', { 'aria-hidden': 'true' }), el('span', { class: 'sr', teks: t('Status sensor') }), el('b'))),
      el('section', { id: 'pKad' }, el('div', { class: 'pArah', role: 'status' }, el('b', { id: 'pTajuk' }), el('p', { id: 'pNota' })), el('button', { class: 'lTuntut', id: 'pIzin', hidden: true, teks: t('Benarkan sensor'), klik: () => { Kompas.cubaSemula(); } }),
        el('dl', { class: 'pNilai' }, nilai('pKiblat', 'Arah kiblat'), nilai('pHala', 'Hala telefon'), nilai('pBeza', 'Beza'), nilai('pJarak', 'Jarak ke Kaabah')),
        el('div', { class: 'pTempat' }, el('p', { id: 'pLokasi', role: 'status' }), el('button', { class: 'wPaut', id: 'pCari', hidden: true, teks: t('Cuba lagi'), klik: () => this.lokasi.gunaGps() }), el('button', { class: 'wPaut', id: 'pTukar', teks: t('Tukar lokasi'), klik: () => this.tukarLokasi(true) })), el('div', { id: 'pZon', hidden: true }),
        el('div', { class: 'pButang' }, el('button', { id: 'pBetul', teks: t('Kalibrasi'), klik: () => this.kalibrasi(true) }), el('button', { id: 'pKamera', teks: t('Guna kamera'), klik: () => this.bukaKamera() }))),
      el('div', { id: 'pKalibrasi', class: 'pDialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pKTajuk', hidden: true }, el('div', {}, el('div', { class: 'pLapan', html: '<svg viewBox="0 0 240 120" aria-hidden="true"><path d="M120 60C150 15 215 15 215 60S150 105 120 60 25 15 25 60 90 105 120 60Z"/><g><rect x="-11" y="-20" width="22" height="40" rx="5"/><path d="M-3 15H3"/><animateMotion dur="3.6s" repeatCount="indefinite" path="M120 60C150 15 215 15 215 60S150 105 120 60 25 15 25 60 90 105 120 60Z"/></g></svg>' }),
        el('h2', { id: 'pKTajuk', teks: t('Kalibrasi kompas') }), el('p', { teks: t('Gerakkan telefon membentuk angka 8 beberapa kali, perlahan-lahan. Jauhkan daripada besi, magnet, kereta dan sarung telefon bermagnet.') }), el('p', { class: 'pKStatus', id: 'pKStatus', role: 'status' }),
        el('button', { class: 'lTuntut', id: 'pCubaSensor', teks: t('Cuba semula sensor'), klik: () => { Kompas.cubaSemula(); this.hala = null; } }), el('button', { class: 'wPaut', id: 'pSiap', teks: t('Siap'), klik: () => this.kalibrasi(false) }))),
      el('div', { id: 'pTempatLain', class: 'pDialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pTTajuk', hidden: true }));
    this.ruang(); this.teksPada = 0; if (this.buka) this.kira();
  }
  kalibrasi(b) { $('pKalibrasi').hidden = !b; $(b ? 'pCubaSensor' : 'pBetul').focus({ preventScroll: true }); }

  // tukar lokasi: GPS telefon, atau zon JAKIM (zon yang sama dipakai untuk waktu solat)
  tukarLokasi(b) {
    const d = $('pTempatLain'); d.hidden = !b; if (!b) { d.replaceChildren(); return $('pTukar').focus({ preventScroll: true }); }
    const s = this.panelWaktu.senaraiZon(), guna = el('button', { class: 'lTuntut pKedua', id: 'pGunaZon', teks: t('Guna zon ini'), klik: () => { const z = s.value; if (!z) return; this.tukarLokasi(false); if (z !== this.waktu.d.zon) this.waktu.tetap({ zon: z }); this.lokasi.gunaZon(); } }); s.id = 'pSenaraiZon'; guna.disabled = !s.value; s.onchange = () => { guna.disabled = !s.value; };
    d.replaceChildren(el('div', {}, el('h2', { id: 'pTTajuk', teks: t('Tukar lokasi') }), el('p', { teks: t('Arah kiblat dikira daripada tempat anda.') }), el('button', { class: 'lTuntut', id: 'pGunaGps', teks: t('Guna GPS telefon'), klik: () => { this.tukarLokasi(false); this.lokasi.gunaGps(); } }),
      el('label', { class: 'lMedan' }, el('b', { teks: t('Atau pilih zon JAKIM (Malaysia)') }), s), guna, el('p', { class: 'pKecil', teks: t('Zon ini juga dipakai untuk waktu solat.') }), el('button', { class: 'wPaut', id: 'pTBatal', teks: t('Batal'), klik: () => this.tukarLokasi(false) }))); $('pGunaGps').focus({ preventScroll: true });
  }

  // kawasan yang tidak dilindungi kad: kompas diletakkan di tengahnya
  ruang() { const h = $('poket').querySelector('header')?.getBoundingClientRect(), k = $('pKad')?.getBoundingClientRect(); if (!h || !k.width) return; const r = this.poket.ruang, kiri = k.left < 20; if (innerHeight > innerWidth) Object.assign(r, { atas: h.bottom, bawah: innerHeight - k.top, kiri: 0, kanan: 0 }); else Object.assign(r, { atas: 20, bawah: 0, kiri: kiri ? k.right : 0, kanan: kiri ? 0 : innerWidth - k.left }); }

  kira() {
    if (!this.buka) return; const p = this.titik = this.lokasi.titik, L = this.lokasi.keadaan, d = new Date(); this.kiblat = p ? arah(p.lat, p.lon) : null; this.magnet = p ? sudutMagnet(p.lat, p.lon, d.getFullYear() + d.getMonth() / 12) : 0; this.km = p ? jarak(p.lat, p.lon) : null;
    const nombor = (n, o) => new Intl.NumberFormat(Bahasa.kini === 'ar' ? 'en' : undefined, o).format(n); tulis($('pKiblat'), p ? `${Math.round(pusing(this.kiblat)) % 360}°` : '–'); tulis($('pJarak'), p ? `${nombor(this.km, { maximumFractionDigits: this.km < 20 ? 1 : 0 })} km` : '–');
    let n = ''; if (L === 'mencari') n = t('Mencari lokasi'); else if (p?.jenis === 'gps') { const lari = p.ralat ? Math.atan2(p.ralat / 1e3, Math.max(.01, this.km)) / R : 0, r = p.ralat === null ? '' : p.ralat < 1000 ? `± ${Math.round(p.ralat)} m` : `± ${nombor(p.ralat / 1e3, { maximumFractionDigits: 1 })} km`; n = lari > 2 ? t('Lokasi kurang tepat ({r}). Arah kiblat boleh lari {n}°.', { r, n: Math.round(lari) }) : p.ralat > 5000 ? t('Lokasi kurang tepat ({r}), tapi arah kiblat hampir sama.', { r }) : `${t('Lokasi semasa')} ${r}`; } else n = `${t(LOKASI[L] || '')}${p ? ` ${t('Arah ini anggaran dari zon {z}.', { z: this.waktu.namaTempat })}` : ''}`;
    tulis($('pLokasi'), n.trim()); $('pCari').hidden = !LOKASI[L];
    const z = $('pZon'), perlu = !p && !!LOKASI[L]; z.hidden = !perlu; $('pTukar').hidden = perlu; if (perlu && !z.firstChild) z.append(el('label', { class: 'lMedan' }, el('b', { teks: t('Atau pilih zon JAKIM (Malaysia)') }), this.panelWaktu.senaraiZon())); if (!perlu) z.replaceChildren(); this.teksPada = 0; this.ruang();
  }

  // dipanggil setiap bingkai. Pulangkan bacaan untuk kompas 3D
  kemaskini(dt, kini) {
    const S = Kompas.status, b = Kompas.halus(), ada = b !== null; if (ada) { const h = b + this.magnet; this.hala = this.hala === null ? h : this.hala + beza(h - this.hala) * (1 - Math.exp(-dt * 22)); } else this.hala = null;
    const d = ada && this.kiblat !== null ? beza(this.kiblat - this.hala) : null, y = d !== null && S !== 'kalibrasi' && Math.abs(d) <= TEPAT + (this.sejajar ? 2 : 0); if (y !== this.sejajar) { this.sejajar = y; this.teksPada = 0; if (y && kini - this.getar > 1500) { this.getar = kini; navigator.vibrate?.(35); } }
    if (kini - this.teksPada > 120) { this.teksPada = kini; this.teks(S, d); } this.d = d; return { hala: this.hala, kiblat: this.kiblat, sejajar: y };
  }
  teks(S, d) {
    const kosong = this.kiblat === null, n = Math.round(pusing(this.kiblat ?? 0)) % 360, [nama, warna] = STATUS[S], b = $('pStatus'); tulis(b.querySelector('b'), t(nama)); b.dataset.s = warna; $('poket').classList.toggle('sejajar', this.sejajar);
    let a, c = ''; const manual = t('Cari utara dengan peta atau kompas lain, kemudian pusing {n}° ikut arah jam (ke {a}).', { n, a: ANGIN[Math.round(n / 45) % 8] });
    if (kosong) { a = t(this.lokasi.keadaan === 'mencari' ? 'Mencari lokasi anda' : 'Lokasi diperlukan'); c = t('Arah kiblat dikira daripada tempat anda.'); } else if (S === 'ditolak') { a = t('Kiblat {n}° dari utara', { n }); c = `${t('Tekan Benarkan sensor untuk guna kompas telefon.')} ${manual}`; } else if (S === 'tiada' || S === 'relatif') { a = t('Kiblat {n}° dari utara', { n }); c = `${t(S === 'tiada' ? 'Telefon atau pelayar ini tak memberi bacaan kompas.' : 'Telefon ini hanya memberi arah relatif, tanpa utara.')} ${manual}`; } else if (d === null || S === 'kalibrasi') { a = t('Menyediakan kompas'); c = S === 'kalibrasi' ? t('Gerakkan telefon bentuk angka 8.') : ''; } else {
      a = this.sejajar ? t(S === 'rendah' ? 'Lebih kurang ke arah kiblat' : 'Anda menghadap kiblat') : t(d > 0 ? 'Pusing ke kanan {n}°' : 'Pusing ke kiri {n}°', { n: Math.abs(Math.round(d)) }); c = Kompas.gangguan ? t('Mungkin ada gangguan magnet berdekatan. Jauhkan telefon daripada besi dan magnet.') : S === 'rendah' ? t('Kompas kurang tepat. Gerakkan telefon bentuk angka 8.') : t(this.sejajar ? 'Kekalkan arah ini.' : 'Letak telefon rata, kemudian pusing badan.'); }
    tulis($('pTajuk'), a); tulis($('pNota'), c); tulis($('pHala'), this.hala === null ? '–' : `${Math.round(pusing(this.hala)) % 360}°`); tulis($('pBeza'), d === null ? '–' : `${Math.abs(Math.round(d))}°`); const iz = S !== 'ditolak'; if ($('pIzin').hidden !== iz) { $('pIzin').hidden = iz; this.ruang(); } $('pKamera').disabled = kosong || this.hala === null;
    const r = Kompas.ralat; tulis($('pKStatus'), `${t('Status sensor')}: ${t(nama)}${r !== null ? ` (± ${Math.round(r)}°)` : ''}`); if (this.tinggiKad !== $('pKad').offsetHeight) { this.tinggiKad = $('pKad').offsetHeight; this.ruang(); } if (this.kotak) { const u = this.kotak.querySelector('.kArah'); tulis(u.querySelector('b'), a); u.dataset.ke = d === null ? '' : this.sejajar ? 'y' : d > 0 ? 'r' : 'l'; }
  }

  // ---------- kamera: Kaabah dan anak panah di lantai, dilukis dengan renderer yang sama. Video tidak dirakam dan tidak dihantar ----------
  async bukaKamera() {
    const n = this.cuba = (this.cuba || 0) + 1; let a; try { a = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }); } catch { if (this.buka) { tulis($('pLokasi'), t('Kamera tak dapat dihidupkan di sini. Benarkan kamera dalam tetapan pelayar, atau guna kompas biasa.')); } return; }
    if (n !== this.cuba || !this.buka) return a.getTracks().forEach(x => x.stop()); this.aliran = a; const v = this.video = el('video', { playsinline: '', muted: '' }); v.muted = true; v.srcObject = a; await v.play().catch(() => {}); if (n !== this.cuba) return a.getTracks().forEach(x => x.stop());
    this.kotak = el('div', { class: 'kKamera', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('Cari kiblat dengan kamera') }, el('button', { class: 'kTutup', 'aria-label': t('Tutup kamera'), html: IKON.tutup, klik: () => this.tutupKamera() }), el('div', { class: 'kArah', role: 'status' }, el('i', { class: 'kiri', html: IKON.undur }), el('b'), el('i', { class: 'kanan', html: IKON.maju }))); $('poket').append(this.kotak); this.kotak.querySelector('button').focus({ preventScroll: true }); this.binaBabak(); this.kamera = true; this.teksPada = 0;
  }
  tutupKamera() {
    this.cuba = (this.cuba || 0) + 1; if (!this.kamera) return; this.kamera = false; this.aliran.getTracks().forEach(x => x.stop()); this.video.srcObject = null; this.kotak.remove(); this.G.s.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } } }); this.G.v.dispose(); this.aliran = this.kotak = this.G = this.video = null; $('pKamera')?.focus({ preventScroll: true });
  }
  binaBabak() {
    const T = THREE, s = new T.Scene(), c = new T.PerspectiveCamera(60, 1, .05, 60), v = new T.VideoTexture(this.video); v.colorSpace = T.SRGBColorSpace; s.background = v; c.position.set(0, 1.45, 0); s.add(new T.HemisphereLight(0xffffff, 0x8b8f98, 2.6)); const l = new T.DirectionalLight(0xffffff, 1.6); l.position.set(2, 5, 3); s.add(l); const K = new T.Group(); s.add(K);
    const kain = pintu => { const v = document.createElement('canvas'); v.width = v.height = 512; const g = v.getContext('2d'); g.fillStyle = '#17191d'; g.fillRect(0, 0, 512, 512); const e = g.createLinearGradient(0, 118, 0, 178); e.addColorStop(0, '#f1cf73'); e.addColorStop(.5, '#d3a43a'); e.addColorStop(1, '#b8872a'); g.fillStyle = e; g.fillRect(0, 118, 512, 58); g.fillRect(0, 108, 512, 4); g.fillRect(0, 182, 512, 4);
      const wajik = (x, y, f) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = f; g.fillRect(-9, -9, 18, 18); g.restore(); }; for (let i = 0; i < 9; i++) wajik(28 + i * 57, 147, '#17191d'); for (let i = 0; i < 5; i++) wajik(60 + i * 98, 212, '#d3a43a');
      if (pintu) { g.fillStyle = '#a97a22'; g.fillRect(300, 262, 116, 214); g.fillStyle = '#e6bd55'; g.fillRect(308, 270, 100, 198); g.strokeStyle = '#a97a22'; g.lineWidth = 4; for (const [x, y] of [[318, 282], [364, 282], [318, 376], [364, 376]]) g.strokeRect(x, y, 34, 80); } const x = new T.CanvasTexture(v); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; return new T.MeshStandardMaterial({ map: x, roughness: .85 }); };
    const a = kain(false), atas = new T.MeshStandardMaterial({ color: '#2a2d33', roughness: .9 }), q = new T.Mesh(new T.BoxGeometry(1.02, 1.1, 1.02), [a, a, atas, atas, kain(true), a]); q.position.set(0, 1.72, -6.2); q.rotation.y = .5; K.add(q);
    const f = new T.Shape(), w = .3, h = .17, k = .085; f.moveTo(0, h + k); f.quadraticCurveTo(.03, h + k, .06, h + k - .025); f.lineTo(w - .02, .03 + k * .3); f.quadraticCurveTo(w + .05, -.03, w - .01, -.075); f.quadraticCurveTo(w - .05, -.1, w - .09, -.07); f.lineTo(0, h - k * .55); f.lineTo(-w + .09, -.07); f.quadraticCurveTo(-w + .05, -.1, -w + .01, -.075); f.quadraticCurveTo(-w - .05, -.03, -w + .02, .03 + k * .3); f.lineTo(-.06, h + k - .025); f.quadraticCurveTo(-.03, h + k, 0, h + k);
    const gm = new T.ExtrudeGeometry(f, { depth: .055, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 8 }), P = []; for (let i = 0; i < 6; i++) { const m = new T.Mesh(gm, [new T.MeshStandardMaterial({ color: '#ffffff', roughness: .5, transparent: true }), new T.MeshStandardMaterial({ color: '#7f8792', roughness: .7, transparent: true })]); m.rotation.x = -Math.PI / 2; m.position.set(0, .02, -1.55 - i * .68); K.add(m); P.push(m); }
    this.G = { s, c, v, K, P, q, m: new T.Matrix4(), Q: new T.Quaternion(), putih: new T.Color('#ffffff'), hijau: new T.Color('#7fd3a0'), lalu: performance.now() };
  }
  lukisKamera(kini) {
    const G = this.G, v = this.video, w = this.pentas.lebar, H = this.pentas.tinggi, dt = Math.min(.1, (kini - G.lalu) / 1e3); G.lalu = kini; this.kemaskini(dt, kini);
    // video memenuhi skrin tanpa herot; sisi panjang kamera belakang telefon lebih kurang 62 darjah, ditolak bahagian yang terpotong
    const vw = v.videoWidth || 9, vh = v.videoHeight || 16, s = Math.max(w / vw, H / vh), rx = w / (vw * s), ry = H / (vh * s); G.v.repeat.set(rx, ry); G.v.offset.set((1 - rx) / 2, (1 - ry) / 2); const pj = Math.tan(31 * R), tv = vh >= vw ? pj : pj * vh / vw; G.c.aspect = w / H; G.c.fov = 2 * Math.atan(tv * ry) / R; G.c.updateProjectionMatrix();
    const M = Kompas.matriks; G.K.visible = this.hala !== null && this.kiblat !== null && !!M; if (G.K.visible) {
      const a = skrin(), x = Math.sin(a), y = Math.cos(a), b = (Kompas.lari + this.magnet) * R, cb = Math.cos(b), sb = Math.sin(b), j = (i, p, l) => { const E = M[0] * i + M[1] * p + M[2] * l, N = M[3] * i + M[4] * p + M[5] * l; return new THREE.Vector3(E * cb + N * sb, M[6] * i + M[7] * p + M[8] * l, -(N * cb - E * sb)); };
      G.m.makeBasis(j(y, -x, 0), j(x, y, 0), j(0, 0, 1)); G.Q.setFromRotationMatrix(G.m); if (G.mula) G.c.quaternion.slerp(G.Q, .28); else { G.c.quaternion.copy(G.Q); G.mula = true; }
      G.K.rotation.y = -this.kiblat * R; const diam = matchMedia('(prefers-reduced-motion:reduce)').matches; G.q.position.y = 1.72 + (diam ? 0 : Math.sin(kini / 900) * .035);
      G.P.forEach((m, i) => { const g = diam ? 1 : .78 + .22 * Math.max(0, Math.sin(kini / 330 - i * .8)); m.material[0].opacity = g * (1 - i * .07); m.material[1].opacity = .9 - i * .08; m.material[0].color.lerp(this.sejajar ? G.hijau : G.putih, .12); });
    }
    this.pentas.r.render(G.s, G.c);
  }
}
