// Masjidil Haram: Kaabah tepat di hadapan avatar (+Z), mataf, serambi, bangunan perluasan, menara dan langit.
// Tiada lampu sebenar pada bangunan: setiap gambar datang dengan tiga cahaya berasingan (langit, matahari, lampu malam)
// yang dicampur dalam shader, jadi pagi hingga malam bertukar lancar dengan kos yang sama.
import * as THREE from 'three';
import { muatGambar } from './muat.js';

// mesti sama dengan alat/haram/tetap.py
export const KIBLAT = new THREE.Vector3(0, 0, 40); // pusat Kaabah dilihat dari avatar di (0,0,0)
const PUTAR = 28 * Math.PI / 180, GELANG = 61.12, TINGGI = 13.1;
// empat penjuru Kaabah pada lantai dunia [x, z]
export const PENJURU = [[5.84, -5.05], [-5.84, -5.05], [-6.02, 4.85], [6.02, 5.13]].map(([x, z]) => [KIBLAT.x + x * Math.cos(PUTAR) + z * Math.sin(PUTAR), KIBLAT.z - x * Math.sin(PUTAR) + z * Math.cos(PUTAR)]);
const arah = (el, x, z) => { const e = el * Math.PI / 180, l = Math.hypot(x, z); return [x / l * Math.cos(e), Math.sin(e), z / l * Math.cos(e)]; };

// warna dalam ruang linear. langit: cahaya sekeliling; mata: matahari; malam: lampu masjid
export const SUASANA_HARAM = {
  pagi: { langit: [.53, .56, .62], mata: [1.02, .84, .62], malam: [.05, .035, .02], arah: arah(28, .62, -.78), bayang: [1, 0, 0], atas: [.20, .38, .66], tepi: [.86, .78, .66], suria: [1, .78, .5], silau: .55, awan: [1.0, .93, .84], litup: .55, bintang: 0, kabus: .0010, dedah: 1.0, utama: [1, .88, .72, 1.75], isi: [.90, .90, 1, .35], gelap: .36, sekeliling: .74 },
  tengah: { langit: [.55, .59, .65], mata: [1.02, .95, .83], malam: [0, 0, 0], arah: arah(60, .72, -.69), bayang: [0, 1, 0], atas: [.10, .30, .66], tepi: [.62, .78, .92], suria: [1, .97, .88], silau: .25, awan: [1.05, 1.05, 1.05], litup: .5, bintang: 0, kabus: .0007, dedah: 1.0, utama: [1, .97, .90, 1.95], isi: [.92, .94, 1, .3], gelap: .46, sekeliling: .78 },
  petang: { langit: [.43, .405, .47], mata: [1.10, .74, .46], malam: [.33, .265, .18], arah: arah(13, -.5, .866), bayang: [0, 0, 1], atas: [.10, .17, .42], tepi: [1.0, .60, .33], suria: [1.5, .72, .28], silau: 1.0, awan: [1.0, .48, .30], litup: .72, bintang: .12, kabus: .0015, dedah: 1.02, utama: [1, .66, .38, 2.7], isi: [1.0, .76, .58, .85], gelap: .40, sekeliling: 1.15 },
  malam: { langit: [.030, .040, .075], mata: [0, 0, 0], malam: [.74, .61, .43], arah: arah(48, .55, -.5), bayang: [0, 0, 0], atas: [.006, .012, .038], tepi: [.045, .060, .115], suria: [0, 0, 0], silau: 0, awan: [.05, .06, .10], litup: .35, bintang: 1, kabus: .0008, dedah: 1.08, utama: [1, .86, .66, 1.95], isi: [.62, .74, 1, .75], gelap: .42, sekeliling: 1.35 },
};
const salin = s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, Array.isArray(v) ? [...v] : v]));
const campur = (a, b, t) => Object.fromEntries(Object.keys(a).map(k => [k, Array.isArray(a[k]) ? a[k].map((x, i) => x + (b[k][i] - x) * t) : a[k] + (b[k] - a[k]) * t]));

