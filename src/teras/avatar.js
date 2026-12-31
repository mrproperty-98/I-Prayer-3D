// Avatar: muat model GLB, kemaskan bahan, dan beri akses kepada tulang.
import * as THREE from 'three';
import { muatGLB, bacaGLB } from './muat.js';
import { Sasaran } from './sasaran.js';

const _v = new THREE.Vector3();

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
    m.kain = [];
    let puncak = null;
    m.akar.traverse(o => { if (o.isMesh || o.isGroup) puncak ||= o.userData.puncak; });
    m.akar.traverse(o => { if (o.isMesh && o.morphTargetInfluences && puncak) m.kain.push({ o, asal: Float32Array.from(o.morphTargetInfluences), had: puncak.map(p => 0.0016 / Math.max(p, 1e-6)) }); });
    m.lengkap = this.klipPerlu.every(k => m.klip.has(k)); // ada semua klip solat sendiri?
    m.adun = new THREE.AnimationMixer(m.akar);
    return m;
  }

  kemasBahan(b, o, m) {
    for (const t of [b.map, b.normalMap]) if (t) t.anisotropy = 4;
    if (b.name === 'BayangLantai') { b.depthWrite = false; b.transparent = true; b.toneMapped = false; return; }
    if (b.name === 'Kulit') {
      // cahaya meresap di bawah kulit: sempadan bayang jadi hangat, tidak kelabu
      b.onBeforeCompile = s => {
        s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          {float n=dot(normal,directionalLights[0].direction),w=smoothstep(-.35,.45,n)*(1.-smoothstep(.05,.75,n));
          reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*vec3(.075,.021,.010)*w*smoothstep(.10,.26,diffuseColor.r-diffuseColor.b);}
          #endif`);
      };
      b.customProgramCacheKey = () => 'Kulit';
    }
    if (b.name === 'KainAtas' || b.name === 'KainBawah') {
      b.normalScale.setScalar(0.42);
      const bawah = b.name === 'KainBawah';
      m.lubang ||= { uLut: { value: 0 }, uKakiA: { value: new THREE.Vector3() }, uKakiB: { value: new THREE.Vector3() } };
      b.onBeforeCompile = s => {
        Object.assign(s.uniforms, m.lubang);
        s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vDunia;\nvoid main() {')
          .replace('#include <project_vertex>', `#include <project_vertex>
            vDunia=(modelMatrix*vec4(transformed,1.)).xyz;
            ${bawah ? `// kain bawah diutamakan 2.4 cm dekat lantai supaya kaki tidak tembus
            {float d=.024*smoothstep(.22,.14,vDunia.y);vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-d/max(length(mvPosition.xyz),.1)),1.);gl_Position.z=q.z/q.w*gl_Position.w;}` : ''}`);
        s.fragmentShader = s.fragmentShader.replace('void main() {', `uniform float uLut;uniform vec3 uKakiA,uKakiB;varying vec3 vDunia;
          float lubang(vec3 f){vec3 a=normalize(cameraPosition-f),p=vDunia-f;float k=dot(p,a);return max(length(p-a*k),step(k,-.03));}
          void main() {`)
          .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.rgb*=mix(vec3(.80,.79,.87),vec3(1.),smoothstep(.45,.98,vColor.r)); // lipatan lebih dalam, sedikit sejuk`)
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          {float r=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse+=diffuseColor.rgb*r*r*r*.07;} // bulu halus kapas`)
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
    this.kini = m;
    if (!m.lengkap && sumber) { this.pandu = new Sasaran(sumber, m); this.akar.add(sumber.akar); this.pemacu = sumber; } else this.pemacu = m;
    this.akar.add(m.akar);
    this.akar.updateMatrixWorld(true);
  }

  kemaskini(dt, masa) {
    const kain = this.pemacu.kain;
    for (const k of kain) for (let i = 0; i < k.asal.length; i++) k.o.morphTargetInfluences[i] = k.asal[i];
    this.pemacu.adun.update(dt);
    for (const k of kain) {
      const w = k.o.morphTargetInfluences;
      for (let i = 0; i < w.length; i++) { const x = k.asal[i] = w[i], h = k.had[i]; w[i] = x > h ? x - h : x < -h ? x + h : 0; } // ambang lembut: tiada lompatan
    }
    // ayunan badan yang sangat halus supaya tidak nampak seperti patung
    const h = Math.min(1, Math.max(0, (this.titik('Head').y - 0.7) / 0.6)) * 0.7 + 0.3;
    this.akar.rotation.set((Math.sin(masa * .61) * .5 + Math.sin(masa * 1.07 + 1) * .3) * .005 * h, 0, (Math.sin(masa * .43 + 2) * .6 + Math.sin(masa * .89) * .3) * .005 * h);
    this.akar.updateMatrixWorld(true);
    this.pandu?.kemaskini();
    const l = this.pemacu.lubang;
    if (l) { l.uKakiA.value.copy(this.titik('LeftFoot')); l.uKakiB.value.copy(this.titik('RightFoot')); l.uLut.value += ((this.lutsinar ? 1 : 0) - l.uLut.value) * Math.min(1, dt * 5); }
  }

  titik(nama, sasar = new THREE.Vector3()) { const t = this.pemacu?.tulang[nama]; return t ? sasar.setFromMatrixPosition(t.matrixWorld) : sasar.set(0, 1, 0); }

  // kotak badan daripada tulang (lebih murah daripada mengira mesh)
  kotak(sasar = new THREE.Box3()) {
    sasar.makeEmpty();
    for (const n of ['Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Hips', 'LeftLowerLeg', 'RightLowerLeg', 'LeftLowerArm', 'RightLowerArm', 'LeftToes', 'RightToes', 'LeftMiddleDistal', 'RightMiddleDistal']) sasar.expandByPoint(this.titik(n, _v));
    sasar.max.y += 0.2; sasar.min.y = 0; sasar.min.x -= 0.09; sasar.max.x += 0.09; sasar.min.z -= 0.09; sasar.max.z += 0.09;
    return sasar;
  }
}
