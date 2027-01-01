// Avatar: muat model GLB, kemaskan bahan, dan beri akses kepada tulang.
import * as THREE from 'three';
import { muatGLB, bacaGLB } from './muat.js';
import { Sasaran } from './sasaran.js';
import { tambahKlipDuduk } from './duduk.js';

const TUMIT = { value: 0 }, _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _e = new THREE.Euler();

// Rupa clayman: tanah liat halus dan porselin. Warna seragam, kilauan lembut, alun tangan yang sangat halus pada permukaan.
// Tekstur asal kulit hanya dipakai untuk garis buku jari, kuku dan tapak tangan. Tiada kos tekstur tambahan.
const LIAT = { Kulit: [.66, .475, .36, .46], Muka: [.66, .475, .36, .44], Songkok: [.022, .024, .032, .62], Serban: [.80, .775, .73, .62], Rambut: [.040, .034, .032, .66] }; // merah, hijau, biru (linear), kekasaran
// Rambut lelaki: garis rambut dikira pada permukaan kepala (meter dari tulang kepala), jadi tepinya licin dan ia kelihatan di bawah serban dan songkok.
// Nilai positif di dalam rambut: garis dahi dan pelipis, jambang, lengkung keliling telinga dan tengkuk
const GARIS_RAMBUT = `float garisRambut(vec3 p){
  float depan=mix(.019,.120,smoothstep(.062,.112,p.y))-p.z;
  float bawah=p.y-(p.z>-.020?.012:mix(.012,-.030,smoothstep(-.020,-.070,p.z)))-.005*smoothstep(.03,.0,abs(p.x));
  float telinga=(length(vec2((p.z+.016)/.0235,(p.y-.018)/.0375))-1.)*.0235;
  return min(min(depan,bawah),telinga);}`;