const KEPALA = `uniform vec3 uLangit,uMata,uMalam,uArah,uTepi;uniform float uKabus;varying vec2 vUv;varying vec3 vDunia,vN;
  vec3 kabus(vec3 c){float d=length(vDunia-cameraPosition);return mix(c,uTepi*.9,1.-exp(-d*uKabus));}`;
const VERT = `varying vec2 vUv;varying vec3 vDunia,vN;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vDunia=p.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`;
const TAMAT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export class Haram {
  constructor(pentas) {
    this.p = pentas; this.kumpulan = new THREE.Group(); this.kumpulan.visible = false; this.mod = null; this.persekitaran = {}; this.depan = 0; this.sasarDepan = 0;
    this.u = { uLangit: { value: new THREE.Vector3() }, uMata: { value: new THREE.Vector3() }, uMalam: { value: new THREE.Vector3() }, uArah: { value: new THREE.Vector3(0, 1, 0) }, uTepi: { value: new THREE.Vector3() }, uKabus: { value: 0 },
      uAtas: { value: new THREE.Vector3() }, uSuria: { value: new THREE.Vector3() }, uSilau: { value: 0 }, uAwan: { value: new THREE.Vector3() }, uLitup: { value: 0 }, uBintang: { value: 0 }, uBayang: { value: new THREE.Vector3() }, uKilat: { value: 1 }, uBulan: { value: new THREE.Vector3(.085, .345, .93).normalize() }, uMasa: { value: 0 } };
  }

  async muat(asas, lapor) {
    const N = ['pintu', 'hajar', 'belakang', 'hijr', 'serambi', 'bangunan', 'menara', 'menara_jam'], senarai = [...N.flatMap(n => [n, n + '_c']), 'lantai_c', 'lantai_m', 'marmar', 'sejadah'];
    let siap = 0; const T = {};
    await Promise.all(senarai.map(async n => {
      const t = T[n] = await muatGambar(`${asas}${n}.webp`), data = /_c$|_m$/.test(n);
      t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace;
      t.anisotropy = Math.min(n === 'marmar' || n === 'sejadah' ? 8 : 4, this.p.r.capabilities.getMaxAnisotropy());
      if (/serambi|bangunan/.test(n)) t.wrapS = THREE.RepeatWrapping; if (n === 'marmar') t.wrapS = t.wrapT = THREE.RepeatWrapping;
      this.p.r.initTexture(t); lapor?.(++siap / senarai.length);
    }));
    this.t = T;
    this.kumpulan.add(this.buatLangit());
    const bangunan = new THREE.Group(); bangunan.add(this.buatKaabah(), this.buatGelang('serambi', GELANG, 64, 12), this.buatGelang('bangunan', 80.2, 84, 25), this.buatMenaraJam(), this.buatMenara());
    // pantulan pada marmar licin: salinan terbalik di bawah lantai, tanpa lukisan tambahan ke tekstur
    const cermin = this.cermin = bangunan.clone(); cermin.scale.y = -1; cermin.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); Object.assign(o.material.uniforms, this.u); o.renderOrder = -1; } });
    this.kumpulan.add(bangunan, cermin, this.buatMaqam(), this.buatLantai(), this.buatSejadah());
    this.kumpulan.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; });
    this.p.babak.add(this.kumpulan);
  }

  // bahan "kad cahaya": A = warna, C = cahaya terpisah
  kad(a, c, { lutsinar = false, dua = false, kabus = 1 } = {}) {
    const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, tA: { value: a }, tC: { value: c } }, vertexShader: VERT, side: dua ? THREE.DoubleSide : THREE.FrontSide,
      fragmentShader: `uniform sampler2D tA,tC;${KEPALA}
        void main(){vec4 a=texture2D(tA,vUv);vec3 l=texture2D(tC,vUv).rgb;l*=l*4.;
          float s=clamp(dot(vN,uArah)/.55,0.,1.45);
          vec3 c=a.rgb*(l.r*uLangit+l.g*s*uMata+l.b*uMalam);
          float k=1.;${lutsinar ? 'k=clamp((a.a-.5)/max(fwidth(a.a),1e-4)+.5,0.,1.);if(k<.01)discard;' : ''}
          gl_FragColor=vec4(mix(c,kabus(c),${kabus.toFixed(2)}),k);${TAMAT}}` });
    m.alphaToCoverage = lutsinar; return m;
  }

  buatKaabah() {
    const g = new THREE.Group(), T = this.t, y = TINGGI;
    // empat penjuru sebenar (m): Hajar Aswad, Iraqi, Syami, Yamani. x kiri pandangan, z menjauhi avatar
    const H = [5.84, -5.05], I = [-5.84, -5.05], S = [-6.02, 4.85], Y = [6.02, 5.13];
    const muka = (n, a, b) => { // a = kiri pandangan dari luar, b = kanan
      const p = new THREE.BufferGeometry(), nx = -(b[1] - a[1]), nz = b[0] - a[0], l = Math.hypot(nx, nz);
      p.setAttribute('position', new THREE.Float32BufferAttribute([a[0], 0, a[1], b[0], 0, b[1], b[0], y, b[1], a[0], y, a[1]], 3)); p.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      p.setAttribute('normal', new THREE.Float32BufferAttribute(Array(4).fill([nx / l, 0, nz / l]).flat(), 3)); p.setIndex([0, 1, 2, 0, 2, 3]);
      return new THREE.Mesh(p, this.kad(T[n], T[n + '_c'], { kabus: .2 })); // kiswah kekal hitam walaupun berkabus
    };
    g.add(muka('pintu', H, I), muka('hijr', I, S), muka('belakang', S, Y), muka('hajar', Y, H));
    const batu = this.batu([.80, .785, .755]), atap = new THREE.Mesh(new THREE.BoxGeometry(11.5, .3, 9.7), batu); atap.position.y = y - .16; g.add(atap);
    // Hijr Ismail: tembok marmar separuh bulat, 1.31 m
    const b = new THREE.Shape(), r = 6.2, tb = .75; b.absarc(0, 0, r + tb, -1.35, 1.35, false); b.absarc(0, 0, r - tb, 1.35, -1.35, true);
    const t = new THREE.ExtrudeGeometry(b, { depth: 1.31, bevelEnabled: false, curveSegments: 28 }); t.rotateX(-Math.PI / 2); t.rotateY(Math.PI); t.translate(-6.6, 0, 0); g.add(new THREE.Mesh(t, batu));
    // Hajar Aswad: bingkai perak di penjuru, 1.5 m dari lantai
    const hj = new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8), this.batu([.15, .15, .16])); hj.scale.set(.8, 1, .8); hj.position.set(H[0] - .07, 1.5, H[1] + .07); g.add(hj);
    g.position.copy(KIBLAT); g.rotation.y = PUTAR; return g;
  }

  batu(w) {
    return new THREE.ShaderMaterial({ uniforms: { ...this.u, uW: { value: new THREE.Vector3(...w) } }, vertexShader: VERT,
      fragmentShader: `uniform vec3 uW;${KEPALA}void main(){vec3 n=normalize(vN);vec3 c=uW*(uLangit*(.62+.38*n.y)+uMata*max(0.,dot(n,uArah))+uMalam*(.72+.28*n.y));gl_FragColor=vec4(kabus(c),1.);${TAMAT}}` });
  }

  buatGelang(n, r, bil, tinggi) { // dinding melingkar menghadap ke Kaabah
    const g = new THREE.BufferGeometry(), p = [], u = [], m = [], f = [];
    for (let i = 0; i < bil; i++) {
      const a = i / bil * Math.PI * 2, b = (i + 1) / bil * Math.PI * 2, c = (a + b) / 2, k = p.length / 3, q = i % 2 / 2;
      p.push(r * Math.sin(a), 0, r * Math.cos(a), r * Math.sin(b), 0, r * Math.cos(b), r * Math.sin(b), tinggi, r * Math.cos(b), r * Math.sin(a), tinggi, r * Math.cos(a));
      u.push(q + .5, 0, q, 0, q, 1, q + .5, 1); for (let j = 0; j < 4; j++) m.push(-Math.sin(c), 0, -Math.cos(c)); f.push(k, k + 2, k + 1, k, k + 3, k + 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); g.setIndex(f);
    const o = new THREE.Mesh(g, this.kad(this.t[n], this.t[n + '_c'], { lutsinar: true, dua: true })); o.position.copy(KIBLAT); return o;
  }

  buatMenara() { // kad tegak menghadap avatar; diukur dari avatar: sudut (darjah), jarak
    const g = new THREE.BufferGeometry(), p = [], u = [], m = [], f = [], L = 10.5, T = 84;
    for (const [s, j, k] of [[11.5, 172, .74], [-13, 178, .74], [38, 160, .8], [-40, 160, .8], [78, 120, .9], [-80, 120, .9], [140, 92, .9], [-140, 92, .9]]) {
      const a = s * Math.PI / 180, x = Math.sin(a) * j, z = Math.cos(a) * j, w = L * k / 2, ax = Math.cos(a) * w, az = -Math.sin(a) * w, i = p.length / 3;
      p.push(x + ax, 0, z + az, x - ax, 0, z - az, x - ax, T * k, z - az, x + ax, T * k, z + az); u.push(0, 0, 1, 0, 1, 1, 0, 1); for (let q = 0; q < 4; q++) m.push(-Math.sin(a), 0, -Math.cos(a)); f.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); g.setIndex(f);
    return new THREE.Mesh(g, this.kad(this.t.menara, this.t.menara_c, { lutsinar: true, dua: true }));
  }

  buatMenaraJam() { // siluet menara jam di kiri latar (arah selatan dari Kaabah dilihat dari muka pintu), di belakang bangunan
    const a = 0, j = 168, w = 20.5, h = 66, x = 0, z = j, ax = Math.cos(a) * w, az = -Math.sin(a) * w, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([x + ax, 0, z + az, x - ax, 0, z - az, x - ax, h, z - az, x + ax, h, z + az], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(4).fill([-Math.sin(a), 0, -Math.cos(a)]).flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const o = new THREE.Mesh(g, this.kad(this.t.menara_jam, this.t.menara_jam_c, { lutsinar: true, dua: true })); o.name = 'MenaraJam'; o.rotation.y = .215; return o;
  }

  // sudut menara jam dari avatar (radian ke kiri), ikut bentuk skrin supaya tidak terlindung
  sudutMenara(a) { if (this.sudutJam === a) return; this.sudutJam = a; for (const k of this.kumpulan.children) for (const o of k.children || []) if (o.name === 'MenaraJam') { o.rotation.y = a; o.updateMatrix(); o.updateMatrixWorld(true); } }

  buatMaqam() { // Maqam Ibrahim di hadapan muka pintu
    const n = [-Math.sin(PUTAR), -Math.cos(PUTAR)], g = new THREE.Group(), emas = new THREE.MeshStandardMaterial({ color: 0xc79a4a, metalness: 1, roughness: .3 }), kaca = new THREE.MeshStandardMaterial({ color: 0x2c3a35, metalness: .4, roughness: .12 });
    const L = (p, b, s = 8) => new THREE.Mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), s), b);
    g.add(L([[.78, 0], [.78, .55], [.70, .62]], this.batu([.78, .765, .735])), L([[.56, .6], [.56, 1.85]], kaca), L([[.62, .6], [.62, .72], [.56, .74]], emas), L([[.56, 1.8], [.66, 1.86], [.66, 2.0], [.58, 2.06], [.52, 2.35], [.34, 2.62], [.1, 2.76], [.05, 2.9], [.09, 2.98], [.02, 3.2]], emas, 16));
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, t = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1.2, 6), emas); t.position.set(.575 * Math.sin(a), 1.25, .575 * Math.cos(a)); g.add(t); }
    g.position.set(KIBLAT.x + n[0] * 17, 0, KIBLAT.z + n[1] * 17); return g;
  }

  buatLantai() { // mataf: jubin marmar tersusun mengelilingi Kaabah
    const T = this.t, m = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...this.u, tM: { value: T.marmar }, tC: { value: T.lantai_c }, tB: { value: T.lantai_m } }, vertexShader: VERT,
      fragmentShader: `uniform sampler2D tM,tC,tB;uniform vec3 uBayang,uAtas;uniform float uKilat;${KEPALA}
        void main(){vec2 q=vDunia.xz-vec2(${KIBLAT.x.toFixed(1)},${KIBLAT.z.toFixed(1)});float r=length(q),a=atan(q.x,-q.y);
          vec2 u=vec2(a*63.6620,r*.41667),dx=dFdx(q),dy=dFdy(q);vec2 s=vec2(-q.y,q.x)/max(r*r,.01),d=q/max(r,.01);
          vec2 gx=vec2(dot(s,vec2(-dx.x,-dx.y))*63.662,dot(d,dx)*.41667),gy=vec2(dot(s,vec2(-dy.x,-dy.y))*63.662,dot(d,dy)*.41667);
          vec3 w=pow(textureGrad(tM,u*.25*vec2(1.,2.4),gx*.25*vec2(1.,2.4),gy*.25*vec2(1.,2.4)).rgb,vec3(1.));
          vec2 l=q/128.+.5;l.y=1.-l.y;vec3 c=texture2D(tC,l).rgb,b=texture2D(tB,l).rgb;
          // jalur saf halus setiap 4.8 m
          float j=abs(fract(r/4.8)-.5)*4.8,f=fwidth(r);w*=mix(vec3(1.),vec3(.74,.69,.58),(1.-smoothstep(.03,.03+f,j))*clamp(.10/max(f,.02),0.,1.));
          float mt=dot(uBayang,vec3(b.r,c.g,b.g))*max(uArah.y,.16);
          vec3 o=w*(c.r*uLangit*1.05+uMata*mt+c.b*uMalam*1.15);
          vec3 v=normalize(cameraPosition-vDunia);float fr=.03+.97*pow(1.-clamp(v.y,0.,1.),5.);
          // kilau matahari rendah di atas marmar
          vec3 h=normalize(v+uArah);o+=uMata*dot(uBayang,vec3(b.r,c.g,b.g))*pow(max(h.y,0.),260.)*.8;
          float k=1.-fr*.62*uKilat;if(uKilat<.5)o=mix(o,uTepi*c.r,fr*.22);
          gl_FragColor=vec4(kabus(o),k);${TAMAT}}` });
    const o = new THREE.Mesh(new THREE.CircleGeometry(GELANG + .4, 64), m); o.rotation.x = -Math.PI / 2; o.position.set(KIBLAT.x, -.014, KIBLAT.z); o.renderOrder = 0; return o;
  }

  buatSejadah() { // lengkung mihrab pada sejadah menghala ke Kaabah (+Z)
    const g = new THREE.BoxGeometry(1.04, .013, 1.76), s = new THREE.MeshStandardMaterial({ map: this.t.sejadah, roughness: 1, metalness: 0 }), t = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 1 });
    s.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(.34,.5,.16))),reflectedLight.indirectDiffuse,.1);reflectedLight.indirectSpecular=vec3(dot(reflectedLight.indirectSpecular,vec3(.34,.5,.16)))*.7;'); }; // grafit kekal grafit di bawah langit biru
    const o = new THREE.Mesh(g, [t, t, s, t, t, t]); // muka atas BoxGeometry: u ke +X, v ke -Z
    o.rotation.y = Math.PI; o.position.set(0, -.0065, .5); return o;
  }

  buatLangit() {
    // hingar awan dikira sekali sahaja di sini, bukan dalam shader
    const n = 256, d = new Uint8Array(n * n * 4), rawak = (() => { let s = 9; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), jum = new Float32Array(n * n);
    for (let o = 0, k = 4, w = 1; o < 6; o++, k *= 2, w *= .55) { const g = Float32Array.from({ length: k * k }, rawak), l = t => t * t * (3 - 2 * t); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * k, Y = y / n * k, i = X | 0, j = Y | 0, a = l(X - i), b = l(Y - j), G = (p, q) => g[(q % k) * k + p % k]; jum[y * n + x] += w * ((G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b); } }
    for (let i = 0; i < n * n; i++) d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = jum[i] / 2.16 * 255, d[i * 4 + 3] = 255;
    const h = new THREE.DataTexture(d, n, n); h.wrapS = h.wrapT = THREE.RepeatWrapping; h.magFilter = THREE.LinearFilter; h.minFilter = THREE.LinearMipmapLinearFilter; h.generateMipmaps = true; h.needsUpdate = true;
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...this.u, tH: { value: h } },
      vertexShader: 'varying vec3 a;void main(){a=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tH;uniform vec3 uAtas,uTepi,uSuria,uArah,uAwan;uniform float uSilau,uLitup,uBintang,uMasa;uniform vec3 uBulan;varying vec3 a;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        void main(){vec3 d=normalize(a);d.y=abs(d.y);float y=d.y;
          float sb=smoothstep(.45,1.,uSilau)*(1.-smoothstep(-.35,.95,dot(normalize(d.xz+1e-5),normalize(uArah.xz)))); // senja: biru ungu di sisi yang membelakangi matahari
          vec3 c=mix(mix(uTepi,uTepi*vec3(.42,.50,.98)+vec3(.02,.05,.16),sb),uAtas,1.-pow(1.-clamp(y*1.55,0.,1.),2.6));
          float s=max(dot(d,uArah),0.);c+=uSuria*uSilau*(pow(s,6.)*.22+pow(s,48.)*.35+pow(s,900.)*2.2);
          vec2 p=d.xz/(y+.16);float w=texture2D(tH,p*.085+vec2(uMasa*.0009,0.)).r*.68+texture2D(tH,p*.23+vec2(uMasa*.0014,.3)).r*.32;
          float t=smoothstep(.50,.74,w)*uLitup*smoothstep(.015,.16,y);c=mix(c,mix(uAwan,uAwan*vec3(.72,.80,1.15),sb)*(.80+.5*smoothstep(.5,.9,w))+uSuria*uSilau*pow(s,5.)*.5,t);
          if(uBintang>.01){vec2 g=vec2(atan(d.x,d.z)*58.,asin(y)*58.);float b=h(floor(g));vec2 q=fract(g)-.5;c+=uBintang*(1.-t)*step(.955,b)*smoothstep(.13,.0,length(q))*vec3(.92,.95,1.)*(b-.94)*22.*smoothstep(.03,.25,y);
            vec3 bl=uBulan;float r=distance(d,bl),e=distance(d,normalize(bl+vec3(-.011,.009,0.)));c+=uBintang*uBintang*(smoothstep(.0245,.0228,r)*smoothstep(.0205,.0230,e)*vec3(1.9,1.8,1.5)+vec3(.10,.12,.17)*exp(-r*16.));}
          gl_FragColor=vec4(c,1.);${TAMAT}}` });
    const o = new THREE.Mesh(new THREE.SphereGeometry(115, 40, 24), m); o.renderOrder = -3; o.frustumCulled = false; this.langit = o; return o;
  }

  // ---------- suasana ----------
  terap(s) {
    const u = this.u, p = this.p; this.keadaan = s;
    for (const [k, n] of [['langit', 'uLangit'], ['mata', 'uMata'], ['malam', 'uMalam'], ['tepi', 'uTepi'], ['atas', 'uAtas'], ['suria', 'uSuria'], ['awan', 'uAwan'], ['bayang', 'uBayang']]) u[n].value.fromArray(s[k]);
    u.uArah.value.fromArray(s.arah).normalize(); u.uKabus.value = s.kabus; u.uSilau.value = s.silau; u.uLitup.value = s.litup; u.uBintang.value = s.bintang;
    if (!this.kumpulan.visible) return;
    p.r.toneMappingExposure = s.dedah; p.lampu.color.setRGB(s.utama[0], s.utama[1], s.utama[2]); p.lampu.intensity = s.utama[3];
    p.isi.color.setRGB(s.isi[0], s.isi[1], s.isi[2]); p.isi.intensity = s.isi[3];
    p.lantai.material.opacity = s.gelap; p.babak.environmentIntensity = s.sekeliling;
  }

  suasana(mod, { segera = false } = {}) {
    if (!SUASANA_HARAM[mod]) mod = mod === 'siang' ? 'tengah' : 'malam';
    const sama = this.mod === mod; this.mod = mod; const S = SUASANA_HARAM[mod];
    if (this.kumpulan.visible && !this.persekitaran[mod]) { const k = this.keadaan; this.terap(S); this.persekitaran[mod] = this.tangkap(); if (k) this.terap(k); }
    if (segera || !this.keadaan || !this.kumpulan.visible) { this.peralihan = null; this.terap(salin(S)); this.pasangSekeliling(mod); } else if (!sama) this.peralihan = { dari: this.keadaan, ke: S, t: 0, mod };
  }
  pasangSekeliling(mod) { if (this.kumpulan.visible && this.persekitaran[mod]) this.p.babak.environment = this.persekitaran[mod]; }

  papar(b) { this.kumpulan.visible = b; const c = this.p.kamera; c.far = b ? 260 : 120; c.updateProjectionMatrix(); if (b && this.mod) this.suasana(this.mod, { segera: true }); }

  // cahaya sekeliling avatar diambil daripada babak ini sendiri, sekali bagi setiap suasana
  tangkap() {
    const r = this.p.r, b = this.p.babak, t = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const k = new THREE.CubeCamera(.1, 260, t), sorok = b.children.filter(o => o !== this.kumpulan && o.visible && !o.isLight); sorok.forEach(o => { o.visible = false; });
    const tm = r.toneMapping, e = b.environment; r.toneMapping = THREE.NoToneMapping; b.environment = null; k.position.set(0, 1.1, 0); k.update(r, b);
    const g = new THREE.PMREMGenerator(r), h = g.fromCubemap(t.texture).texture; g.dispose(); t.dispose(); r.toneMapping = tm; b.environment = e; sorok.forEach(o => { o.visible = true; }); return h;
  }

  kemaskini(dt) {
    this.u.uMasa.value += dt; this.depan += (this.sasarDepan - this.depan) * (1 - Math.exp(-dt * 3)); const q = this.peralihan; if (!q) return;
    q.t = Math.min(1, q.t + dt / 1.8); const u = q.t * q.t * (3 - 2 * q.t); this.terap(campur(q.dari, q.ke, u));
    if (q.t >= .5 && !q.tukar) { q.tukar = true; this.pasangSekeliling(q.mod); }
    if (q.t >= 1) this.peralihan = null;
  }

  // telefon lemah: tiada pantulan
  mutu(q) { const b = q <= 2; if (this.cermin && this.cermin.visible !== b) { this.cermin.visible = b; this.u.uKilat.value = b ? 1 : 0; } }

  // mod belajar: lampu utama datang dari depan supaya setiap gerakan jelas dilihat. Lobi: ikut arah matahari sebenar
  ikut(c) {
    const l = this.p.lampu, d = this.depan, a = [this.keadaan.arah[0] * (1 - d) + .42 * d, Math.max(this.keadaan.arah[1], .34) * (1 - d) + .80 * d, this.keadaan.arah[2] * (1 - d) + .44 * d], n = 3.8 / Math.hypot(...a);
    l.target.position.set(c.x, .35, c.z); l.position.set(c.x + a[0] * n, .35 + a[1] * n, c.z + a[2] * n); this.p.isi.position.set(1.6 - 4 * d, 1.8, -2.6);
  }
}
