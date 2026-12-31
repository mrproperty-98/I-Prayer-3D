// Masjid: geometri GLB + peta cahaya siang dan malam yang dibakar dengan Blender Cycles.
import * as THREE from 'three';
import { muatGLB, muatGambar } from './muat.js';

const SKALA = 4; // sama dengan alat/masjid/kemas.py

const SUASANA = {
  siang: {
    dedah: 1.0, cahaya: 1.9, kubah: 0.5, lampu: [1.35, 1.12, 0.8], kaca: 1.5, langit: [0.62, 0.8, 1.05],
    utama: { warna: 0xfff0dc, kuat: 1.5, arah: [1.7, 3.0, 1.5] }, isi: { warna: 0xbfd6ff, kuat: 0.35 }, bayang: 0.34, sekeliling: 0.82, halo: 0,
  },
  malam: {
    dedah: 1.12, cahaya: 2.5, kubah: 1.25, lampu: [3.2, 2.1, 1.15], kaca: 0.85, langit: [0.03, 0.06, 0.16],
    utama: { warna: 0xffe3c4, kuat: 2.5, arah: [0.9, 3.4, 1.5] }, isi: { warna: 0x9fb4ff, kuat: 0.5 }, bayang: 0.42, sekeliling: 1.7, halo: 1,
  },
};

export class Masjid {
  constructor(pentas) { this.p = pentas; this.kumpulan = new THREE.Group(); this.mod = null; this.persekitaran = {}; }

