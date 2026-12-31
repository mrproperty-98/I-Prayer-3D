// Pentas: renderer, lampu utama, bayang, dan penyesuaian prestasi automatik untuk telefon.
import * as THREE from 'three';

const MUTU = [ // dari paling tajam ke paling ringan
  { nisbah: 2, bayang: 2048 },
  { nisbah: 1.6, bayang: 1024 },
  { nisbah: 1.3, bayang: 1024 },
  { nisbah: 1, bayang: 512 },
  { nisbah: 0.8, bayang: 512 },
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
    this.purata = 16; this.tukar = 0; this.kunciMutu = false;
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

  // telefon perlahan: kurangkan ketajaman dahulu, bukan kelancaran
  ukur(ms, kini) {
    if (this.kunciMutu || ms > 200) return;
    this.purata += (ms - this.purata) * 0.05;
    if (kini - this.tukar < 2000) return;
    if (this.purata > 25 && this.mutu < MUTU.length - 1) { this.mutu++; this.tukar = kini; this.purata = 17; this.pasangMutu(); }
  }

  lukis() { this.r.render(this.babak, this.kamera); }
}
