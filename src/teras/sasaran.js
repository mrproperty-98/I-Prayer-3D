// Pindah gerakan ke model 3D profesional (Mixamo, Unreal, VRM, Character Creator, dsb.).
// Gerakan solat asal kekal sumbernya; model baru hanya meniru putaran tulang.
import * as THREE from 'three';

const BAHAGIAN = { // nama humanoid kita -> pola nama tulang yang biasa ditemui
  Hips: ['hips', 'pelvis', 'jbipchips', 'ccbasehip', 'hip'],
  Spine: ['spine', 'spine01', 'jbipcspine', 'ccbasewaist'], Chest: ['chest', 'spine1', 'spine02', 'jbipcchest', 'ccbasespine01'],
  UpperChest: ['upperchest', 'spine2', 'spine03', 'spine04', 'jbipcupperchest', 'ccbasespine02'], Neck: ['neck', 'neck01', 'jbipcneck', 'ccbasenecktwist01'], Head: ['head', 'jbipchead', 'ccbasehead'],
};
const SISI = {
  UpperArm: ['upperarm', 'arm'], LowerArm: ['lowerarm', 'forearm'], Hand: ['hand'], UpperLeg: ['upperleg', 'upleg', 'thigh'], LowerLeg: ['lowerleg', 'leg', 'calf'], Foot: ['foot'], Toes: ['toes', 'toebase', 'ball', 'toe'],
};
const JARI = { Thumb: ['thumb'], Index: ['index'], Middle: ['middle', 'mid'], Ring: ['ring'], Little: ['little', 'pinky'] };

const bersih = n => n.toLowerCase().replace(/mixamorig\d*/g, '').replace(/[^a-z0-9]/g, '');

export function petaTulang(tulang) {
  const semua = {};
  for (const t of tulang) semua[bersih(t.name)] ||= t;
  const cari = (...n) => { for (const k of n) if (semua[k]) return semua[k]; return null; };
  const peta = {};
  for (const [k, pola] of Object.entries(BAHAGIAN)) { const t = cari(...pola); if (t) peta[k] = t; }
  for (const [S, s] of [['Left', 'l'], ['Right', 'r']]) {
    const kata = S.toLowerCase(), bentuk = p => [kata + p, p + kata, p + s, s + p, `jbip${s}${p}`, `ccbase${s}${p}`];
    for (const [k, pola] of Object.entries(SISI)) { const t = cari(...pola.flatMap(bentuk)); if (t) peta[S + k] = t; }
    for (const [J, pola] of Object.entries(JARI)) {
      const ruas = J === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'];
      ruas.forEach((r, i) => {
        const t = cari(...pola.flatMap(p => [kata + p + r.toLowerCase(), `${kata}hand${p}${i + 1}`, `${p}0${i + 1}${s}`, `${p}${i + 1}${s}`, `${s}${p}${i + 1}`, `jbip${s}${p}${i + 1}`, `ccbase${s}${p}${i + 1}`]));
        if (t) peta[S + J + r] = t;
      });
    }
  }
  return peta;
}

const ANAK = { Hips: 'Spine', Spine: 'Chest', Chest: 'UpperChest', UpperChest: 'Neck', Neck: 'Head', UpperArm: 'LowerArm', LowerArm: 'Hand', Hand: 'MiddleProximal', UpperLeg: 'LowerLeg', LowerLeg: 'Foot', Foot: 'Toes' };
const seterusnya = n => {
  if (ANAK[n]) return ANAK[n];
  const m = n.match(/^(Left|Right)(.+)$/); if (!m) return null;
  if (ANAK[m[2]]) return m[1] + ANAK[m[2]];
  const j = m[2].match(/^(Thumb|Index|Middle|Ring|Little)(.+)$/); if (!j) return null;
  const r = j[1] === 'Thumb' ? ['Metacarpal', 'Proximal', 'Distal'] : ['Proximal', 'Intermediate', 'Distal'], i = r.indexOf(j[2]);
  return i >= 0 && i < 2 ? m[1] + j[1] + r[i + 1] : null;
};

const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _s = new THREE.Vector3();