function tanahLiat(b, o, rambut) {
  const [r, g, c, k] = LIAT[b.name], ada = !!b.map, kulit = b.name === 'Kulit' || b.name === 'Muka'; b.color.setRGB(r, g, c); b.roughness = k; b.roughnessMap = null; b.metalnessMap = null; b.sheen = 0; if (b.normalMap) b.normalScale.setScalar(.7);
  const kepala = rambut && o.skeleton?.boneInverses[o.skeleton.bones.findIndex(t => t.name === 'Head')]; // kedudukan asal setiap titik dari tulang kepala
  const tumit = b.name === 'Kulit' && o.skeleton?.boneInverses[o.skeleton.bones.findIndex(t => t.name === 'RightFoot')];
  const skala = o.skeleton?.boneInverses[0]?.elements[0] || 1;
  b.onBeforeCompile = s => {
    s.uniforms.uSkala = { value: skala };
    s.vertexShader = s.vertexShader.replace('void main() {', 'uniform float uSkala;varying vec3 vRehat;\nvoid main() {\nvRehat=position*uSkala;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vRehat;float uKain=0.;
      vec3 alun(vec3 p){return vec3(sin(p.y*1.7+sin(p.z*1.3)*1.6),sin(p.z*1.9+sin(p.x*1.1)*1.7),sin(p.x*1.6+sin(p.y*1.4)*1.5));}
      void main() {`)
      .replace('#include <map_fragment>', ada ? `{vec3 t=texture2D(map,vMapUv).rgb;float l=dot(t,vec3(.4,.45,.15));diffuseColor.rgb*=clamp(mix(1.,l/.36,.62),.55,1.22);
        // manset (lengan dalam wanita) dilukis putih dalam tekstur yang sama: mesti kekal pakaian, bukan kulit
        uKain=(1.-smoothstep(.03,.09,t.r-t.b))*smoothstep(.45,.62,l);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.795,.75),uKain);}` : '#include <map_fragment>')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 h=alun(vRehat*210.)*.022+alun(vRehat.zxy*560.)*.014;normal=normalize(normal+h);}`)
      .replace('#include <color_fragment>', `#ifdef USE_COLOR_ALPHA
        {float a=vColor.r;diffuseColor.rgb*=mix(vec3(.50,.36,.31),vec3(1.),smoothstep(.20,.97,a));}
        #elif defined(USE_COLOR)
        {float a=vColor.r;diffuseColor.rgb*=mix(vec3(.50,.36,.31),vec3(1.),smoothstep(.20,.97,a));}
        #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.55,.15)))${kulit ? '*mix(vec3(1.16,.96,.82),vec3(1.),uKain)' : ''},reflectedLight.indirectDiffuse,${kulit ? .5 : .15})*.76;reflectedLight.directDiffuse*=1.14;
        #if defined(USE_COLOR_ALPHA) || defined(USE_COLOR)
        {float a=smoothstep(.45,.98,vColor.r);reflectedLight.directSpecular*=a;reflectedLight.indirectSpecular*=a;} // tiada kilat di dalam lubang hidung dan telinga
        #endif
        ${kulit ? '' : 'reflectedLight.indirectSpecular=vec3(dot(reflectedLight.indirectSpecular,vec3(.3,.5,.2)));'}
        ${kulit ? `#if NUM_DIR_LIGHTS > 0
        {float n=dot(normal,directionalLights[0].direction),w=smoothstep(-.45,.4,n)*(1.-smoothstep(.0,.8,n)); // cahaya meresap di sempadan bayang
        reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.085,.040,.024)*w*(1.-uKain);}
        #endif` : ''}`);
    if (kepala) tambahRambut(s, kepala);
    if (tumit) {
      Object.assign(s.uniforms, { uKaki: { value: tumit }, uTumit: TUMIT }); s.vertexShader = s.vertexShader.replace('void main() {', 'uniform mat4 uKaki;varying vec3 vKaki;\nvoid main() {\nvKaki=(uKaki*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uTumit;varying vec3 vKaki;\nvoid main() {\nif(uTumit>.5&&abs(vKaki.x)<.08&&abs(vKaki.y)<.10&&vKaki.z<-.004)discard;');
    }
  };
  b.customProgramCacheKey = () => 'Liat' + b.name + (kepala ? 'Rambut' : '');
}
function tambahRambut(s, kepala) {
  s.uniforms.uKepala = { value: kepala };
  s.vertexShader = s.vertexShader.replace('void main() {', `uniform mat4 uKepala;varying vec3 vKepala;\n${GARIS_RAMBUT}\nvoid main() {\nvKepala=(uKepala*vec4(position,1.)).xyz;`)
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=objectNormal*.0042*smoothstep(-.001,.013,garisRambut(vKepala))/uSkala;'); // rambut pendek yang berisi, bukan cat
  s.fragmentShader = s.fragmentShader.replace('varying vec3 vRehat;', `varying vec3 vRehat,vKepala;float uRambut=0.;\n${GARIS_RAMBUT}\n`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.58,uRambut);')
    .replace('#include <map_fragment>', `{vec3 p=vKepala;float h=sin(atan(p.x,p.z+.012)*120.+sin(p.y*95.)*1.6),d=garisRambut(p)+h*.0006;
      uRambut=smoothstep(-.0008,mix(.0022,.011,smoothstep(.004,-.024,p.y)),d); // tengkuk memudar, pelipis lebih jelas
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.038,.031,.028)*(1.+h*.10),uRambut);}`)
    .replace('normal=normalize(normal+h);', `normal=normalize(normal+h*(1.-uRambut));
        float q=atan(vKepala.x,vKepala.z+.012)*64.+sin(vKepala.y*85.)*1.5;vec3 sisi=normalize(cross((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal)+1e-4);
        normal=normalize(normal+sisi*(cos(q)*.13+cos(q*2.3+1.)*.07)*uRambut);`);
}

export class Avatar {
  constructor(babak, klipPerlu = []) { this.babak = babak; this.klipPerlu = klipPerlu; this.simpanan = new Map(); this.kini = null; this.akar = new THREE.Group(); babak.add(this.akar); }

  async muat(info, lapor) {
    let j = this.simpanan.get(info.id);
    if (!j) {
      j = (async () => this.sedia(info, info.bait ? await bacaGLB(info.bait) : await muatGLB(info.url, { saiz: info.saiz, lapor })))();
      this.simpanan.set(info.id, j);
      j.catch(() => this.simpanan.delete(info.id));
    }
    return j;
  }

