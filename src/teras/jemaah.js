// Jemaah latar: sprite 2D sahaja (satu panggilan lukis, tiada model 3D).
// Tawaf bergerak lawan arah jam, Kaabah sentiasa di sebelah kiri orang yang bertawaf.
import * as THREE from 'three';
import { muatGambar, muatJSON } from './muat.js';
import { KIBLAT } from './haram.js';

const rawak = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(20270101);
// Susunan dari Kaabah: tawaf, orang solat sunat, orang duduk, kemudian kanak-kanak berlari paling belakang.
// Lelaki dan wanita di sisi berasingan, tidak bercampur. Sisi avatar sendiri sentiasa sama jantina dengannya (lihat cermin). Tiada sesiapa melintas di hadapan orang yang sedang solat.
const SEMPADAN = { l: [-12.5, -.7], w: [1.6, 12.5] }; // julat x bagi lelaki dan wanita, ruang kosong di tengah. Di skrin, x negatif di kanan
// solat sunat sendiri-sendiri: [jejari dari Kaabah, jarak antara orang, anjakan, penting]. Setiap orang pada rukun yang berlainan
const SOLAT_SENDIRI = [[24.3, 1.75, .2, 1], [25.7, 1.9, 1.1, 2], [27.1, 1.8, .5, 1]];
// satu rakaat: [helaian gerak, saat]. 11 = berdiri lurus. Rakaat kedua berakhir dengan duduk yang lebih lama.
const NAIK_SUJUD = [[7, .22], [6, .22], [5, .24], [4, .24]], TURUN_SUJUD = [[4, .24], [5, .24], [6, .24], [7, .22]];
const RAKAAT = [[0, 11], [1, .7], [2, .28], [3, 5], [2, .3], [11, 3], ...TURUN_SUJUD, [8, 5], [7, .3], [9, .3], [10, 3.4], [9, .3], [7, .3], [8, 5]];
const SOLAT = [...RAKAAT, ...NAIK_SUJUD, ...RAKAAT, [7, .3], [9, .3], [10, 12], [6, .3], [5, .3], [4, .3]], MASA_SOLAT = SOLAT.reduce((a, b) => a + b[1], 0);
const gerakSolat = t => { t = (t % MASA_SOLAT + MASA_SOLAT) % MASA_SOLAT; for (const [g, s] of SOLAT) { if (t < s) return g; t -= s; } return 0; };
// orang yang duduk: [x, z, nama pose, pilihan ke-, arah]. Arah null = menghadap Kaabah. Semua yang berdoa duduk.
const DIAM = [
  [-1.3, 10.3, 'doa', 0, null], [-2.9, 9.9, 'quran', 2, 34], [-4.2, 10.4, 'doa', 2, null], [-5.8, 9.7, 'quran', 0, -38], [-7.2, 10.5, 'zikir', 0, null], [-8.9, 10.0, 'doa', 4, null], [-10.6, 10.8, 'tahiyat', 0, null], [-12.2, 10.2, 'quran', 0, 16],
  [2.2, 10.3, 'doa', 1, null], [3.7, 9.9, 'quran', 1, -32], [5.0, 10.4, 'doa', 3, null], [6.5, 9.7, 'quran', 3, 36], [7.9, 10.5, 'zikir', 1, null], [9.5, 10.0, 'doa', 1, null], [11.2, 10.8, 'tahiyat', 1, null], [12.7, 10.2, 'quran', 3, -14],
  [-7.2, -13.5, 'quran', 0, 200], [-4.4, -15.2, 'doa', 4, null], [-9.8, -11.6, 'doa', 2, null], [5.4, -14.6, 'quran', 1, 150], [9.4, -11.8, 'doa', 1, null], [12.4, -8.2, 'doa', 3, null],
];
const JALUR = [[14.7, 22, 'l'], [15.8, 24, 'l'], [18.8, 29, 'l'], [19.9, 31, 'l'], [21.5, 33, 'w'], [22.6, 35, 'w']]; // jejari tawaf, bilangan orang. Wanita di laluan luar
const KAUM = { l: [0, 2, 4, 5], w: [1, 3] }; // nombor watak berjalan: m1, m2, m3, m4 dan w1, w2
// kanak-kanak berlari: [gelung, mula 0-1, laju m/s, watak]. Gelung = [x tengah, z tengah, separuh panjang, jejari selekoh, arah]
const GELUNG = [[-4.9, 7.2, 3.4, .75, 1], [6.3, 7.2, 3.4, .75, -1]], LARI = [[0, .05, 2.5, 0], [0, .17, 2.5, 1], [0, .6, 2.5, 0], [1, .02, 2.3, 2], [1, .14, 2.3, 3], [1, .55, 2.3, 3]]; // budak lelaki di sisi lelaki, budak perempuan di sisi wanita
function gelung([cx, cz, L, r, arah], s) { // kedudukan dan arah pada laluan berbentuk stadium
  const P = 4 * L + 2 * Math.PI * r; let d = ((arah > 0 ? s : 1 - s) % 1 + 1) % 1 * P, x, z, h; const B = Math.PI * r;
  if (d < 2 * L) { x = -L + d; z = -r; h = Math.PI / 2; } else if ((d -= 2 * L) < B) { const a = d / r; x = L + Math.sin(a) * r; z = -Math.cos(a) * r; h = Math.PI / 2 - a; } else if ((d -= B) < 2 * L) { x = L - d; z = r; h = -Math.PI / 2; } else { const a = (d - 2 * L) / r; x = -L - Math.sin(a) * r; z = Math.cos(a) * r; h = -Math.PI / 2 - a; }
  return [cx + x, cz + z, arah > 0 ? h : h + Math.PI, P];
}
const LALU = [[-52, 57, 30, .9], [-41, 30, 58, 1.0], [34, 57, 31, .95], [48, 31, 57, .85], [-36, 56, 33, .9], [152, 57, 45, .9]]; // sudut (negatif: sisi wanita, positif: sisi lelaki), dari jejari, ke jejari, laju