  async muat(asas, lapor) {
    const [g, siang, malam] = await Promise.all([
      muatGLB(asas + 'masjid.glb', { lapor }), muatGambar(asas + 'cahaya_siang.webp'), muatGambar(asas + 'cahaya_malam.webp')]);
    this.cahaya = { siang, malam };
    for (const t of [siang, malam]) { t.flipY = false; t.channel = 1; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.p.r.initTexture(t); }
    const maks = this.p.r.capabilities.getMaxAnisotropy();
    this.bahan = {};
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const n = o.material.name, peta = o.material.map;
      if (peta) peta.anisotropy = Math.min(matchMedia('(pointer:coarse)').matches ? (n === 'karpet' ? 6 : 2) : (n === 'karpet' ? 16 : 8), maks);
      this.bahan[n] ||= this.buatBahan(n, o.material);
      o.material = this.bahan[n];
      o.matrixAutoUpdate = false; o.updateMatrix();
      if (n === 'lampu') this.meshLampu = o;
    });
    this.kumpulan.add(g.scene, this.luar());
    this.halo();
    this.p.babak.add(this.kumpulan);
  }

  buatBahan(n, asal) {
    if (n === 'emas') return new THREE.MeshStandardMaterial({ name: n, color: asal.color, metalness: 1, roughness: 0.32 });
    const b = new THREE.MeshBasicMaterial({ name: n, map: asal.map, color: asal.map ? 0xffffff : asal.color, side: n === 'bumbung' || n === 'bingkai' ? THREE.DoubleSide : THREE.FrontSide });
    if (!['lampu', 'kaca', 'langit'].includes(n)) { b.lightMap = this.cahaya.siang; b.lightMapIntensity = Math.PI * SKALA; }
    return b;
  }

  // langit, awan, bintang dan bulan sabit di luar tingkap
  luar() {
    const m = this.langit = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { malam: { value: 0 } },
      vertexShader: 'varying vec3 a;void main(){a=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float malam;varying vec3 a;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<4;i++){s+=k*n(p);p*=2.1;k*=.5;}return s;}
        void main(){vec3 d=normalize(a);float y=d.y,az=atan(d.x,d.z);
          vec3 s=mix(vec3(.80,.90,1.),vec3(.20,.46,.86),smoothstep(-.02,.5,y));
          float aw=smoothstep(.50,.78,fb(vec2(az*3.2,y*9.)+3.));s=mix(s,vec3(1.08),aw*.8*smoothstep(0.,.12,y));
          vec3 m=mix(vec3(.050,.075,.16),vec3(.006,.012,.045),smoothstep(-.02,.55,y));
          vec2 g=vec2(az*46.,y*52.);float b=h(floor(g));vec2 q=fract(g)-.5;m+=step(.965,b)*smoothstep(.16,.0,length(q))*vec3(.9,.95,1.)*(b-.94)*16.;
          vec3 bl=normalize(vec3(-.86,.17,.42));float r=distance(d,bl),r2=distance(d,normalize(bl+vec3(.012,.008,.012)));m+=smoothstep(.034,.031,r)*smoothstep(.028,.032,r2)*vec3(2.2,2.1,1.8)+vec3(.12,.14,.2)*exp(-r*18.);
          vec3 c=mix(s,m,malam);
          float po=.030+.034*fb(vec2(az*7.,2.))+.010*n(vec2(az*34.,1.));
          float jauh=.045+.05*fb(vec2(az*4.,7.));
          c=mix(c,mix(vec3(.58,.72,.76),vec3(.016,.026,.055),malam),smoothstep(jauh+.004,jauh-.004,y));
          vec3 hj=mix(mix(vec3(.13,.24,.11),vec3(.30,.44,.24),smoothstep(-.02,.07,y))*(.72+.5*fb(vec2(az*46.,y*110.))),vec3(.008,.016,.022),malam);
          c=mix(c,hj,smoothstep(po+.003,po-.003,y));
          c=mix(c,mix(vec3(.46,.54,.36),vec3(.012,.017,.022),malam),smoothstep(-.012,-.02,y));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const o = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 32), m);
    o.position.y = 1.4; o.renderOrder = -1;
    return o;
  }

  // serlahan lembut pada lampu waktu malam (murah: titik, bukan pasca-pemprosesan)
  halo() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), w = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    w.addColorStop(0, 'rgba(255,214,150,.9)'); w.addColorStop(.18, 'rgba(255,190,115,.34)'); w.addColorStop(.5, 'rgba(255,170,90,.08)'); w.addColorStop(1, 'rgba(255,160,80,0)');
    g.fillStyle = w; g.fillRect(0, 0, 64, 64);
    // pusat setiap mentol = gugusan vertex bahan "lampu"
    const p = this.meshLampu.geometry.attributes.position, v = new THREE.Vector3(), pusat = [];
    this.meshLampu.updateWorldMatrix(true, false);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(this.meshLampu.matrixWorld);
      const q = pusat.find(k => Math.hypot(k.x / k.n - v.x, k.z / k.n - v.z) < 0.24 && Math.abs(k.y / k.n - v.y) < 0.4);
      if (q) { q.x += v.x; q.y += v.y; q.z += v.z; q.n++; } else pusat.push({ x: v.x, y: v.y, z: v.z, n: 1 });
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pusat.map(k => new THREE.Vector3(k.x / k.n, k.y / k.n, k.z / k.n)));
    this.titikHalo = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 1.15, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff }));
    this.kumpulan.add(this.titikHalo);
  }

  suasana(mod) {
    const s = SUASANA[mod], p = this.p;
    this.mod = mod;
    for (const b of Object.values(this.bahan)) if (b.lightMap) { b.lightMap = this.cahaya[mod]; b.lightMapIntensity = Math.PI * SKALA * s.cahaya * (b.name === 'bumbung' ? s.kubah : 1); }
    this.bahan.lampu.color.setRGB(...s.lampu);
    this.bahan.kaca.color.setScalar(s.kaca);
    this.bahan.langit?.color.setRGB(...s.langit);
    this.langit.uniforms.malam.value = mod === 'malam' ? 1 : 0;
    this.titikHalo.visible = !!s.halo;
    p.r.toneMappingExposure = s.dedah;
    p.lampu.color.set(s.utama.warna); p.lampu.intensity = s.utama.kuat; this.arah = s.utama.arah;
    p.isi.color.set(s.isi.warna); p.isi.intensity = s.isi.kuat; p.isi.position.set(-2.4, 1.6, -2.2);
    p.lantai.material.opacity = s.bayang;
    p.babak.environment = this.persekitaran[mod] ||= this.tangkapSekeliling();
    p.babak.environmentIntensity = s.sekeliling;
  }

  // cahaya sekeliling avatar diambil daripada dewan itu sendiri
  tangkapSekeliling() {
    const r = this.p.r, sasar = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const k = new THREE.CubeCamera(0.1, 120, sasar), sorok = this.p.babak.children.filter(o => o !== this.kumpulan && o.visible && !o.isLight);
    sorok.forEach(o => { o.visible = false; });
    this.titikHalo.visible = false;
    const tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping;
    this.p.babak.environment = null;
    k.position.set(0, 1.1, 0); k.update(r, this.p.babak);
    const pm = new THREE.PMREMGenerator(r), t = pm.fromCubemap(sasar.texture).texture;
    pm.dispose(); sasar.dispose();
    r.toneMapping = tm; sorok.forEach(o => { o.visible = true; });
    this.titikHalo.visible = !!SUASANA[this.mod].halo;
    return t;
  }

  ikut(pusat) { // lampu utama mengikut badan supaya bayang sentiasa tajam
    const l = this.p.lampu, a = this.arah;
    l.target.position.set(pusat.x, 0.35, pusat.z);
    l.position.set(pusat.x + a[0], 0.35 + a[1], pusat.z + a[2]);
  }
}