  // Model dengan klip sendiri dimainkan terus. Model tanpa klip dipandu oleh gerakan avatar asal (lihat sasaran.js).
  async sedia(info, gltf) {
    const m = { info, akar: gltf.scene, klip: new Map(gltf.animations.map(k => [k.name, k])), tulang: {} };
    m.akar.traverse(o => {
      if (o.isBone || o.isObject3D && !o.isMesh) m.tulang[o.name] ||= o;
      if (!o.isMesh) return;
      o.frustumCulled = false;
      for (const b of [].concat(o.material)) this.kemasBahan(b, o, m);
      if (o.material.name === 'BayangLantai') { o.renderOrder = 2; o.castShadow = o.receiveShadow = false; } else { o.castShadow = true; o.receiveShadow = true; }
    });
    // kain: bentuk campuran yang kesannya bawah 1.6 mm dilangkau supaya GPU telefon tidak dibebani
    if (m.akar.getObjectByName('Serban')) m.akar.getObjectByName('Serban').visible = false; // asal: songkok. Lihat tutupKepala
    m.kain = [];
    let puncak = null;
    m.akar.traverse(o => { if (o.isMesh || o.isGroup) puncak ||= o.userData.puncak; });
    m.akar.traverse(o => { if (o.isMesh && o.morphTargetInfluences && puncak) m.kain.push({ o, asal: Float32Array.from(o.morphTargetInfluences), had: puncak.map(p => 0.0016 / Math.max(p, 1e-6)) }); });
    m.lengkap = this.klipPerlu.every(k => m.klip.has(k)); // ada semua klip solat sendiri?
    tambahKlipDuduk(m.klip);
    m.adun = new THREE.AnimationMixer(m.akar);
    return m;
  }

