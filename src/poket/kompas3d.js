// Kompas poket 3D: badan tembaga, kaca, piring arah dan jarum. Semuanya dibina dengan kod apabila Pocket Qibla dibuka, dan dibuang apabila ditutup.
// Paksi tempatan: +Y keluar dari muka kompas, +Z ke atas kompas (arah atas skrin), +X ke KIRI skrin. Unit meter.
import * as THREE from 'three';

const J = .0345, D = Math.PI / 180;

function piring(huruf) {
  const N = 1024, k = document.createElement('canvas'); k.width = k.height = N; const g = k.getContext('2d'), c = N / 2, fon = '"Plus Jakarta Sans","Noto Sans Tamil","Noto Sans Arabic",sans-serif';
  const w = g.createRadialGradient(c, c * .9, 40, c, c, c); w.addColorStop(0, '#FBF9F3'); w.addColorStop(.75, '#F3EEE2'); w.addColorStop(1, '#E3DAC6'); g.fillStyle = w; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
  const cincin = (r, l, f) => { g.strokeStyle = f; g.lineWidth = l; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }; cincin(497, 5, '#B69A64'); cincin(286, 2.5, '#CDBB93');
  for (let a = 0; a < 360; a += 2.5) { const b = a % 90 === 0, s = a % 30 === 0, m = a % 10 === 0, p = b ? 62 : s ? 50 : m ? 36 : 20; g.save(); g.translate(c, c); g.rotate(a * D); g.strokeStyle = b ? '#242B29' : s || m ? '#5d5a4f' : '#a69c86'; g.lineWidth = b ? 9 : s ? 6 : m ? 4 : 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -484); g.lineTo(0, -484 + p); g.stroke(); g.restore(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (let a = 30; a < 360; a += 30) if (a % 90) { g.save(); g.translate(c, c); g.rotate(a * D); g.fillStyle = '#6c6a5f'; g.font = `600 40px ${fon}`; g.fillText(a, 0, -396); g.restore(); }
  huruf.forEach((h, i) => { g.save(); g.translate(c, c); g.rotate(i * 90 * D); g.fillStyle = i ? '#242B29' : '#A3523C'; g.font = `800 ${h.length > 1 ? 74 : 104}px ${fon}`; g.fillText(h, 0, -366); if (!i) { g.beginPath(); g.moveTo(0, -478); g.lineTo(-17, -430); g.lineTo(17, -430); g.fill(); } g.restore(); });
  // mawar angin nipis
  for (let i = 0; i < 8; i++) { g.save(); g.translate(c, c); g.rotate(i * 45 * D); const r = i % 2 ? 168 : 262; for (const [s, f] of [[1, '#DDD2BA'], [-1, '#EFE8D9']]) { g.fillStyle = f; g.beginPath(); g.moveTo(0, -r); g.lineTo(s * 30, -38); g.lineTo(0, 0); g.fill(); } g.restore(); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export class Kompas3D {
  constructor(huruf) {
    const K = this.akar = new THREE.Group(), L = (o) => new THREE.MeshStandardMaterial(o), tembaga = L({ color: '#c6a768', metalness: 1, roughness: .27 }), gelap = L({ color: '#8d744a', metalness: 1, roughness: .42 }), V = a => a.map(([x, y]) => new THREE.Vector2(x * J, y * J));
    const tambah = (geo, mat, p = K) => { const m = new THREE.Mesh(geo, mat); p.add(m); return m; };
    // badan, kemudian bezel bergerigi halus
    tambah(new THREE.LatheGeometry(V([[0, -.2], [.7, -.2], [.9, -.16], [1, -.04], [1.02, .08], [1, .12]]), 72), tembaga); tambah(new THREE.LatheGeometry(V([[1, .12], [1.045, .13], [1.06, .18], [1.055, .25], [1.02, .285], [.965, .29], [.945, .265], [.938, .2], [.935, .05]]), 72), tembaga);
    const gerigi = new THREE.CylinderGeometry(1.062 * J, 1.062 * J, .07 * J, 240, 1, true), p = gerigi.attributes.position; for (let i = 0; i < p.count; i++) { const s = 1 + .009 * (i % 2); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } gerigi.computeVertexNormals(); tambah(gerigi, gelap).position.y = .215 * J;
    // kepala dan gelang, seperti jam poket
    const kepala = tambah(new THREE.CylinderGeometry(.1 * J, .115 * J, .17 * J, 24), tembaga); kepala.rotation.x = Math.PI / 2; kepala.position.set(0, .1 * J, 1.13 * J); const gelang = tambah(new THREE.TorusGeometry(.17 * J, .03 * J, 12, 36), tembaga); gelang.rotation.x = Math.PI / 2; gelang.position.set(0, .1 * J, 1.36 * J);
    // piring berputar mengikut utara sebenar, dengan Kaabah kecil pada sudut kiblat
    this.piring = new THREE.Group(); this.piring.position.y = .06 * J; K.add(this.piring); const muka = tambah(new THREE.CircleGeometry(.935 * J, 72), L({ map: this.peta = piring(huruf), emissiveMap: this.peta, color: '#6b6760', emissive: '#fff6e6', emissiveIntensity: .74, roughness: .85, metalness: 0, envMapIntensity: .5 }), this.piring); muka.rotation.set(-Math.PI / 2, 0, Math.PI); muka.receiveShadow = true;
    const kb = this.kaabah = new THREE.Group(), hitam = L({ color: '#1b1d1f', roughness: .75 }), emas = L({ color: '#d9b25c', metalness: .9, roughness: .35 }); this.piring.add(kb); const kubus = new THREE.Group(); kubus.position.set(0, .075 * J, .735 * J); kb.add(kubus); tambah(new THREE.BoxGeometry(.15 * J, .15 * J, .15 * J), hitam, kubus); tambah(new THREE.BoxGeometry(.153 * J, .022 * J, .153 * J), emas, kubus).position.y = .035 * J; kubus.scale.setScalar(1.12); const plat = tambah(new THREE.CylinderGeometry(.155 * J, .165 * J, .03 * J, 36), emas, kb); plat.position.set(0, .012 * J, .735 * J); for (const s of [-1, 1]) { const j = tambah(new THREE.BoxGeometry(.153 * J, .004 * J, .016 * J), emas, kubus); j.position.set(0, .076 * J, s * .05 * J); }
    // jarum kiblat: hujung hijau sage ke Kaabah, ekor tembaga. Bayangnya jatuh pada piring
    this.jarum = new THREE.Group(); this.jarum.position.y = .125 * J; K.add(this.jarum); const wajik = (z0, z1, w) => { const s = new THREE.Shape(); s.moveTo(0, z1); s.lineTo(w, z0); s.lineTo(-w, z0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .012 * J, bevelEnabled: true, bevelThickness: .01 * J, bevelSize: .008 * J, bevelSegments: 2 }); g.rotateX(Math.PI / 2); return g; };
    const hujung = wajik(0, .6 * J, .085 * J), ekor = wajik(0, -.46 * J, .085 * J); tambah(hujung, L({ color: '#47614f', metalness: .15, roughness: .42, envMapIntensity: .6 }), this.jarum); tambah(ekor, L({ color: '#b8975a', metalness: .55, roughness: .38, envMapIntensity: .7 }), this.jarum);
    const bayang = new THREE.MeshBasicMaterial({ color: '#2b2416', transparent: true, opacity: .2, depthWrite: false }); this.bayang = new THREE.Group(); this.bayang.position.set(-.022 * J, .066 * J, -.03 * J); K.add(this.bayang); for (const g of [hujung, ekor]) tambah(g, bayang, this.bayang).scale.y = .02;
    const paksi = tambah(new THREE.SphereGeometry(.07 * J, 24, 14), tembaga); paksi.scale.y = .62; paksi.position.y = .14 * J;
    // tanda tetap di atas, dan cincin yang menyala lembut apabila sejajar
    const s = new THREE.Shape(); s.moveTo(0, .84 * J); s.lineTo(.06 * J, .945 * J); s.lineTo(-.06 * J, .945 * J); const tanda = new THREE.ShapeGeometry(s); tanda.rotateX(Math.PI / 2); this.tanda = tambah(tanda, new THREE.MeshBasicMaterial({ color: '#A3523C', side: THREE.DoubleSide })); this.tanda.position.y = .2 * J;
    this.cincin = tambah(new THREE.TorusGeometry(.925 * J, .022 * J, 10, 96), L({ color: '#8f7a52', metalness: .6, roughness: .4, emissive: '#7fd3a0', emissiveIntensity: 0 })); this.cincin.rotation.x = Math.PI / 2; this.cincin.position.y = .19 * J;
    // kaca: pantulan sahaja ditambah, jadi muka kompas kekal jelas
    const kaca = tambah(new THREE.SphereGeometry(2.3 * J, 48, 10, 0, Math.PI * 2, 0, Math.asin(.95 / 2.3)), L({ color: '#000000', roughness: .05, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: .3 })); kaca.position.y = .25 * J - 2.3 * J * Math.cos(Math.asin(.95 / 2.3)); kaca.renderOrder = 5;
    K.traverse(o => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.frustumCulled = false; } }); this.jejari = J; this.sejajar = 0; this.kilau = 0;
  }
  // semua sudut dalam darjah ikut jam. hala: arah atas telefon dari utara sebenar. kiblat: sudut kiblat dari utara sebenar
  tetap(hala, kiblat, sejajar, dt) {
    this.piring.rotation.y = hala * D; this.kaabah.rotation.y = -(kiblat ?? 0) * D; this.kaabah.visible = this.jarum.visible = this.bayang.visible = kiblat != null; this.jarum.rotation.y = this.bayang.rotation.y = (hala - (kiblat ?? 0)) * D;
    this.kilau += ((sejajar ? 1 : 0) - this.kilau) * Math.min(1, dt * 5); this.cincin.material.emissiveIntensity = this.kilau * .95; this.tanda.material.color.set('#A3523C').lerp(HIJAU, this.kilau);
  }
  buang() { this.akar.removeFromParent(); this.akar.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.peta.dispose(); }
}
const HIJAU = new THREE.Color('#3f8a63');
