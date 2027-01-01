// Lobi: avatar berdoa menghadap Kaabah, dan peralihan lancar ke mod belajar solat.
// Tidak mengubah gerakan solat: avatar duduk berdoa dengan klip asal "doa_duduk", dan bangun dengan klip "bangun_awal".
import * as THREE from 'three';
import { KIBLAT, PENJURU } from '../teras/haram.js';

const MATA = 1.16, TINGGI_KAABAH = 13.1, TINGGI = 0.98, FOV = 34, D = 180 / Math.PI, lembut = t => t * t * (3 - 2 * t), _v = new THREE.Vector3();

export class Lobi extends EventTarget {
  constructor({ pentas, avatar, pemain, kamera, jemaah }) {
    super(); Object.assign(this, { p: pentas, avatar, pemain, kamera, jemaah }); this.aktif = false; this.gerak = null; this.masa = 0; this.seret = 0; this.ruang = { atas: 70, bawah: 190, kiri: 0, kanan: 0, pusat: 0, pusatBawah: 0, relBawah: 0, logo: 0 };
    let x0 = null, s0 = 0; const k = pentas.kanvas;
    k.addEventListener('pointerdown', e => { if (this.aktif && !this.gerak && !this.cuti) { x0 = e.clientX; s0 = this.seret; } });
    addEventListener('pointermove', e => { if (x0 !== null) { this.seretKe = THREE.MathUtils.clamp(s0 + (e.clientX - x0) / pentas.lebar * 3.2, -1, 1); this.sentuh = true; } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { x0 = null; this.seretKe = 0; });
    this.seretKe = 0;
  }

  // ---------- kamera: aras mata dan tidak menunduk, supaya Kaabah dan menara tegak lurus ----------
  gubahan() {
    const { lebar: w, tinggi: h } = this.p, r = this.ruang, kunci = [w, h, r.atas, r.bawah, r.kiri, r.kanan, r.pusat, r.pusatBawah, r.relBawah].join(); if (this.kunci === kunci) return this.q; this.kunci = kunci;
    // kecilkan sedikit demi sedikit sehingga Kaabah bebas daripada plat waktu solat dan rel sisi
    for (let s = 1; ; s -= .04) { const q = this.susun(s); if (q.bebas || s < .7) return (this.q = q); }
  }
  susun(s) {
    const { lebar: w, tinggi: h } = this.p, r = this.ruang, tegak = w < h, kiri = tegak ? 0 : r.kiri, W = w - kiri - (tegak ? 0 : r.kanan), H = h - r.atas - r.bawah;
    // jarak dekat membuat Kaabah kecil sedikit berbanding avatar, jadi keseluruhan Kaabah muat dalam skrin
    const d = tegak ? 3.05 : 3.1, jarak = d + KIBLAT.z, muat = (h - r.bawah) * .965 / (MATA / d + 11.7 / (jarak - 7.4)) * TINGGI / d;
    const A = s * (tegak ? Math.min(H * .345, w * .50, 400) : Math.min(H * .60, muat, 430)), f = A * d / TINGGI, beza = f * (1 / d - 1 / jarak);
    // Kaabah di tengah ruang antara navigasi, avatar sedikit ke kanan supaya tidak melindunginya
    const x = THREE.MathUtils.clamp((tegak ? w * .25 : Math.min(W * .30, A * .95)) / beza, .5, 1.75), xa = f * x / d, xk = f * x / jarak, tepi = PENJURU.map(([px, pz]) => f * (x - px) / (pz + d)), k0 = Math.min(...tepi), k1 = Math.max(...tepi), y = h - r.bawah - A * .05 - f * MATA / d;
    let tengah = kiri + W / 2 - (tegak ? xk + w * .045 : xk * .62 + xa * .38), bebas = true;
    if (tegak) {
      const atas = y - f * (TINGGI_KAABAH - MATA) / (Math.min(...PENJURU.map(p => p[1])) + d); // puncak penjuru terdekat
      if (atas < r.relBawah + 4) { tengah = THREE.MathUtils.clamp(tengah, Math.min(r.kiri + 4 - k0, w - r.kanan - 4 - k1), Math.max(r.kiri + 4 - k0, w - r.kanan - 4 - k1)); bebas = k1 - k0 <= w - r.kiri - r.kanan - 7; }
      bebas &&= atas > r.pusatBawah + 6;
    } else if (r.pusat) { tengah -= Math.max(0, Math.min(tengah + k1 + 12 - r.pusat, tengah + k0 - r.kiri - 10)); bebas = tengah + k1 < r.pusat - 3; } // melintang: Kaabah di sebelah kiri plat
    // bulan di ruang langit yang kosong: di bawah plat (tegak), atau antara logo dan Kaabah (melintang)
    const atasK = y - f * (TINGGI_KAABAH - MATA) / (Math.min(...PENJURU.map(p => p[1])) + d), sx = tegak ? w * .60 : (Math.max(r.kiri, r.logo) + tengah + k0) / 2, sy = tegak ? (r.pusatBawah + atasK) / 2 : Math.max(30, h * .055);
    return { x, d, fov: 2 * Math.atan(h / 2 / f) * D, ox: w / 2 - tengah, oy: h / 2 - y, f, bebas, bulan: [(tengah - sx) / f, (y - sy) / f, 1] };
  }
  get mata() { return MATA; }
  pasang(fov, ox, oy) { const c = this.p.kamera; c.fov = fov; c.setViewOffset(this.p.lebar, this.p.tinggi, ox, oy, this.p.lebar, this.p.tinggi); }

  pose(segera) { // duduk menadah doa, kekal di hujung klip
    const p = this.pemain; p.modSolat = true; p.bekuSolat = false; this.avatar.nafas = 1; const g = this.giliran = (this.giliran || 0) + 1;
    if (segera) { this.avatar.pemacu.adun.stopAllAction(); p.aksi = null; p.klip('doa_duduk'); p.aksi.time = p.aksi.getClip().duration * .999; return; }
    if (this.avatar.titik('Head').y > 1.25) p.klip('turun_duduk', .5, 1.9).then(() => g === this.giliran && this.aktif && p.klip('doa_duduk', .6)); else p.klip('doa_duduk', .7);
  }

  masuk({ segera = false } = {}) {
    const c = this.p.kamera; this.kamera.lepas = true; this.kamera.o.enabled = false; this.aktif = true; this.jemaah.papar(true);
    this.pose(segera || !this.pemain.aksi);
    if (segera) this.gerak = null; else {
      const t = this.kamera.o.target, v = _v.copy(c.position).sub(this.avatar.titik('Hips').setY(0));
      this.gerak = { t: 0, masa: 1.7, ke: 'lobi', sudut: Math.atan2(v.x, v.z), r: Math.hypot(v.x, v.z), y: v.y, lihat: t.clone(), fov: c.fov, ox: c.view?.offsetX || 0, oy: c.view?.offsetY || 0 };
    }
    this.dispatchEvent(new Event('masuk'));
  }

  // jemaah pudar, animasi latar berhenti, kamera ke avatar, tangan turun, kemudian antara muka solat dibuka
  // bangun = false: terus duduk untuk wirid
  async keluar(sudut, { bangun = true } = {}) {
    if (!this.aktif || this.gerak) return false;
    const c = this.p.kamera, k = this.kamera; this.jemaah.papar(!bangun); this.avatar.nafas = 0; this.aktif = false; this.giliran++;
    k.o.target.set(c.position.x, c.position.y, 0); this.gerak = { t: 0, masa: 1.5, ke: 'solat', fov: c.fov, ox: c.view.offsetX, oy: c.view.offsetY }; k.ke({ ...sudut, fokus: 'badan' });
    const tamat = new Promise(y => { this.gerak.siap = y; });
    await Promise.all([bangun && this.pemain.klip('bangun_awal', .6, 1.7), tamat]); if (bangun) this.pemain.modSolat = false; this.pemain.janji = null; k.o.enabled = true;
    this.dispatchEvent(new Event('keluar')); return true;
  }

  // pulangkan true jika lobi memandu kamera pada bingkai ini
  kemaskini(dt) {
    const c = this.p.kamera, g = this.gerak; this.masa += dt;
    if (g?.ke === 'solat') { // medan pandang dan anjakan kembali kepada tetapan mod belajar
      g.t = Math.min(1, g.t + dt / g.masa); const u = lembut(g.t), [ox, oy] = this.kamera.anjakan(); this.kamera.kemaskini(dt); this.pasang(g.fov + (FOV - g.fov) * u, g.ox + (ox - g.ox) * u, g.oy + (oy - g.oy) * u);
      if (g.t >= 1) { this.gerak = null; this.kamera.lepas = false; this.kamera.anjak(); g.siap(); } return true;
    }
    if (!this.aktif) return false;
    this.seret += (this.seretKe - this.seret) * (1 - Math.exp(-dt * 4));
    const q = this.gubahan(); this.jemaah.haram.u.uBulan.value.fromArray(q.bulan).normalize(); const x = q.x * (1 + this.seret * .62) + Math.sin(this.masa * .16) * .035, y = MATA + Math.sin(this.masa * .11) * .012;
    if (g) {
      g.t = Math.min(1, g.t + dt / g.masa); const u = lembut(g.t), s1 = Math.atan2(x, -q.d), r1 = Math.hypot(x, q.d), d = ((s1 - g.sudut + Math.PI * 3) % (Math.PI * 2)) - Math.PI, s = g.sudut + d * u, r = g.r + (r1 - g.r) * u;
      c.position.set(Math.sin(s) * r, g.y + (y - g.y) * u, Math.cos(s) * r); c.lookAt(_v.copy(g.lihat).lerp(new THREE.Vector3(x, y, 0), u)); this.pasang(g.fov + (q.fov - g.fov) * u, g.ox + (q.ox - g.ox) * u, g.oy + (q.oy - g.oy) * u);
      if (g.t >= 1) this.gerak = null;
    } else { c.position.set(x, y, -q.d); c.lookAt(x, y, 0); this.pasang(q.fov, q.ox - this.seret * q.x * .62 * q.f / q.d * -.4, q.oy); }
    return true;
  }

  // lobi yang tenang tidak perlu 60 bingkai sesaat pada telefon
  get tenang() { return this.aktif && !this.gerak && Math.abs(this.seret) < .002 && !this.seretKe; }
}
