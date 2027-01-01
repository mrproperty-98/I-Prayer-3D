// Burung merpati terbang di langit Masjidil Haram. Satu panggilan lukis untuk semua burung, tiada rangka 3D:
// kepak digerakkan dalam shader, dan laluan dikira daripada ruang langit yang benar-benar kelihatan pada skrin itu.
import * as THREE from 'three';
import { KIBLAT, PENJURU } from '../teras/haram.js';

const MATA = .84, TINGGI_KAABAH = 13.1, HAD = 20, antara = (a, b) => a + Math.random() * (b - a), _v = new THREE.Vector3();
// maks: burung serentak. sela: saat antara penerbangan. ramai: bilangan dalam kumpulan. siluet: gelap berlatar langit senja
const RENTAK = {
  pagi: { maks: 15, sela: [2.5, 6], kumpulan: .5, ramai: [3, 7], mula: 3, siluet: 1 },
  tengah: { maks: 15, sela: [3, 7], kumpulan: .5, ramai: [3, 7], mula: 3, siluet: 1 },
  petang: { maks: 8, sela: [6, 13], kumpulan: .4, ramai: [3, 5], mula: 2, siluet: .42 },
  malam: { maks: 1, sela: [40, 90], kumpulan: 0, ramai: [1, 1], mula: 0, siluet: .8 },
};

function bentuk() { // hadap +Z, rentang kepak 1. aK: kedudukan pada kepak (-1 hujung kiri .. 1 hujung kanan, 0 badan) dan kecerahan bulu
  const p = [], k = [], tri = (...v) => { for (const [x, y, z, s, w] of v) { p.push(x, y, z); k.push(s, w); } };
  const P = { muncung: [0, .012, .27, 0, .55], atas: [0, .052, .07, 0, .9], bawah: [0, -.045, .05, 0, .7], ki: [-.05, 0, .07, 0, .8], ka: [.05, 0, .07, 0, .8], ekor: [0, .008, -.17, 0, .7] };
  for (const s of ['ki', 'ka']) tri(P.muncung, P.atas, P[s], P.muncung, P.bawah, P[s], P.ekor, P.atas, P[s], P.ekor, P.bawah, P[s]);
  tri([0, .01, -.12, 0, .7], [-.075, .004, -.32, 0, .35], [.075, .004, -.32, 0, .35]); // ekor kipas
  for (const s of [-1, 1]) { const q = (u, z, w) => [s * .5 * u, .02, z, s * u, w]; // pangkal, siku, hujung
    tri(q(.05, .13, .95), q(.05, -.10, .75), q(.46, .17, 1), q(.46, .17, 1), q(.05, -.10, .75), q(.50, -.07, .7), q(.46, .17, 1), q(.50, -.07, .7), q(.80, -.06, .4), q(.46, .17, 1), q(.80, -.06, .4), q(1, -.03, .22)); }
  return [p, k];
}