export class Sasaran {
  constructor(sumber, sasar) {
    this.sumber = sumber; this.sasar = sasar;
    const tulang = []; let kulit = null;
    sasar.akar.traverse(o => { if (o.isBone) tulang.push(o); if (o.isSkinnedMesh) kulit ||= o; });
    if (!kulit) throw new Error('Model ini tiada rangka (skeleton). Eksport semula GLB dengan rig humanoid.');
    kulit.skeleton.pose();
    this.peta = petaTulang(tulang);
    const wajib = ['Hips', 'Head', 'LeftUpperArm', 'LeftLowerArm', 'LeftHand', 'LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot', 'RightUpperArm', 'RightLowerArm', 'RightHand', 'RightUpperLeg', 'RightLowerLeg', 'RightFoot'];
    const hilang = wajib.filter(n => !this.peta[n]);
    if (hilang.length) throw new Error('Tulang tidak dikenali: ' + hilang.join(', '));
    // sumber hanya memandu, tidak dilihat
    this.disorok = [];
    sumber.akar.traverse(o => { if (o.isMesh && o.visible) { o.visible = false; this.disorok.push(o); } });

    sasar.akar.updateMatrixWorld(true);
    const rehatS = this.rehatSumber(sumber), dunia = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
    // sesetengah model menghadap belakang: pusing supaya sisi kiri badan berada di +X
    const kiri = dunia(this.peta.LeftUpperLeg, new THREE.Vector3()).sub(dunia(this.peta.RightUpperLeg, _w));
    const pusing = Math.atan2(kiri.z, kiri.x);
    if (Math.abs(pusing) > 0.2) { const g = new THREE.Group(); g.rotation.y = pusing; g.add(...sasar.akar.children.slice()); sasar.akar.add(g); sasar.akar.updateMatrixWorld(true); }
    // samakan tinggi berdasarkan panjang kaki
    const kakiT = dunia(this.peta.LeftUpperLeg, _v).distanceTo(dunia(this.peta.LeftFoot, _w)), kakiS = rehatS.LeftUpperLeg.distanceTo(rehatS.LeftFoot);
    const besar = kakiS / kakiT;
    sasar.akar.scale.multiplyScalar(besar); sasar.akar.updateMatrixWorld(true);
    this.pasangan = [];
    for (const n of Object.keys(this.peta)) {
      const t = this.peta[n], sT = sumber.tulang[n]; if (!sT) continue;
      const qRehat = new THREE.Quaternion(); t.matrixWorld.decompose(_v, qRehat, _s);
      const betul = new THREE.Quaternion(), c = seterusnya(n);
      if (c && this.peta[c] && rehatS[c]) { // samakan arah tulang rehat (T-pose lawan A-pose)
        const aT = dunia(this.peta[c], new THREE.Vector3()).sub(dunia(t, _w)).normalize(), aS = rehatS[c].clone().sub(rehatS[n]).normalize();
        if (!['Hips', 'Spine', 'Chest', 'UpperChest', 'Neck', 'Foot'].some(x => n.endsWith(x))) betul.setFromUnitVectors(aT, aS);
      }
      this.pasangan.push({ n, t, sT, tetap: betul.multiply(qRehat), dalam: this.kedalaman(t) });
    }
    this.pasangan.sort((a, b) => a.dalam - b.dalam);
    this.tinggiPinggul = dunia(this.peta.LeftUpperLeg, _v).y - dunia(this.peta.LeftFoot, _w).y - (rehatS.LeftUpperLeg.y - rehatS.LeftFoot.y);
    this.beza = dunia(this.peta.Hips, new THREE.Vector3()).sub(dunia(this.peta.LeftUpperLeg, _v).add(dunia(this.peta.RightUpperLeg, _w)).multiplyScalar(0.5));
    this.bezaS = rehatS.Hips.clone().sub(rehatS.LeftUpperLeg.clone().add(rehatS.RightUpperLeg).multiplyScalar(0.5));
  }

  rehatSumber(s) { // rangka sumber: rehat tanpa putaran, jadi kedudukan = songsangan matriks ikatan
    const r = {}; let k = null; s.akar.traverse(o => { if (o.isSkinnedMesh) k ||= o; });
    k.skeleton.bones.forEach((b, i) => { r[b.name] = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(k.skeleton.boneInverses[i]).invert()); });
    return r;
  }

  kedalaman(o) { let n = 0; while ((o = o.parent)) n++; return n; }

  kemaskini() {
    for (const p of this.pasangan) {
      p.sT.getWorldQuaternion(_q).multiply(p.tetap);
      p.t.parent.getWorldQuaternion(_p).invert();
      p.t.quaternion.copy(_p.multiply(_q));
      if (p.n === 'Hips') { // pusat pinggul sama dengan sumber
        p.sT.getWorldQuaternion(_q);
        _v.setFromMatrixPosition(p.sT.matrixWorld).sub(_w.copy(this.bezaS).applyQuaternion(_q)).add(_w.copy(this.beza).applyQuaternion(_q));
        p.t.position.copy(p.t.parent.worldToLocal(_v));
      }
      p.t.updateMatrixWorld(true);
    }
  }

  lepas() { this.disorok.forEach(o => { o.visible = true; }); this.sumber.akar.parent?.remove(this.sumber.akar); }
}
