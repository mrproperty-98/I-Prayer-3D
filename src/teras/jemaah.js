// Jemaah latar: sprite 2D sahaja (satu panggilan lukis, tiada model 3D).
// Tawaf bergerak lawan arah jam, Kaabah sentiasa di sebelah kiri orang yang bertawaf.
import * as THREE from 'three';
import { muatGambar, muatJSON } from './muat.js';
import { KIBLAT } from './haram.js';

const rawak = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20270101);
// orang yang duduk atau solat: [x, z, nombor dalam helaian, arah]. Arah null = menghadap Kaabah.
// isi helaian: 0-2 qiam, 3 rukuk, 4-5 sujud, 6-7 tahiyat, 8-11 mengaji, 12-13 zikir, 14-15 doa. Lelaki dan wanita di kumpulan berasingan.
const DIAM = [
  [4.3, 9.6, 8, 38], [5.5, 10.3, 10, -46], [2.9, 13.6, 12, null],                      // halaqah mengaji di kiri
  [-3.3, 12.4, 11, null], [-4.3, 12.9, 9, -30], [-5.5, 12.2, 13, null],                 // wanita mengaji dan berzikir di kanan
  [1.5, 18.6, 0, null], [2.3, 18.7, 2, null], [3.1, 18.8, 6, null], [4.6, 18.4, 4, null], // lelaki solat sunat
  [-5.6, 18.0, 1, null], [-6.5, 18.1, 5, null], [-7.5, 18.3, 7, null],                   // wanita solat sunat
  [8.6, 11.4, 14, null], [9.8, 14.8, 3, null], [11.2, 10.6, 8, 60], [-9.4, 10.8, 15, null], [-11.2, 12.6, 9, 24], [13.4, 15.6, 6, null], [-13.6, 16.4, 13, null],
  [7.2, -13.5, 8, 200], [-5.4, -14.6, 12, null], [2.2, -16.2, 10, 150], [-9.8, -11.6, 11, null], [12.4, -8.2, 14, null],
];
const JALUR = [[14.8, 7], [15.7, 7], [18.9, 9], [20.2, 9], [21.7, 8], [23.4, 6], [25.6, 4]]; // jejari tawaf, bilangan orang
const LALU = [[-52, 57, 30, .9], [-38, 30, 58, 1.0], [34, 57, 31, .95], [48, 31, 57, .85], [-24, 56, 33, .9], [152, 57, 45, .9]]; // sudut, dari jejari, ke jejari, laju

export class Jemaah {
  constructor(pentas, haram) { this.p = pentas; this.haram = haram; this.nampak = 0; this.sasar = 0; this.masa = 0; this.bil = 0; this.berhenti = true; }

