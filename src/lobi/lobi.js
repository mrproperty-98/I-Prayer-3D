// Lobi: avatar berdoa menghadap Kaabah, dan peralihan lancar ke mod belajar solat.
// Tidak mengubah gerakan solat: avatar duduk berdoa dengan klip asal "doa_duduk", dan bangun dengan klip "bangun_awal".
import * as THREE from 'three';
import { KIBLAT, PENJURU } from '../teras/haram.js';

const MATA = .84, TINGGI_KAABAH = 13.1, TINGGI = 0.98, FOV = 34, D = 180 / Math.PI, lembut = t => t * t * (3 - 2 * t), _v = new THREE.Vector3();

export class Lobi extends EventTarget {
  constructor({ pentas, avatar, pemain, kamera, jemaah }) {
    super(); Object.assign(this, { p: pentas, avatar, pemain, kamera, jemaah }); this.aktif = false; this.gerak = null; this.masa = 0; this.seret = 0; this.ruang = { atas: 70, bawah: 190, kiri: 0, kanan: 0, relAtas: 0, relBawah: 0, pinggir: 14, atasMenu: 70, bawahMenu: 60 };
    let x0 = null, s0 = 0; const k = pentas.kanvas;
    k.addEventListener('pointerdown', e => { if (this.aktif && !this.gerak && !this.cuti) { x0 = e.clientX; s0 = this.seret; } });
    addEventListener('pointermove', e => { if (x0 !== null) { this.seretKe = THREE.MathUtils.clamp(s0 + (e.clientX - x0) / pentas.lebar * 3.2, -1, 1); this.sentuh = true; } });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { x0 = null; this.seretKe = 0; });
    this.seretKe = 0;
  }

  // ---------- kamera: aras mata dan tidak menunduk, supaya Kaabah dan menara tegak lurus ----------
  // menu avatar dibuka: gubah semula babak di ruang yang tinggal, dengan peralihan lancar. null = kembali
  menu(m, segera = false) { if (!m && !this.ruangMenu || JSON.stringify(m) === JSON.stringify(this.ruangMenu)) return; this.ruangMenu = m; const q = this.qKini; if (segera || !q || matchMedia('(prefers-reduced-motion:reduce)').matches) this.alih = null; else this.alih = { dari: q, t: 0 }; }
  gubahanKini(dt) { // gubahan sasaran, dicampur semasa menu dibuka atau ditutup
    const q = this.gubahan(), a = this.alih; if (!a) return (this.qKini = q); a.t = Math.min(1, a.t + dt / .45); const u = lembut(a.t), c = (x, y) => x + (y - x) * u, d = a.dari, f = c(d.f, q.f); if (a.t >= 1) this.alih = null;
    return (this.qKini = { ...q, x: c(d.x, q.x), d: c(d.d, q.d), f, fov: 2 * Math.atan(this.p.tinggi / 2 / f) * D, ox: c(d.ox, q.ox), oy: c(d.oy, q.oy), bulan: d.bulan.map((x, i) => c(x, q.bulan[i])) });
  }

  gubahan() {
    const { lebar: w, tinggi: h } = this.p, r = this.ruang, kunci = [JSON.stringify(this.ruangMenu), w, h, r.atas, r.bawah, r.kiri, r.kanan, r.relAtas, r.relBawah, r.alat].join(); if (this.kunci === kunci) return this.q; this.kunci = kunci;
    // kecilkan sedikit demi sedikit sehingga Kaabah bebas daripada plat waktu solat dan rel sisi
    for (let s = 1; ; s -= .04) { const q = this.susun(s); if (q.bebas || s < .6) return (this.q = q); }
  }
  susun(s) {
    const { lebar: w, tinggi: h } = this.p, m = this.ruangMenu, tegak = w < h, r = m ? { ...this.ruang, atas: this.ruang.atasMenu, relAtas: h, relBawah: 0, ...(tegak ? { bawah: m.bawah } : { bawah: this.ruang.bawahMenu }) } : this.ruang, kiri = m?.sisi === 'kiri' ? m.lebar : 0, W = w - (m?.lebar || 0), pusat = kiri + W / 2, H = h - r.atas - r.bawah;
    // avatar dan Kaabah sebaris di tengah. Jarak kamera menetapkan nisbah saiz Kaabah kepada avatar
    const d = r.rendah ? 2.02 : 2.35, // telefon melintang: kamera lebih rapat supaya avatar menonjol
       jarak = d + KIBLAT.z, A = s * (tegak ? Math.min(H * .60, w * .62, 430) : Math.min(H * (r.rendah ? .70 : .74), 400)), f = A * d / TINGGI, x = .06, xk = f * x / jarak;
    const tepi = PENJURU.map(([px, pz]) => f * (x - px) / (pz + d)), k0 = Math.min(...tepi), k1 = Math.max(...tepi), y = h - r.bawah - A * .04 - f * MATA / d, tengah = pusat - xk - (k0 + k1) / 2 * .35;
    const dekat = Math.min(...PENJURU.map(p => p[1])) + d, atasK = y - f * (TINGGI_KAABAH - MATA) / dekat, bawahK = y + f * MATA / dekat;
    let bebas = atasK > r.atas + 8; if (atasK < r.relBawah && bawahK > r.relAtas) bebas &&= tengah + k0 > r.kiri + 2 && tengah + k1 < w - r.kanan - 2;
    if (!m && r.alat && atasK < r.alat[2]) bebas &&= tengah + k1 < r.alat[0] - 6 || tengah + k0 > r.alat[1] + 6;
    // bulan di ruang langit yang kosong, di kanan atas Kaabah
    const sx = tegak ? w * .86 : kiri + W * (r.rendah ? .31 : .70), sy = tegak ? r.atas + Math.max(26, (Math.min(atasK, r.relAtas) - r.atas) * .36) : r.atas + 22;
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
    const q = this.gubahanKini(dt); this.jemaah.haram.sudutMenara(this.p.lebar < this.p.tinggi ? Math.atan(Math.max(.16, (this.p.lebar * .5 - this.ruang.pinggir) / q.f - .062)) : .52); this.jemaah.haram.u.uBulan.value.fromArray(q.bulan).normalize(); const x = q.x + this.seret * .95 + Math.sin(this.masa * .16) * .03, y = MATA + Math.sin(this.masa * .11) * .012;
    if (g) {
      g.t = Math.min(1, g.t + dt / g.masa); const u = lembut(g.t), s1 = Math.atan2(x, -q.d), r1 = Math.hypot(x, q.d), d = ((s1 - g.sudut + Math.PI * 3) % (Math.PI * 2)) - Math.PI, s = g.sudut + d * u, r = g.r + (r1 - g.r) * u;
      c.position.set(Math.sin(s) * r, g.y + (y - g.y) * u, Math.cos(s) * r); c.lookAt(_v.copy(g.lihat).lerp(new THREE.Vector3(x, y, 0), u)); this.pasang(g.fov + (q.fov - g.fov) * u, g.ox + (q.ox - g.ox) * u, g.oy + (q.oy - g.oy) * u);
      if (g.t >= 1) this.gerak = null;
    } else { c.position.set(x, y, -q.d); c.lookAt(x, y, 0); this.pasang(q.fov, q.ox + this.seret * .95 * q.f / q.d * .7, q.oy); }
    return true;
  }

  // lobi yang tenang tidak perlu 60 bingkai sesaat pada telefon
  get tenang() { return this.aktif && !this.gerak && !this.alih && Math.abs(this.seret) < .002 && !this.seretKe; }
}
