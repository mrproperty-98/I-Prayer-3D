// Ketukan pada avatar utama. Sinar daripada kamera sedia ada diuji terhadap kapsul yang mengikut tulang avatar:
// jauh lebih murah daripada menguji setiap segi tiga kain, dan jemaah latar serta bangunan tidak pernah terlibat.
import * as THREE from 'three';

const BADAN = [['Hips', 'Chest', .19], ['Chest', 'Neck', .17], ['Neck', 'Head', .10], ['LeftUpperArm', 'LeftLowerArm', .085], ['RightUpperArm', 'RightLowerArm', .085], ['LeftLowerArm', 'LeftMiddleProximal', .07], ['RightLowerArm', 'RightMiddleProximal', .07],
  ['LeftUpperLeg', 'LeftLowerLeg', .12], ['RightUpperLeg', 'RightLowerLeg', .12], ['LeftLowerLeg', 'LeftFoot', .09], ['RightLowerLeg', 'RightFoot', .09]];
const JARAK = 10, MASA = 600; // piksel dan milisaat: lebih daripada ini ialah seretan atau tekan lama, bukan ketukan

export class Ketuk {
  // bila(): benar jika ketukan dibenarkan sekarang. apabila(): avatar diketuk
  constructor({ pentas, avatar, bila, apabila }) {
    Object.assign(this, { p: pentas, avatar, bila, apabila }); this.sinar = new THREE.Raycaster(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.n = new THREE.Vector2();
    this.henti = new AbortController(); const o = { signal: this.henti.signal, passive: true }, k = pentas.kanvas; let m = null, sah = false; const jari = new Set();
    k.addEventListener('pointerdown', e => { sah = false; jari.add(e.pointerId); m = jari.size === 1 && e.isPrimary && e.button === 0 && this.bila() && this.kena(e.clientX, e.clientY) ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }, o);
    addEventListener('pointermove', e => { if (m && e.pointerId === m.id && Math.hypot(e.clientX - m.x, e.clientY - m.y) > JARAK) m = null; }, o);
    addEventListener('pointerup', e => { jari.delete(e.pointerId); const q = m; m = null; sah = !!q && e.pointerId === q.id && e.target === k && e.timeStamp - q.t < MASA && Math.hypot(e.clientX - q.x, e.clientY - q.y) <= JARAK; }, o);
    // dibuka pada click, bukan pointerup: jika tidak, click susulan jatuh pada tirai menu dan terus menutupnya
    k.addEventListener('click', () => { const s = sah; sah = false; if (s && this.bila()) this.apabila(); }, o);
    addEventListener('pointercancel', e => { jari.delete(e.pointerId); m = null; }, o);
    // tetikus: penunjuk bertukar di atas avatar
    k.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') k.style.cursor = !e.buttons && this.bila() && this.kena(e.clientX, e.clientY) ? 'pointer' : ''; }, o);
  }

  kena(x, y) {
    const r = this.p.kanvas.getBoundingClientRect(), A = this.avatar; if (!A.pemacu) return false; this.sinar.setFromCamera(this.n.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2), this.p.kamera); const s = this.sinar.ray;
    for (const [i, j, jejari] of BADAN) if (s.distanceSqToSegment(A.titik(i, this.a), A.titik(j, this.b)) < jejari * jejari) return true;
    const h = A.titik('Head', this.a); h.y += .075; return s.distanceSqToPoint(h) < .0169; // kepala dan serban
  }

  // kedudukan dada avatar pada skrin, untuk butang papan kekunci
  skrin() { const r = this.p.kanvas.getBoundingClientRect(), v = this.avatar.titik('Chest', this.a).project(this.p.kamera); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
  buang() { this.henti.abort(); this.p.kanvas.style.cursor = ''; }
}
