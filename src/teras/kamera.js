// Kamera: pusing 360 darjah, zum, sudut pratetap, dan mengikut badan semasa bergerak.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const D = Math.PI / 180, _v = new THREE.Vector3(), _k = new THREE.Box3(), _c = new THREE.Vector3(), _s = new THREE.Vector3();
const lembut = t => t * t * (3 - 2 * t);

export class Kamera {
  constructor(pentas, avatar) {
    this.p = pentas; this.a = avatar; this.fokus = 'badan'; this.auto = null; this.ikutZum = true; this.fov = pentas.kamera.fov; this.lepas = false;
    const o = this.o = new OrbitControls(pentas.kamera, pentas.kanvas);
    Object.assign(o, { enableDamping: true, dampingFactor: 0.09, enablePan: false, minDistance: 0.32, maxDistance: 8.5, minPolarAngle: 4 * D, maxPolarAngle: 91 * D, rotateSpeed: 0.75, zoomSpeed: 0.9 });
    o.addEventListener('start', () => { this.auto = null; this.disentuh = true; this.selepasSentuh?.(); });
    this.pusat = new THREE.Vector3(0, 0.8, 0); this.sasarPusat = new THREE.Vector3(0, 0.8, 0); this.tepi = { kiri: 0, kanan: 0, atas: 0, bawah: 0 };
    pentas.selepasSaiz = () => this.anjak();
    pentas.kamera.position.set(1.2, 1.2, 4);
  }

  // ruang yang dilindungi panel: gambar dianjakkan supaya avatar sentiasa di tengah kawasan yang nampak
  ruang(t) { Object.assign(this.tepi, t); this.anjak(); }
  anjakan() { const t = this.tepi; return [(t.kanan - t.kiri) / 2, (t.bawah - t.atas) / 2]; }
  anjak() {
    const { lebar: w, tinggi: h, kamera: c } = this.p; if (!w || this.lepas) return; // lepas: lobi sedang memandu kamera
    c.fov = this.fov; c.setViewOffset(w, h, ...this.anjakan(), w, h);
  }

  bingkai(fokus = this.fokus) {
    const a = this.a, k = a.kotak(_k); k.getCenter(_c); k.getSize(_s);
    let c = _c.clone(), sh = _s.y / 2 + 0.1, sl = Math.max(_s.x, _s.z) / 2 + 0.1;
    if (fokus === 'kepala') { c = a.titik('Head').add(_v.set(0, 0.06, 0)); sh = 0.26; sl = 0.24; }
    if (fokus === 'tangan') { const x = a.titik('LeftMiddleProximal'), y = a.titik('RightMiddleProximal'); sl = x.distanceTo(y) / 2 + 0.17; sh = Math.min(0.3, sl); c = x.add(y).multiplyScalar(0.5); }
    if (fokus === 'jari') { c = a.titik('RightIndexIntermediate'); sh = 0.13; sl = 0.14; }
    if (fokus === 'kaki') { const x = a.titik('LeftFoot'), y = a.titik('RightFoot'); sl = x.distanceTo(y) / 2 + 0.24; sh = 0.24; c = x.add(y).multiplyScalar(0.5); c.y = 0.12; }
    const w = Math.max(80, this.p.lebar - this.tepi.kiri - this.tepi.kanan), h = Math.max(80, this.p.tinggi - this.tepi.atas - this.tepi.bawah), tan = Math.tan(this.fov * D / 2);
    const seM = this.p.tinggi / 2 / tan; // piksel bagi setiap meter pada jarak 1 m
    const jarak = Math.max(sh * 2 * seM / h, sl * 2 * seM / w) * 1.06 + (fokus === 'badan' ? 0.2 : 0);
    return { c, jarak: THREE.MathUtils.clamp(jarak, this.o.minDistance, this.o.maxDistance) };
  }

  ke({ az, el, fokus = 'badan', segera = false, s: lama = 1.5 }) {
    this.fokus = fokus; this.disentuh = false; this.a.lutsinar = fokus === 'kaki';
    _v.copy(this.p.kamera.position).sub(this.o.target); const s = new THREE.Spherical().setFromVector3(_v);
    const az0 = s.theta / D, e = ((az - az0 + 540) % 360) - 180;
    this.auto = { t: segera ? 1 : 0, az0, el0: 90 - s.phi / D, j0: s.radius, az1: az0 + e, el1: el, c0: this.o.target.clone(), s: lama };
  }

  kemaskini(dt) {
    const { c, jarak } = this.bingkai();
    this.sasarPusat.copy(c);
    const lj = 1 - Math.exp(-dt * 5);
    if (this.auto) {
      const a = this.auto; a.t = Math.min(1, a.t + dt / a.s); const u = lembut(a.t);
      this.jarak = a.jT = a.jT === undefined ? jarak : a.jT + (jarak - a.jT) * lj;
      const j = a.j0 + (this.jarak - a.j0) * u, az = (a.az0 + (a.az1 - a.az0) * u) * D, el = (a.el0 + (a.el1 - a.el0) * u) * D;
      a.cT = a.cT ? a.cT.lerp(c, lj) : c.clone();
      this.o.target.lerpVectors(a.c0, a.cT, u);
      this.p.kamera.position.set(Math.sin(az) * Math.cos(el) * j, Math.sin(el) * j, Math.cos(az) * Math.cos(el) * j).add(this.o.target);
      // selepas sampai, terus ikut badan sehingga pengguna menyentuh kamera
      if (a.t >= 1 && !a.kekal) a.kekal = true;
    } else {
      _v.copy(this.sasarPusat).sub(this.o.target).multiplyScalar(lj);
      this.o.target.add(_v); this.p.kamera.position.add(_v);
    }
    const p = this.p.kamera.position; p.y = Math.max(0.06, p.y);
    const r = Math.hypot(p.x, p.z), m = Math.max(Math.abs(p.x), Math.abs(p.z)); if (m > 11.5) { p.x *= 11.5 / m; p.z *= 11.5 / m; } void r;
    if (this.auto) this.p.kamera.lookAt(this.o.target); else this.o.update(dt);
  }

  zum(k) { this.auto = null; _v.copy(this.p.kamera.position).sub(this.o.target); const l = THREE.MathUtils.clamp(_v.length() * k, this.o.minDistance, this.o.maxDistance); this.p.kamera.position.copy(this.o.target).add(_v.setLength(l)); }
}
