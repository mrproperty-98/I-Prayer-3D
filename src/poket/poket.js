// Pocket Qibla: avatar mengeluarkan kompas dari poket, kamera mendekat, dan jarum mengikut sensor telefon.
// Gerakan solat tidak disentuh. Tangan turun dan naik dengan klip asal "turun_doa" dan "doa_duduk"; capaian ke poket ditambah di atasnya pada lengan kanan sahaja.
import * as THREE from 'three';
import { Kompas3D } from './kompas3d.js';
import { beza } from '../ibadah/kiblat.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = 180 / Math.PI, lembut = t => t * t * (3 - 2 * t), had = x => Math.min(1, Math.max(0, x)), ruas = (t, a, b) => lembut(had((t - a) / (b - a)));
const _a = V(), _b = V(), _c = V(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _r = new THREE.Quaternion(), _m = new THREE.Matrix4();
const JARI = ['Index', 'Middle', 'Ring', 'Little'], PERLU = ['Hips', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'RightUpperLeg', 'RightMiddleProximal', 'RightIndexProximal', 'RightLittleProximal'], BUKA = 4.1, TUTUP = 3.1;

export class Poket extends EventTarget {
  constructor({ pentas, avatar, pemain, lobi }) { super(); Object.assign(this, { p: pentas, avatar, pemain, lobi }); this.fasa = ''; this.ruang = { atas: 0, bawah: 0, kiri: 0, kanan: 0 }; this.simpan = new Map(); }
  get aktif() { return !!this.fasa; }
  get dekat() { return this.fasa === 'guna' || this.fasa === 'buka' && this.t > 3.2; } // latar hampir tidak kelihatan: pantulan lantai tidak perlu dilukis
  // rig mesti ada tulang dan klip yang diperlukan. Jika tidak, kompas muncul sendiri di hadapan avatar
  get bolehGerak() { const m = this.avatar.pemacu; return PERLU.every(t => m.tulang[t]) && ['turun_doa', 'doa_duduk'].every(k => m.klip.has(k)); }

  async buka(huruf, { segera = false } = {}) {
    if (this.fasa) return; await document.fonts?.ready; const K = this.kompas = new Kompas3D(huruf); K.akar.visible = false; this.p.babak.add(K.akar);
    const c = this.p.kamera; this.mula = { pos: c.position.clone(), lihat: V(c.position.x, c.position.y, 0), fov: c.fov }; this.gerak = this.bolehGerak && !segera; this.dekatAsal = c.near; c.near = .02;
    this.avatar.tambahan = this; this.fasa = 'buka'; this.t = segera ? BUKA : 0; this.peringkat = 0; if (this.gerak) this.pemain.klip('turun_doa', .15, 2.1);
    return new Promise(y => { this.siap = y; });
  }
  async tutup() {
    if (!this.fasa || this.fasa === 'tutup') return; this.fasa = 'tutup'; this.t = 0; this.peringkat = 0; if (this.gerak) this.pemain.klip('turun_doa', .15, 2.3); return new Promise(y => { this.siap = y; });
  }
  buang() { // tamat: semua dikembalikan kepada lobi
    this.pulih(); this.avatar.tambahan = null; this.kompas?.buang(); this.kompas = null; const c = this.p.kamera; c.near = this.dekatAsal; c.up.set(0, 1, 0); c.updateProjectionMatrix(); this.fasa = '';
  }

  // ---------- lengan dan jari: dipanggil oleh Avatar selepas klip dikira ----------
  pulih() { for (const [t, q] of this.simpan) t.quaternion.copy(q); this.simpan.clear(); }
  putarDunia(t, q) { if (!this.simpan.has(t)) this.simpan.set(t, t.quaternion.clone()); t.parent.getWorldQuaternion(_p); t.quaternion.premultiply(_r.copy(_p).invert().multiply(q).multiply(_p)); t.updateMatrixWorld(true); }
  guna() {
    if (!this.gerak) return; const T = this.avatar.pemacu.tulang, P = (n, v) => v.setFromMatrixPosition(T[n].matrixWorld), w = this.capai || 0, g = this.genggam || 0; this.avatar.akar.updateMatrixWorld(true);
    if (w > .001) { // dua tulang: siku dilipat mengikut hukum kosinus, kemudian lengan dihala ke poket
      const s = P('RightUpperArm', V()), e = P('RightLowerArm', V()), h = P('RightHand', V()), x = P('RightUpperLeg', V()), sasar = h.clone().lerp(this.avatar.pemacu.info.jantina === 'wanita' ? V(h.x * .62, h.y + .035, h.z - .045) : x.add(V(-.085, .2, -.015)), w), a = s.distanceTo(e), b = e.distanceTo(h), d = Math.min(a + b - .004, s.distanceTo(sasar));
      const paksi = _a.subVectors(s, e).cross(_b.subVectors(h, e)).normalize().clone(), kini = _a.subVectors(s, e).angleTo(_b.subVectors(h, e)), mahu = Math.acos(THREE.MathUtils.clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1)); this.putarDunia(T.RightLowerArm, _q.setFromAxisAngle(paksi, mahu - kini).clone());
      P('RightHand', h); this.putarDunia(T.RightUpperArm, _q.setFromUnitVectors(_a.subVectors(h, s).normalize(), _b.subVectors(sasar, s).normalize()).clone());
      P('RightHand', h); P('RightMiddleProximal', e); this.putarDunia(T.RightHand, _q.setFromUnitVectors(_a.subVectors(e, h).normalize(), _b.set(.42, -.62, .28).normalize()).slerp(new THREE.Quaternion(), 1 - w * .8).clone()); // jari masuk ke poket
    }
    if (g > .001) { // tapak tangan dibuka rata, jari melentur sedikit memegang tepi kompas
      const { sisi } = this.tapak(); if (w < .5) this.putarDunia(T.RightHand, _q.setFromAxisAngle(sisi, -.3 * g * (1 - w * 2)).clone());
      for (const j of JARI) for (const [r, s] of [['Proximal', .1], ['Intermediate', .34], ['Distal', .2]]) { const t = T['Right' + j + r]; if (t) this.putarDunia(t, _q.setFromAxisAngle(sisi, s * g).clone()); }
    }
  }
  // paksi tapak tangan kanan dari tulang: atas (ke jari), sisi, dan normal yang keluar dari tapak
  tapak() {
    const T = this.avatar.pemacu.tulang, P = n => V().setFromMatrixPosition(T[n].matrixWorld), h = P('RightHand'), m = P('RightMiddleProximal'), atas = m.clone().sub(h), panjang = atas.length(); atas.normalize();
    const sisi = P('RightIndexProximal').sub(P('RightLittleProximal')); sisi.addScaledVector(atas, -sisi.dot(atas)).normalize(); const normal = V().crossVectors(sisi, atas).normalize(); return { h, atas, sisi, normal, panjang };
  }

  // ---------- setiap bingkai. Pulangkan true jika kamera dipandu di sini ----------
  kemaskini(dt, bacaan) { // bacaan: { hala, kiblat, sejajar } dari antara muka
    if (!this.fasa) return false; this.t += dt; const t = this.t, K = this.kompas, buka = this.fasa === 'buka', tutup = this.fasa === 'tutup';
    if (this.gerak && buka) { if (this.peringkat < 1 && t > 2.05) { this.peringkat = 1; this.pemain.klip('doa_duduk', .2, 1.45); } this.capai = ruas(t, .75, 1.45) * (1 - ruas(t, 1.75, 2.45)); this.genggam = ruas(t, 1.5, 1.8); K.akar.visible = t > 1.6; } else if (this.gerak && tutup) { this.capai = ruas(t, .8, 1.35) * (1 - ruas(t, 1.55, 2.15)); this.genggam = 1 - ruas(t, 1.35, 1.65); K.akar.visible = t < 1.5; if (this.peringkat < 1 && t > 1.7) { this.peringkat = 1; this.pemain.klip('doa_duduk', .25, 1.5); } } else if (!this.gerak) { this.capai = this.genggam = 0; K.akar.visible = !tutup || t < .5; }
    this.letak(); this.diam = this.fasa === 'guna' && Math.abs(beza((bacaan.hala ?? 0) - (this.hala ?? 0))) < .04; this.hala = bacaan.hala; K.tetap(bacaan.hala ?? 0, bacaan.kiblat, bacaan.sejajar, dt);
    this.kamera();
    if (buka && t >= BUKA) { this.fasa = 'guna'; this.siap?.(); this.dispatchEvent(new Event('sedia')); } else if (tutup && t >= (this.gerak ? TUTUP : .9)) { this.buang(); this.siap?.(); return false; }
    return true;
  }
  letak() { // kompas di atas tapak tangan, atau terapung di hadapan avatar jika rig tidak menyokong
    const K = this.kompas.akar; if (this.gerak) { const { h, atas, sisi, normal, panjang } = this.tapak(); const x = V().crossVectors(normal, atas); _m.makeBasis(x, normal, atas); K.quaternion.setFromRotationMatrix(_m); K.position.copy(h).addScaledVector(atas, panjang * .78).addScaledVector(normal, .031); } else { const y = this.fasa === 'tutup' ? 1 - ruas(this.t, 0, .5) : ruas(this.t, 0, .7); K.position.set(-.05, .5 + .14 * y, .56); K.quaternion.setFromEuler(new THREE.Euler(-.75, 0, 0)); K.scale.setScalar(Math.max(.001, y)); }
  }
  kamera() {
    const c = this.p.kamera, K = this.kompas.akar, tutup = this.fasa === 'tutup', s = this.gerak, { lebar: w, tinggi: h } = this.p, r = this.ruang, W = w - r.kiri - r.kanan, H = h - r.atas - r.bawah;
    // pandangan dekat: tepat ke muka kompas, senget sedikit supaya bentuk 3D kelihatan
    const fov = 36, seM = h / 2 / Math.tan(fov / 2 / D), garis = Math.min(W * .80, H * .74, 430), jarak = .0345 * 2.3 * seM / garis, n = _a.set(0, 1, 0).applyQuaternion(K.quaternion), u = _b.set(0, 0, 1).applyQuaternion(K.quaternion), dekat = { pos: K.position.clone().addScaledVector(n, jarak * .965).addScaledVector(u, -jarak * .26), lihat: K.position.clone(), atas: u.clone(), fov, ox: w / 2 - (r.kiri + W / 2), oy: h / 2 - (r.atas + H / 2) };
    const q = this.lobi.gubahan(), jauh = { pos: V(q.x, this.lobi.mata, -q.d), lihat: V(q.x, this.lobi.mata, 0), fov: q.fov, ox: q.ox, oy: q.oy }, tegak = w < h;
    const tepi = { pos: V(tegak ? -1.5 : -1.35, .98, .62), lihat: V(-.02, .4, .26), fov: tegak ? 47 : 36, ox: dekat.ox, oy: dekat.oy }, antara = { pos: V(-.55, 1.22, -.35), lihat: V(-.12, .55, .4) };
    // laluan: lobi -> sisi kanan (nampak poket) -> atas bahu -> muka kompas, dan sebaliknya
    let A, B, k, lengkung = null; const t = this.t;
    if (this.fasa === 'guna') { A = B = dekat; k = 1; } else if (!s) { A = tutup ? dekat : jauh; B = tutup ? jauh : dekat; k = ruas(t, 0, tutup ? .9 : 1.5); } else if (tutup) { if (t < 1.35) { A = dekat; B = tepi; k = ruas(t, 0, 1.25); lengkung = antara; } else { A = tepi; B = jauh; k = ruas(t, 1.6, TUTUP); } } else if (t < 1.9) { A = jauh; B = tepi; k = ruas(t, 0, 1.3); } else { A = tepi; B = dekat; k = ruas(t, 1.9, BUKA); lengkung = antara; }
    const campur = (x, y, z) => lengkung ? x.clone().multiplyScalar((1 - k) ** 2).addScaledVector(z, 2 * k * (1 - k)).addScaledVector(y, k * k) : x.clone().lerp(y, k), nilai = (x, y) => x + (y - x) * k;
    c.position.copy(campur(A.pos, B.pos, lengkung?.pos)); if (A === jauh && B === tepi || A === tepi && B === jauh) { // melengkung di luar badan, bukan menembusinya
      const a1 = Math.atan2(A.pos.x, A.pos.z), a2 = Math.atan2(B.pos.x, B.pos.z), da = ((a2 - a1 + Math.PI * 3) % (Math.PI * 2)) - Math.PI, a = a1 + da * k, j = nilai(Math.hypot(A.pos.x, A.pos.z), Math.hypot(B.pos.x, B.pos.z)); c.position.set(Math.sin(a) * j, nilai(A.pos.y, B.pos.y), Math.cos(a) * j); }
    const rapat = A === dekat && B === dekat ? 1 : A === dekat ? 1 - had(k * 3) : B === dekat ? had((k - .62) / .38) : 0; c.near = .02 + (Math.max(.02, jarak - .13) - .02) * rapat; // kain di antara kamera dan kompas tidak melindungi
    c.up.set(0, 1, 0); if (A.atas || B.atas) c.up.lerp(dekat.atas, A === dekat && B === dekat ? 1 : A.atas ? 1 - k : k).normalize(); c.lookAt(campur(A.lihat, B.lihat, lengkung?.lihat)); this.lobi.pasang(nilai(A.fov, B.fov), nilai(A.ox, B.ox), nilai(A.oy, B.oy));
  }
}
