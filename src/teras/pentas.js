// Pentas: renderer, lampu utama, bayang, dan penyesuaian prestasi automatik untuk telefon.
import * as THREE from 'three';

const MUTU = [ // dari paling tajam ke paling ringan. selang: bayang dikemas kini setiap berapa bingkai. maks: had piksel supaya skrin besar tidak membebankan laptop
  { nisbah: 2, bayang: 2048, selang: 1, maks: 2.8e6 },
  { nisbah: 1.5, bayang: 1024, selang: 2, maks: 1.9e6 },
  { nisbah: 1.25, bayang: 1024, selang: 2, maks: 1.25e6 },
  { nisbah: 1, bayang: 512, selang: 3, maks: 0.8e6 },
  { nisbah: 0.8, bayang: 512, selang: 4, maks: 0.45e6 },
];

// kad grafik apa? Laptop biasa berkongsi grafik dengan pemproses, jadi mula pada mutu yang sesuai, bukan yang tertinggi
function kadGrafik() {
  let n = '';
  try { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* tidak diketahui */ }
  return /swiftshader|llvmpipe|softpipe|basic render/i.test(n) ? 'tiada' : /intel(?!.*\barc\b)|\buhd\b|iris|hd graphics|radeon(\(tm\))? (graphics|vega|r[2-7]\b|\d{3}m\b)/i.test(n) ? 'kongsi' : /nvidia|geforce|rtx|gtx|radeon|apple m|\barc\b/i.test(n) ? 'kuat' : 'biasa';
}

export class Pentas {
  constructor(kanvas) {
    this.kad = kadGrafik();
    this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: this.kad !== 'tiada', powerPreference: 'high-performance' });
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

    this.mutu = matchMedia('(pointer:coarse)').matches ? 1 : { tiada: 4, kongsi: 2, biasa: 1, kuat: 0 }[this.kad]; this.mutuAsal = this.mutu;
    this.r.shadowMap.autoUpdate = false;
    this.kunciMutu = false; this.bil = 0;
    this.rentak = { sampel: [], hz: 60, langkau: 1, kira: 0, lewat: 0, jumlah: 0, lukisLalu: 0, fps: 60, buruk: 0, baik: 0, lambat: [] }; this.siling = 0; this.abaiHingga = 0;
    this.pasangMutu();
    new ResizeObserver(() => this.saiz()).observe(kanvas.parentElement);
    this.saiz();
  }

  pasangMutu() {
    const q = MUTU[this.mutu], s = this.lampu.shadow;
    if (s.mapSize.x !== q.bayang) { s.mapSize.set(q.bayang, q.bayang); s.map?.dispose(); s.map = null; }
    this.saiz();
  }

  saiz() {
    const w = this.kanvas.clientWidth, h = this.kanvas.clientHeight;
    if (!w || !h) return;
    this.lebar = w; this.tinggi = h; const q = MUTU[this.mutu]; this.nisbah = Math.min(devicePixelRatio || 1, q.nisbah, Math.sqrt(q.maks / (w * h)));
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

  // memuat aset, menukar suasana atau berpindah tempat memang tersangkut sekejap: jangan dikira
  abai(ms) { this.abaiHingga = Math.max(this.abaiHingga, performance.now() + ms); }

  tukarMutu(n) { this.mutu = Math.min(MUTU.length - 1, Math.max(0, n)); const q = this.rentak; q.buruk = q.baik = 0; q.lambat.length = 0; this.pasangMutu(); this.abai(600); this.selepasMutu?.(this.mutu); }

  // peranti perlahan: kurangkan ketajaman dan bayang dahulu, bukan kelancaran. Naik semula jika sudah lama lancar
  nilai(kini) {
    const q = this.rentak, d = kini - q.lukisLalu; q.lukisLalu = kini;
    if (d > 1500 || kini < this.abaiHingga || document.hidden) { q.jumlah = q.lewat = q.masa = 0; q.lambat.length = 0; return; }
    // sangat perlahan (bawah 25 bingkai/s): turun segera, tanpa menunggu ukuran skrin
    q.lambat.push(d);
    if (q.lambat.length >= 12) {
      const m = [...q.lambat].sort((a, b) => a - b)[6]; q.lambat.length = 0;
      if (m > 40) { q.fps = Math.round(1000 / m); if (!this.kunciMutu && this.mutu < MUTU.length - 1) { this.siling = this.mutu + 1; this.tukarMutu(this.mutu + (m > 80 ? 2 : 1)); } return; }
    }
    if (q.sampel.length < 60) return;
    const sasar = 1000 / q.hz * q.langkau;
    q.jumlah++; q.masa = (q.masa || 0) + d; if (d > sasar + 500 / q.hz) q.lewat++;
    if (q.jumlah < 50) return;
    const lewat = q.lewat / q.jumlah; q.fps = Math.round(q.jumlah * 1000 / q.masa); q.nisbahLewat = lewat;
    q.jumlah = q.lewat = q.masa = 0;
    if (this.kunciMutu) return;
    if (lewat < 0.14) { q.buruk = 0; q.baik = lewat < 0.04 ? q.baik + 1 : 0; if (q.baik >= 12 && this.mutu > Math.max(this.siling, this.mutuAsal)) this.tukarMutu(this.mutu - 1); return; }
    q.baik = 0; if (++q.buruk < 2) return; q.buruk = 0; // sekali tersangkut belum bermakna perlahan
    if (this.mutu < MUTU.length - 1) { this.siling = this.mutu + 1; this.tukarMutu(this.mutu + 1); } else if (q.hz / q.langkau > 45) q.langkau *= 2; // 30 bingkai sekata lebih baik daripada tersekat
  }

  lukis() {
    if (this.bil++ % MUTU[this.mutu].selang === 0) this.r.shadowMap.needsUpdate = true;
    this.r.render(this.babak, this.kamera);
  }
}
