// Pentas: renderer, lampu utama, bayang, dan penyesuaian prestasi automatik untuk telefon.
import * as THREE from 'three';

const MUTU = [ // dari paling tajam ke paling ringan. selang: bayang dikemas kini setiap berapa bingkai
  { nisbah: 2, bayang: 2048, selang: 1 },
  { nisbah: 1.5, bayang: 1024, selang: 2 },
  { nisbah: 1.25, bayang: 1024, selang: 2 },
  { nisbah: 1, bayang: 512, selang: 3 },
  { nisbah: 0.8, bayang: 512, selang: 4 },
];

export class Pentas {
  constructor(kanvas) {
    this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.kanvas = kanvas;
    this.babak = new THREE.Scene();
    this.kamera = new THREE.PerspectiveCamera(34, 1, 0.05, 120);

    // lampu utama avatar; masjid sendiri sudah dibakar cahayanya
    const l = this.lampu = new THREE.DirectionalLight(0xffffff, 1);
    l.castShadow = true;
    Object.assign(l.shadow.camera, { left: -1.35, right: 1.35, top: 1.7, bottom: -1.2, near: 0.5, far: 9 });
    l.shadow.normalBias = 0.018; l.shadow.bias = -0.0004; l.shadow.radius = 5;
    const isi = this.isi = new THREE.DirectionalLight(0xffffff, 0.3);
    this.babak.add(l, l.target, isi, isi.target);

    // bayang avatar jatuh pada lantai yang cahayanya sudah dibakar
    this.lantai = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.3, depthWrite: false }));
    this.lantai.rotation.x = -Math.PI / 2; this.lantai.position.y = 0.003;
    this.lantai.receiveShadow = true; this.lantai.renderOrder = 1;
    this.babak.add(this.lantai);

    this.mutu = matchMedia('(pointer:coarse)').matches ? 1 : 0;
    this.r.shadowMap.autoUpdate = false;
    this.kunciMutu = false; this.bil = 0;
    this.rentak = { sampel: [], hz: 60, langkau: 1, kira: 0, lewat: 0, jumlah: 0, lukisLalu: 0, fps: 60 };
    this.pasangMutu();
    new ResizeObserver(() => this.saiz()).observe(kanvas.parentElement);
    this.saiz();
  }

  pasangMutu() {
    const q = MUTU[this.mutu], s = this.lampu.shadow;
    this.nisbah = Math.min(devicePixelRatio || 1, q.nisbah);
    if (s.mapSize.x !== q.bayang) { s.mapSize.set(q.bayang, q.bayang); s.map?.dispose(); s.map = null; }
    this.saiz();
  }

  saiz() {
    const w = this.kanvas.clientWidth, h = this.kanvas.clientHeight;
    if (!w || !h) return;
    this.lebar = w; this.tinggi = h;
    this.r.setPixelRatio(this.nisbah);
    this.r.setSize(w, h, false);
    this.kamera.aspect = w / h;
    this.kamera.updateProjectionMatrix();
    this.selepasSaiz?.();
  }

  // Skrin 90/120/144 Hz: lukis pada pecahan tetap supaya jarak antara bingkai sentiasa sama.
  // 60 bingkai yang sekata nampak lebih licin daripada 144 yang tersekat-sekat.
  giliran(kini) {
    const q = this.rentak, d = kini - (this.kiniLalu ?? kini); this.kiniLalu = kini;
    if (d > 2 && d < 40 && q.sampel.length < 60) {
      q.sampel.push(d);
      if (q.sampel.length === 60) { const s = [...q.sampel].sort((a, b) => a - b); q.hz = Math.round(1000 / s[12]); q.langkau = Math.max(1, Math.round(q.hz / 66)); }
    }
    q.kira++;
    if (q.kira % q.langkau) return false;
    this.nilai(kini);
    return true;
  }

  // telefon perlahan: kurangkan ketajaman dan bayang dahulu, bukan kelancaran
  nilai(kini) {
    const q = this.rentak, d = kini - q.lukisLalu; q.lukisLalu = kini;
    if (d > 250 || q.sampel.length < 60) return;
    const sasar = 1000 / q.hz * q.langkau;
    q.jumlah++; q.masa = (q.masa || 0) + d; if (d > sasar + 500 / q.hz) q.lewat++;
    if (q.jumlah < 50) return;
    const lewat = q.lewat / q.jumlah; q.fps = Math.round(q.jumlah * 1000 / q.masa); q.nisbahLewat = lewat;
    q.jumlah = q.lewat = q.masa = 0;
    if (this.kunciMutu || lewat < 0.14) return;
    if (this.mutu < MUTU.length - 1) { this.mutu++; this.pasangMutu(); this.selepasMutu?.(this.mutu); } else if (q.hz / q.langkau > 45) q.langkau *= 2; // 30 bingkai sekata lebih baik daripada tersekat
  }

  lukis() {
    if (this.bil++ % MUTU[this.mutu].selang === 0) this.r.shadowMap.needsUpdate = true;
    this.r.render(this.babak, this.kamera);
  }
}