  kemasBahan(b, o, m) {
    for (const t of [b.map, b.normalMap]) if (t) t.anisotropy = 4;
    if (b.name === 'BayangLantai') { b.depthWrite = false; b.transparent = true; b.toneMapped = false; return; }
    if (b.name === 'Kulit' || b.name === 'Muka' || b.name === 'Songkok' || b.name === 'Serban' || b.name === 'Rambut') return tanahLiat(b, o, b.name === 'Muka' && !!m.akar.getObjectByName('Rambut'));
    if (b.name === 'KainAtas' || b.name === 'KainBawah') {
      b.normalScale.setScalar(0.2); b.roughness = .6; b.envMapIntensity = 1.05;
      const bawah = b.name === 'KainBawah';
      m.lubang ||= { uLut: { value: 0 }, uKakiA: { value: new THREE.Vector3() }, uKakiB: { value: new THREE.Vector3() } };
      b.onBeforeCompile = s => {
        Object.assign(s.uniforms, m.lubang);
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vDunia,vRehat;\nvoid main() {\nvRehat=(mat3(modelMatrix)*position);')
          .replace('#include <project_vertex>', `#include <project_vertex>
            vDunia=(modelMatrix*vec4(transformed,1.)).xyz;
            ${bawah ? `// kain bawah diutamakan 2.4 cm dekat lantai supaya kaki tidak tembus
            {float d=.024*smoothstep(.22,.14,vDunia.y);vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-d/max(length(mvPosition.xyz),.1)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}` : ''}`);
        s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uLut;uniform vec3 uKakiA,uKakiB;varying vec3 vDunia,vRehat;
          // lipatan kain halus yang diarca: alur panjang mengikut jatuhan kain, mengecil dan hilang secara semula jadi
          float lipat(vec3 p){float y=p.y,q=p.x*58.+p.z*44.+sin(y*9.+p.x*6.)*1.5+sin(y*19.-p.z*8.)*.5,k=smoothstep(.05,.9,.5+.5*sin(y*7.+p.x*11.+p.z*9.+2.)),m=smoothstep(.1,.95,.5+.5*sin(y*10.5-p.x*14.+.6));return sin(q)*abs(sin(q*.5+.7))*k+sin(q*1.9+y*13.)*.55*m;}
          float lubang(vec3 f){vec3 a=normalize(cameraPosition-f),p=vDunia-f;float k=dot(p,a);return max(length(p-a*k),step(k,-.03));}
          void main() {`)
          .replace('#include <color_fragment>', `#include <color_fragment>
          {float l=dot(diffuseColor.rgb,vec3(.25,.6,.15));diffuseColor.rgb=mix(vec3(l)*vec3(1.015,.985,.93),diffuseColor.rgb,.15)*.99;} // porselin mutiara, tidak kebiruan
          diffuseColor.rgb*=mix(vec3(.66,.63,.62),vec3(1.),smoothstep(.40,.98,vColor.r)); // lipatan dalam dan hangat seperti arca`)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {float r=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse=mix(vec3(dot(reflectedLight.indirectDiffuse,vec3(.3,.55,.15))),reflectedLight.indirectDiffuse,.28)*.80+diffuseColor.rgb*r*r*r*.06;reflectedLight.directDiffuse*=1.10;} // cahaya langit tidak membirukan porselin`)
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          {vec3 u=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,s=cross(u,normal);normal=normalize(normal+s*lipat(vRehat)*.19);}`)
          .replace('#include <map_fragment>', `#include <map_fragment>
          if(uLut>.001){float l=mix(1.,.16+.84*smoothstep(.10,.16,min(lubang(uKakiA),lubang(uKakiB))),uLut);
            float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(l<g)discard;}`);
      };
      b.customProgramCacheKey = () => b.name;
    }
  }

  // tukar model yang dipaparkan
  async pakai(m, sumber) {
    if (this.kini) this.akar.remove(this.kini.akar);
    this.pandu?.lepas(); this.pandu = null;
    this.kini = m; this.simpanNafas?.clear(); this.tutupKepala();
    if (!m.lengkap && sumber) { this.pandu = new Sasaran(sumber, m); this.akar.add(sumber.akar); this.pemacu = sumber; } else this.pemacu = m;
    this.akar.add(m.akar);
    this.akar.updateMatrixWorld(true);
  }

  // tambahan: gerakan lengan sementara di atas klip (Pocket Qibla). Dipulihkan sebelum klip dikira semula, jadi klip asal tidak berubah
  kemaskini(dt, masa) {
    this.tambahan?.pulih();
    const kain = this.pemacu.kain;
    for (const k of kain) for (let i = 0; i < k.asal.length; i++) k.o.morphTargetInfluences[i] = k.asal[i];
    this.pemacu.adun.update(dt);
    for (const k of kain) {
      const w = k.o.morphTargetInfluences;
      for (let i = 0; i < w.length; i++) { const x = k.asal[i] = w[i], h = k.had[i]; w[i] = x > h ? x - h : x < -h ? x + h : 0; } // ambang lembut: tiada lompatan
    }
    this.bernafas(masa); this.tambahan?.guna();
    // ayunan badan yang sangat halus supaya tidak nampak seperti patung
    const h = Math.min(1, Math.max(0, (this.titik('Head').y - 0.7) / 0.6)) * 0.7 + 0.3;
    this.akar.rotation.set((Math.sin(masa * .61) * .5 + Math.sin(masa * 1.07 + 1) * .3) * .005 * h, 0, (Math.sin(masa * .43 + 2) * .6 + Math.sin(masa * .89) * .3) * .005 * h);
    this.akar.updateMatrixWorld(true);
    this.pandu?.kemaskini();
    const l = this.pemacu.lubang;
    if (l) { l.uKakiA.value.copy(this.titik('LeftFoot')); l.uKakiB.value.copy(this.titik('RightFoot')); l.uLut.value += ((this.lutsinar ? 1 : 0) - l.uLut.value) * Math.min(1, dt * 5); }
    this.sorokTumit();
  }

  // lelaki duduk dengan kaki kanan ditegakkan: hujung tumit berada di atas kain seluar, jadi ia tidak dilukis dan kain nampak bersambung
  sorokTumit() {
    const k = this.pemacu.tulang.RightFoot; if (!k) return; const had = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
    TUMIT.value = this.pemacu.info.jantina === 'wanita' || this.lutsinar ? 0 : had(.45, .33, this.titik('Hips', _v).y) * had(.10, .14, k.localToWorld(_v.set(0, -.04, -.04)).y);
  }

  // nafas dan gerak lengan halus di lobi sahaja. Ditambah di atas klip, jadi gerakan solat tidak berubah
  bernafas(masa) {
    const T = this.pemacu.tulang, n = this.nafasKini = (this.nafasKini || 0) + ((this.nafas || 0) - (this.nafasKini || 0)) * .06, S = this.simpanNafas ||= new Map(); if (n < .002 && !S.size) return;
    const a = Math.sin(masa * 1.35), b = Math.sin(masa * 1.35 - .5), c = Math.sin(masa * .47 + 1);
    for (const [k, x, z] of [['Chest', -.011 * a, 0], ['UpperChest', -.010 * a, 0], ['Neck', .014 * a + .006 * c, 0], ['Head', .010 * c, .006 * c], ['LeftUpperArm', .012 * b, .007 * b], ['RightUpperArm', .012 * b, -.007 * b], ['LeftLowerArm', -.010 * b, 0], ['RightLowerArm', -.010 * b, 0]]) {
      const t = T[k]; if (!t) continue; let s = S.get(t); if (!s) S.set(t, s = { asal: t.quaternion.clone(), tulis: t.quaternion.clone() });
      if (!t.quaternion.equals(s.tulis)) s.asal.copy(t.quaternion); // klip sudah menulis nilai baharu
      t.quaternion.copy(s.asal).multiply(_q.setFromEuler(_e.set(x * n, 0, z * n))); s.tulis.copy(t.quaternion);
    }
    // buka lengan sedikit supaya tangan yang menadah nampak dari belakang. Putaran pada paksi dunia: [tulang, x, y, z] radian
    for (const [k, x, y, z] of [['UpperArm', -.03, .05, .07], ['LowerArm', -.04, .12, .04]]) for (const [s, m] of [['Left', 1], ['Right', -1]]) {
      const t = T[s + k]; if (!t) continue; t.parent.updateWorldMatrix(true, false); t.parent.getWorldQuaternion(_p); _q.setFromEuler(_e.set(x * n, y * m * n, z * m * n)); t.quaternion.premultiply(_p.clone().invert().multiply(_q).multiply(_p)); S.get(t).tulis.copy(t.quaternion); t.updateMatrixWorld(true);
    }
    if (n < .002) { for (const [t, s] of S) if (t.quaternion.equals(s.tulis)) t.quaternion.copy(s.asal); S.clear(); }
  }

  // serban atau songkok: dua mesh pada tulang kepala yang sama, satu sahaja dilukis
  tutupKepala(k = this.kepala) { this.kepala = k || 'songkok'; for (const m of [this.kini, this.pemacu]) { const s = m?.akar.getObjectByName('Serban'), g = m?.akar.getObjectByName('Songkok'); if (s) { s.visible = this.kepala === 'serban'; if (g) g.visible = !s.visible; const r = m.akar.getObjectByName('Rambut'); if (r) r.visible = false; } /* rambut kini sebahagian daripada kepala: lihat tambahRambut */ } }

  titik(nama, sasar = new THREE.Vector3()) { const t = this.pemacu?.tulang[nama]; return t ? sasar.setFromMatrixPosition(t.matrixWorld) : sasar.set(0, 1, 0); }

  // kotak badan daripada tulang (lebih murah daripada mengira mesh)
  kotak(sasar = new THREE.Box3()) {
    sasar.makeEmpty();
    for (const n of ['Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Hips', 'LeftLowerLeg', 'RightLowerLeg', 'LeftLowerArm', 'RightLowerArm', 'LeftToes', 'RightToes', 'LeftMiddleDistal', 'RightMiddleDistal']) sasar.expandByPoint(this.titik(n, _v));
    sasar.max.y += 0.2; sasar.min.y = 0; sasar.min.x -= 0.09; sasar.max.x += 0.09; sasar.min.z -= 0.09; sasar.max.z += 0.09;
    return sasar;
  }
}