export class Burung extends EventTarget {
  constructor(pentas, haram, lobi) {
    super(); Object.assign(this, { p: pentas, haram, lobi }); this.laluan = []; this.nampak = 0; this.tunggu = 0; this.masa = 0; this.mod = null; this.hidup = !matchMedia('(prefers-reduced-motion:reduce)').matches;
    const g = this.geo = new THREE.InstancedBufferGeometry(), [a, k] = bentuk(), at = (n, s) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(HAD * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b.array; };
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 2)); g.instanceCount = 0;
    this.aT = at('aT', 4); this.aG = at('aG', 4); this.aR = at('aR', 2); // tempat + saiz; arah, dongak, condong, lutsinar; sudut dan kekuatan kepak
    const m = this.bahan = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...haram.u, uSiluet: { value: .8 } },
      vertexShader: `attribute vec4 aT,aG;attribute vec2 aK,aR;varying vec3 vW;varying float vT,vA;
        void main(){vec3 p=position;float u=abs(aK.x),s=sign(aK.x);
          if(u>.0){float a=.16+aR.y*sin(aR.x),b=a*.55+aR.y*.75*sin(aR.x-1.05),d=min(u,.46)*.5,e=max(0.,u-.46)*.5;p.x=s*(d*cos(a)+e*cos(b));p.y+=d*sin(a)+e*sin(b);}
          else p.y-=aR.y*.03*sin(aR.x);
          float c=cos(aG.z),q=sin(aG.z);p.xy=vec2(c*p.x-q*p.y,q*p.x+c*p.y);c=cos(aG.y);q=sin(aG.y);p.yz=vec2(c*p.y+q*p.z,-q*p.y+c*p.z);c=cos(aG.x);q=sin(aG.x);p.xz=vec2(c*p.x+q*p.z,-q*p.x+c*p.z);
          vW=p*aT.w+aT.xyz;vT=aK.y;vA=aG.w;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: `uniform vec3 uLangit,uMata,uMalam,uArah,uTepi;uniform float uKabus,uSiluet;varying vec3 vW;varying float vT,vA;
        void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW)));float s=abs(dot(n,uArah));
          vec3 c=vec3(.11,.115,.13)*(.35+vT)*uSiluet*(uLangit*(.75+.25*abs(n.y))+uMata*s*.75+uMalam*.10);
          c=mix(c,uTepi*.9,1.-exp(-length(vW-cameraPosition)*(uKabus*1.3+.0012)));gl_FragColor=vec4(c,vA);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const o = this.mesh = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 1; o.visible = false; o.name = 'Burung'; pentas.babak.add(o);
  }

  // langit yang kelihatan, sebagai tangen sudut dari mata kamera
  langit() {
    const q = this.lobi.qKini || this.lobi.gubahan(), { lebar: w, tinggi: h } = this.p, r = this.lobi.ruang, K = PENJURU.map(([x, z]) => [(x - q.x) / (z + q.d), z + q.d]);
    return { d: q.d, f: q.f, sisi: Math.max(w / 2 - q.ox, w / 2 + q.ox) / q.f, atas: (h / 2 - q.oy - r.atasMenu) / q.f, // di bawah kad waktu solat: butang bulat di tengah tidak menutup seluruh langit
       kaabah: (TINGGI_KAABAH - MATA) / Math.min(...K.map(k => k[1])), kiri: Math.min(...K.map(k => k[0])), kanan: Math.max(...K.map(k => k[0])) };
  }

  // satu penerbangan: seekor atau sekumpulan kecil. Di hadapan Kaabah ia sentiasa lebih tinggi daripada bumbung Kaabah; kalau tidak, ia terbang di belakangnya
  terbang(mula = 0, paksa = null) {
    const L = this.langit(), R = RENTAK[this.mod] || RENTAK.tengah, kumpul = paksa === 'kumpulan' || paksa !== 'jauh' && Math.random() < R.kumpulan, baki = this.had - this.bil; if (baki < 1) return null;
    const lega = L.atas - L.kaabah, jenis = paksa === 'jauh' || !paksa && Math.random() < (lega > .09 ? .28 : .16) ? 'jauh' : lega > .09 ? (Math.random() < .62 ? 'depan' : 'belakang') : Math.random() < .55 ? 'sisi' : 'belakang';
    const D = { depan: () => antara(20, 36), sisi: () => antara(22, 32), belakang: () => antara(54, 66), // di belakang Kaabah, tetapi masih di dalam dataran supaya tidak terlindung oleh bangunan
       jauh: () => antara(135, 190) }[jenis](), saiz = { depan: 1.9, sisi: 1.9, belakang: 3.5, jauh: 5.6 }[jenis] * antara(.9, 1.1), had = saiz / D * .6 + .012;
    const [e0, e1] = jenis === 'depan' ? [L.kaabah + .035 + had, L.atas - had] : [Math.min(.24, L.atas - .06), Math.max(.27, Math.min(L.atas - had, jenis === 'jauh' ? .34 : .46))], e = antara(e0, Math.max(e0, e1)), n = Math.min(baki, kumpul ? Math.round(antara(...R.ramai)) : jenis === 'jauh' && Math.random() < .4 ? 2 : 1);
    const X = D * L.sisi + saiz * 3, arah = Math.random() < .5 ? 1 : -1, laju = antara(7.5, 10.5) * (jenis === 'jauh' ? 1.25 : jenis === 'depan' ? .62 : jenis === 'sisi' ? .5 : 1);
    // 'sisi': langit di atas Kaabah sempit (telefon melintang), jadi burung masuk dari tepi dan naik keluar sebelum sampai ke Kaabah, atau sebaliknya
    const F = { jenis, D, e, e0, e1: Math.max(e0, e1), naik: antara(-.25, .45) * Math.max(0, e1 - e0) * .5, X, arah, laju, t: mula, panjang: 2 * X / laju, lengkung: antara(.02, .10) * D, fasa: antara(0, 6.28), saiz, d: L.d, burung: [] };
    if (jenis === 'sisi') { const sebelah = Math.random() < .5 ? 1 : -1, luar = L.sisi + had * 2, dalam = Math.max(Math.abs(L.kiri), Math.abs(L.kanan)) + .05 + had * 2, turun = Math.random() < .3, a = [sebelah * luar * D, antara(.24, .30)], b = [sebelah * antara(dalam, (dalam + luar) / 2) * D, L.atas + had * 2]; F.jalur = turun ? [b, a] : [a, b]; F.X = Math.hypot(b[0] - a[0], (b[1] - a[1]) * D) / 2; F.panjang = 2 * F.X / laju; F.e0 = .1; F.arah = Math.sign(a[0] - b[0]) * (turun ? -1 : 1); }
    for (let i = 0; i < n; i++) { const b = Math.ceil(i / 2), s = i % 2 ? 1 : -1; F.burung.push({ ekor: b * antara(.9, 1.5) * saiz, sisi: s * b * antara(.55, 1.05) * saiz, tinggi: antara(-.55, .55) * saiz * (i ? 1 : 0), fasa: antara(0, 6.28), kadar: antara(3.5, 4.7) * 6.283 * (jenis === 'depan' ? 1.08 : 1), luncur: antara(0, 9), besar: antara(.92, 1.08) }); }
    this.laluan.push(F); return F;
  }
  get bil() { return this.laluan.reduce((a, l) => a + l.burung.length, 0); }
  get had() { return Math.min(HAD, Math.ceil((RENTAK[this.mod] || RENTAK.tengah).maks * (this.ringan ? .6 : 1))); }

  tukar(mod) { // pertukaran siang ke malam: burung sedia ada menghilang perlahan, kemudian rentak baharu
    const R = RENTAK[mod] || RENTAK.tengah, dulu = this.mod; this.mod = mod; if (dulu) for (const l of this.laluan) if (mod === 'malam' || this.bil > this.had) l.pudar ??= 1;
    this.tunggu = antara(...R.sela); if (!dulu || dulu === 'malam') for (let i = 0; i < R.mula; i++) this.terbang(antara(.2, .4) * (i ? 1.5 : 1), i === 1 ? 'jauh' : 'kumpulan'); // ada burung sejak awal, bukan langit kosong
  }

  kemaskini(dt, { aktif, mod, mutu = 0 }) {
    aktif &&= this.hidup; this.ringan = mutu >= 3; this.nampak = aktif ? Math.min(1, this.nampak + dt / .9) : Math.max(0, this.nampak - dt / .5);
    if (!this.nampak) { if (this.mesh.visible) { this.mesh.visible = false; this.laluan.length = 0; this.mod = null; } return; } // lobi tidak dipaparkan: tiada pengiraan langsung
    if (this.mod !== mod && aktif) this.tukar(mod); const R = RENTAK[this.mod] || RENTAK.tengah; this.masa += dt; this.bahan.uniforms.uSiluet.value += (R.siluet - this.bahan.uniforms.uSiluet.value) * Math.min(1, dt * 1.5);
    if (aktif && (this.tunggu -= dt) <= 0) { this.terbang(); this.tunggu = antara(...R.sela); }
    let i = 0; const T = this.aT, G = this.aG, A = this.aR;
    for (const l of this.laluan) {
      const dulu = l.t; l.t += dt / l.panjang; if (l.pudar !== undefined) l.pudar = Math.max(0, l.pudar - dt / 2);
      if (dulu < .2 && l.t >= .2 && l.jenis !== 'jauh' && l.pudar === undefined) this.dispatchEvent(new CustomEvent('lalu', { detail: { pan: l.arah * .6, ramai: l.burung.length, jenis: l.jenis } }));
      for (const b of l.burung) {
        if (i >= HAD) break; const s = l.t - b.ekor / (2 * l.X), goyang = Math.sin(this.masa * .7 + b.fasa) * .22 * l.saiz, e = THREE.MathUtils.clamp(l.e + l.naik * (s - .5) * 2 + Math.sin(s * 5 + l.fasa) * .008, l.e0, l.e1), lk = Math.sin(Math.PI * s + l.fasa * .2);
        // arah skrin kanan ialah x negatif
        const J = l.jalur, x = J ? J[0][0] + (J[1][0] - J[0][0]) * s - b.sisi * .5 * l.arah : -l.arah * (-l.X + 2 * l.X * s), z = l.D - l.d + l.lengkung * Math.abs(lk) + Math.abs(b.sisi) * .6, dz = z + l.d, y = Math.max(MATA + dz * l.e0, MATA + dz * (J ? J[0][1] + (J[1][1] - J[0][1]) * s * s : e) + b.tinggi * .8 + goyang), q = i * 4;
        T[q] = x; T[q + 1] = y; T[q + 2] = z; T[q + 3] = l.saiz * b.besar;
        const g = (this.masa + b.luncur) % 5.2, kuat = .16 + .56 * THREE.MathUtils.smoothstep(Math.abs(g - 2.6), .35, .85); // kepak, kemudian meluncur sekejap
        G[q] = -l.arah * Math.PI / 2 + Math.cos(Math.PI * s) * .10; G[q + 1] = (J ? Math.atan2((J[1][1] - J[0][1]) * l.D * 2 * s, Math.abs(J[1][0] - J[0][0])) * .7 : .06) + Math.cos(this.masa * .7 + b.fasa) * .05; G[q + 2] = Math.sin(this.masa * .5 + b.fasa) * .16; G[q + 3] = this.nampak * (l.pudar ?? 1) * Math.min(1, Math.max(0, s * l.X * .8), Math.max(0, (1 - s) * l.X * .8));
        b.sudut = (b.sudut ?? b.fasa) + dt * b.kadar * (.35 + kuat); A[i * 2] = b.sudut; A[i * 2 + 1] = kuat; i++;
      }
    }
    this.laluan = this.laluan.filter(l => l.t - Math.max(...l.burung.map(b => b.ekor)) / (2 * l.X) < 1 && l.pudar !== 0);
    for (const k of ['aT', 'aG', 'aR']) this.geo.attributes[k].needsUpdate = true; this.geo.instanceCount = i; this.mesh.visible = i > 0 || aktif;
  }
}