export class Jemaah {
  constructor(pentas, haram) { this.p = pentas; this.haram = haram; this.nampak = 0; this.sasar = 0; this.masa = 0; this.bil = 0; this.berhenti = true; this.cermin = 1; // -1: avatar wanita, sisi lelaki dan wanita bertukar
  }

  async muat() {
    const [d, jalan, duduk] = await Promise.all([muatJSON('data/jemaah.json'), muatGambar('aset/haram/jemaah_jalan-3.webp'), muatGambar('aset/haram/jemaah_duduk-3.webp')]);
    for (const t of [jalan, duduk]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; this.p.r.initTexture(t); }
    this.d = d; this.orang = []; const dewasa = d.jalan.dewasa, sel = (nama, ke) => d.duduk.isi.map((q, j) => (q[0] === nama ? j : -1)).filter(j => j >= 0)[ke];
    for (const [r, n, kaum] of JALUR) { const W = KAUM[kaum]; const a0 = rawak() * 7, laju = .84 + rawak() * .18; for (let i = 0; i < n; i++) this.orang.push({ jenis: 'tawaf', r: r + (rawak() - .5) * .4, a: a0 + (i + (rawak() - .5) * .6) / n * Math.PI * 2, w: laju / r, laju, W, watak: W[Math.floor(rawak() * W.length)], fasa: rawak(), besar: .95 + rawak() * .1, penting: i % 5 < 3 ? 1 : 2 }); }
    // elak dua orang berturut-turut dengan pakaian yang sama
    this.orang.forEach((o, i) => { if (i && this.orang[i - 1].watak === o.watak && (o.W.length > 2 || i % 5)) o.watak = o.W[(o.W.indexOf(o.watak) + 1 + i % (o.W.length - 1 || 1)) % o.W.length]; });
    LALU.forEach(([s, r0, r1, laju], i) => this.orang.push({ jenis: 'lalu', s: s * Math.PI / 180, r0, r1, laju, t: rawak(), watak: KAUM[s > 0 ? 'l' : 'w'][i % (s > 0 ? 4 : 2)], fasa: rawak(), besar: 1, penting: i % 2 + 1 }));
    DIAM.forEach(([x, z, pose, ke, h], n) => { const i = sel(pose, ke); this.orang.push({ jenis: 'diam', x, z, i, h: h === null ? Math.atan2(KIBLAT.x - x, KIBLAT.z - z) : h * Math.PI / 180, fasa: rawak() * 6.28, besar: .96 + rawak() * .08, balik: 0, pose, penting: n % 2 + 1 }); });
    // solat sunat: setiap orang memulakan solat pada masa sendiri, dengan kelajuan sendiri
    let bil = 0; for (const [kaum, [x0, x1]] of Object.entries(SEMPADAN)) SOLAT_SENDIRI.forEach(([r, jarak, mula, penting], b) => { const arah = kaum === 'l' ? -1 : 1, dekat = kaum === 'l' ? x1 : x0, jauh = kaum === 'l' ? x0 : x1;
      for (let i = 0; ; i++) {
        const x = dekat + arah * (mula + i * jarak + rawak() * .35); if (Math.abs(x) > Math.abs(jauh)) break; const q = r + (rawak() - .5) * .3, z = KIBLAT.z - Math.sqrt(q * q - x * x), asas = sel('gerak0', (kaum === 'w' ? 2 : 0) + (i + b) % 2);
        this.orang.push({ jenis: 'solat', kaum, x, z, asas, i: asas, h: Math.atan2(KIBLAT.x - x, KIBLAT.z - z), mula: (bil++ * .618034 % 1) * MASA_SOLAT, rentak: .88 + rawak() * .24, fasa: rawak() * 6.28, besar: .97 + rawak() * .06, pose: 'solat', penting });
      } });
    LARI.forEach(([g, t, laju, w], i) => this.orang.push({ jenis: 'lari', g: GELUNG[g], t, laju, watak: dewasa + w, fasa: rawak(), besar: 1, pudar: 1, penting: i % 3 < 2 ? 1 : 2 }));
    for (const o of this.orang) { o.bx = o.x; o.bh = o.h; }
    const n = this.orang.length, g = this.geo = new THREE.InstancedBufferGeometry(), at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.aP = at('aP', 4); this.aU = at('aU', 4); this.aS = at('aS', 4); this.aW = at('aW', 3); // kedudukan+pudar, sel uv, saiz+ayun+helaian
    const buat = (cermin) => {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...this.haram.u, tJ: { value: jalan }, tD: { value: duduk }, uNampak: { value: 0 } },
        vertexShader: `attribute vec4 aP,aU,aS;attribute vec3 aW;varying vec3 vC;varying vec2 vU;varying float vH,vP;varying vec3 vW;void main(){vec3 k=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);k=normalize(k);
          float y=position.y*aS.y;vec3 w=vec3(aP.x,${cermin ? '-.028-' : ''}(y-aS.w),aP.z)+k*(position.x*aS.x+aS.z*position.y*position.y*sign(aU.z));
          vU=vec2(aU.x+(position.x+.5)*aU.z,aU.y+position.y*aU.w);vH=step(0.,aP.w);vP=abs(aP.w);vW=w;vC=aW;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
        fragmentShader: `uniform sampler2D tJ,tD;varying vec3 vC;uniform vec3 uLangit,uMata,uMalam,uTepi;uniform float uNampak,uKabus;varying vec2 vU;varying float vH,vP;varying vec3 vW;
          void main(){vec4 t=vH>.5?texture2D(tJ,vU):texture2D(tD,vU);float a=t.a*(vP-1.)*uNampak;if(a<.01)discard;vec3 c=t.rgb*vC*(uLangit*1.02+uMata*.62+uMalam*1.05);float d=length(vW-cameraPosition);c=mix(c,uTepi*.9,1.-exp(-d*uKabus));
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
    const n = (siri * S.length + j) * helai.bingkai + bingkai; return [n % helai.lajur, Math.floor(n / helai.lajur), az < 0];
  }

  kemaskini(dt, mutu = 0) {
    if (!this.sedia || this.berhenti) return;
    if (this.nampak !== this.sasar) { const s = dt / .8; this.nampak = this.sasar > this.nampak ? Math.min(1, this.nampak + s) : Math.max(0, this.nampak - s); }
    if (!this.nampak && !this.sasar) { this.berhenti = true; this.mesh.visible = this.pantul.visible = false; return; }
    this.masa += dt; const c = this.p.kamera.position, had = mutu >= 3 ? 1 : 2, L = this.papan ||= [], D = this.d; L.length = 0;
    for (const o of this.orang) {
      if (o.jenis === 'tawaf') { o.a += o.w * dt; o.x = KIBLAT.x + Math.sin(o.a) * o.r; o.z = KIBLAT.z + Math.cos(o.a) * o.r; o.h = o.a + Math.PI / 2; o.pudar = 1; } else if (o.jenis === 'lalu') {
        const p = Math.abs(o.r1 - o.r0); o.t = (o.t + o.laju * dt / p) % 1; const r = o.r0 + (o.r1 - o.r0) * o.t, s = Math.PI + o.s; o.bx = KIBLAT.x + Math.sin(s) * r; o.z = KIBLAT.z + Math.cos(s) * r; o.bh = o.r1 < o.r0 ? s + Math.PI : s; o.pudar = Math.min(1, o.t * p / 1.5, (1 - o.t) * p / 1.5); }
      else if (o.jenis === 'lari') { const P = gelung(o.g, 0)[3]; o.t = (o.t + o.laju * dt / P) % 1; [o.bx, o.z, o.bh] = gelung(o.g, o.t); } else if (o.jenis === 'solat') o.i = o.asas + gerakSolat(this.masa * o.rentak + o.mula);
      if (o.jenis !== 'tawaf') { o.x = o.bx * this.cermin; o.h = o.bh * this.cermin; }
      if (o.penting > had) continue;
      o.j = (o.x - c.x) ** 2 + (o.z - c.z) ** 2; if (o.jenis !== 'tawaf' && o.jenis !== 'lalu') o.pudar = Math.min(1, Math.max(0, (o.j - 9) / 14)); // terlalu dekat dengan kamera: lutsinar
      L.push(o);
    }
    if (this.bil++ % 8 === 0) L.sort((a, b) => b.j - a.j).forEach((o, i) => { o.urut = i; }); else L.sort((a, b) => a.urut - b.urut);
    L.forEach((o, i) => {
      const jalan = o.jenis !== 'diam' && o.jenis !== 'solat', H = jalan ? D.jalan : D.duduk, k = Math.atan2(c.x - o.x, c.z - o.z); let az = ((k - o.h) % 6.28318 + 9.42478) % 6.28318 - 3.14159;
      const [cx, cy, balik] = this.sel(H, az, jalan ? o.watak : o.i, jalan ? Math.floor((this.masa * o.laju * (o.jenis === 'lari' ? .72 : .92) + o.fasa) * 8) % 8 : 0), w = H.lebar / H.helai[0], h = H.tinggi / H.helai[1], q = i * 4;
      this.aP[q] = o.x; this.aP[q + 1] = 0; this.aP[q + 2] = o.z; this.aP[q + 3] = (1 + o.pudar) * (jalan ? 1 : -1);
      this.aW.set(o.warna ||= Array(3).fill(.90 + rawak() * .12), i * 3);
      this.aU[q] = (cx + (balik ? 1 : 0)) * w; this.aU[q + 1] = 1 - (cy + 1) * h; this.aU[q + 2] = balik ? -w : w; this.aU[q + 3] = h;
      const g = o.besar / H.skala; this.aS[q] = H.lebar * g; this.aS[q + 1] = H.tinggi * g * (jalan ? 1 : 1 + Math.sin(this.masa * 1.25 + o.fasa) * .0045); // nafas
      this.aS[q + 2] = jalan ? 0 : o.pose === 'quran' || o.pose === 'zikir' ? Math.sin(this.masa * .85 + o.fasa) * .055 : 0; this.aS[q + 3] = H.kaki * g; // ayunan halus semasa mengaji dan berzikir
    });
    for (const k of ['aP', 'aU', 'aS', 'aW']) this.geo.attributes[k].needsUpdate = true; this.geo.instanceCount = L.length;
    this.mesh.material.uniforms.uNampak.value = this.nampak; this.pantul.material.uniforms.uNampak.value = this.nampak * .8; this.mesh.visible = true; this.pantul.visible = mutu <= 2;
  }
}