  async muat() {
    const [d, jalan, duduk] = await Promise.all([muatJSON('data/jemaah.json'), muatGambar('aset/haram/jemaah_jalan.webp'), muatGambar('aset/haram/jemaah_duduk.webp')]);
    for (const t of [jalan, duduk]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; this.p.r.initTexture(t); }
    this.d = d; this.orang = [];
    for (const [r, n] of JALUR) { const a0 = rawak() * 7, laju = .82 + rawak() * .22; for (let i = 0; i < n; i++) this.orang.push({ jenis: 'tawaf', r: r + (rawak() - .5) * .5, a: a0 + (i + (rawak() - .5) * .55) / n * Math.PI * 2, w: laju / r, laju, watak: Math.floor(rawak() * d.jalan.isi.length), fasa: rawak(), besar: .95 + rawak() * .1, penting: i % 2 ? 2 : 1 }); }
    // elak dua orang berturut-turut dengan pakaian yang sama
    this.orang.forEach((o, i) => { if (i && this.orang[i - 1].watak === o.watak) o.watak = (o.watak + 1 + i % 4) % d.jalan.isi.length; });
    LALU.forEach(([s, r0, r1, laju], i) => this.orang.push({ jenis: 'lalu', s: s * Math.PI / 180, r0, r1, laju, t: rawak(), watak: i % d.jalan.isi.length, fasa: rawak(), besar: 1, penting: i % 2 + 1 }));
    DIAM.forEach(([x, z, i, h], n) => this.orang.push({ jenis: 'diam', x, z, i, h: h === null ? Math.atan2(KIBLAT.x - x, KIBLAT.z - z) : h * Math.PI / 180, fasa: rawak() * 6.28, besar: .96 + rawak() * .08, balik: 0, penting: n < 13 ? 1 : 2 }));
    const n = this.orang.length, g = this.geo = new THREE.InstancedBufferGeometry(), at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aP = at('aP', 4); this.aU = at('aU', 4); this.aS = at('aS', 4); // kedudukan+pudar, sel uv, saiz+ayun+helaian
    const buat = (cermin) => {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...this.haram.u, tJ: { value: jalan }, tD: { value: duduk }, uNampak: { value: 0 } },
        vertexShader: `attribute vec4 aP,aU,aS;varying vec2 vU;varying float vH,vP;varying vec3 vW;void main(){vec3 k=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);k=normalize(k);
          float y=position.y*aS.y;vec3 w=vec3(aP.x,${cermin ? '-.028-' : ''}(y-aS.w),aP.z)+k*(position.x*aS.x+aS.z*position.y*position.y*sign(aU.z));
          vU=vec2(aU.x+(position.x+.5)*aU.z,aU.y+position.y*aU.w);vH=step(0.,aP.w);vP=abs(aP.w);vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `uniform sampler2D tJ,tD;uniform vec3 uLangit,uMata,uMalam,uTepi;uniform float uNampak,uKabus;varying vec2 vU;varying float vH,vP;varying vec3 vW;
          void main(){vec4 t=vH>.5?texture2D(tJ,vU):texture2D(tD,vU);float a=t.a*(vP-1.)*uNampak;if(a<.01)discard;vec3 c=t.rgb*(uLangit*1.02+uMata*.62+uMalam*1.05);float d=length(vW-cameraPosition);c=mix(c,uTepi*.9,1.-exp(-d*uKabus));
          gl_FragColor=vec4(c,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = cermin ? -1 : 2; o.visible = false; return o;
    };
    this.mesh = buat(false); this.pantul = buat(true); this.p.babak.add(this.pantul, this.mesh); this.sedia = true;
  }

  papar(b) { this.sasar = b ? 1 : 0; if (b) this.berhenti = false; }

  // satu orang: pilih sel mengikut sudut pandangan sebenar, cerminkan untuk sisi sebelah lagi
  sel(helai, az, siri, bingkai) {
    const S = helai.sudut, m = Math.abs(az) * 180 / Math.PI; let j = 0; for (let i = 1; i < S.length; i++) if (Math.abs(S[i] - m) < Math.abs(S[j] - m)) j = i;
    const n = helai.bingkai ? (siri * S.length + j) * helai.bingkai + bingkai : j * helai.lajur + siri; return [n % helai.lajur, Math.floor(n / helai.lajur), az < 0];
  }

  kemaskini(dt, mutu = 0) {
    if (!this.sedia || this.berhenti) return;
    if (this.nampak !== this.sasar) { const s = dt / .8; this.nampak = this.sasar > this.nampak ? Math.min(1, this.nampak + s) : Math.max(0, this.nampak - s); }
    if (!this.nampak && !this.sasar) { this.berhenti = true; this.mesh.visible = this.pantul.visible = false; return; }
    this.masa += dt; const c = this.p.kamera.position, had = mutu >= 3 ? 1 : 2, L = this.papan ||= [], D = this.d; L.length = 0;
    for (const o of this.orang) {
      if (o.jenis === 'tawaf') { o.a += o.w * dt; o.x = KIBLAT.x + Math.sin(o.a) * o.r; o.z = KIBLAT.z + Math.cos(o.a) * o.r; o.h = o.a + Math.PI / 2; o.pudar = 1; } else if (o.jenis === 'lalu') {
        const p = Math.abs(o.r1 - o.r0); o.t = (o.t + o.laju * dt / p) % 1; const r = o.r0 + (o.r1 - o.r0) * o.t, s = Math.PI + o.s; o.x = KIBLAT.x + Math.sin(s) * r; o.z = KIBLAT.z + Math.cos(s) * r; o.h = o.r1 < o.r0 ? s + Math.PI : s; o.pudar = Math.min(1, o.t * p / 1.5, (1 - o.t) * p / 1.5); }
      if (o.penting > had) continue;
      o.j = (o.x - c.x) ** 2 + (o.z - c.z) ** 2; if (o.jenis === 'diam') o.pudar = Math.min(1, Math.max(0, (o.j - 9) / 14)); // terlalu dekat dengan kamera: lutsinar
      L.push(o);
    }
    if (this.bil++ % 8 === 0) L.sort((a, b) => b.j - a.j).forEach((o, i) => { o.urut = i; }); else L.sort((a, b) => a.urut - b.urut);
    L.forEach((o, i) => {
      const jalan = o.jenis !== 'diam', H = jalan ? D.jalan : D.duduk, k = Math.atan2(c.x - o.x, c.z - o.z); let az = ((k - o.h) % 6.28318 + 9.42478) % 6.28318 - 3.14159;
      const [cx, cy, balik] = this.sel(H, az, jalan ? o.watak : o.i, jalan ? Math.floor((this.masa * o.laju * .92 + o.fasa) * 8) % 8 : 0), w = H.lebar / H.helai[0], h = H.tinggi / H.helai[1], q = i * 4;
      this.aP[q] = o.x; this.aP[q + 1] = 0; this.aP[q + 2] = o.z; this.aP[q + 3] = (1 + o.pudar) * (jalan ? 1 : -1);
      this.aU[q] = (cx + (balik ? 1 : 0)) * w; this.aU[q + 1] = 1 - (cy + 1) * h; this.aU[q + 2] = balik ? -w : w; this.aU[q + 3] = h;
      const g = o.besar / H.skala; this.aS[q] = H.lebar * g; this.aS[q + 1] = H.tinggi * g * (jalan ? 1 : 1 + Math.sin(this.masa * 1.25 + o.fasa) * .0045); // nafas
      this.aS[q + 2] = jalan ? 0 : o.i >= 8 && o.i < 14 ? Math.sin(this.masa * .85 + o.fasa) * .055 : 0; this.aS[q + 3] = H.kaki * g; // ayunan halus semasa mengaji dan berzikir
    });
    for (const k of ['aP', 'aU', 'aS']) this.geo.attributes[k].needsUpdate = true; this.geo.instanceCount = L.length;
    this.mesh.material.uniforms.uNampak.value = this.nampak; this.pantul.material.uniforms.uNampak.value = this.nampak * .8; this.mesh.visible = true; this.pantul.visible = mutu <= 2;
  }
}
