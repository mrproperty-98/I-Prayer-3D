// pasang.mjs <asal.glb> <muka.json> <keluar.glb>: ganti kepala dalam mesh Kulit dengan mesh Muka. Rangka, klip dan kain tidak disentuh.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';import {prune} from '@gltf-transform/functions';import fs from 'fs';
await MeshoptDecoder.ready;await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const [,,A,J,K]=process.argv,d=await io.read(A),r=d.getRoot(),m=JSON.parse(fs.readFileSync(J)),buf=r.listBuffers()[0],b=(s,T)=>{const x=Buffer.from(s,'base64');return new T(x.buffer.slice(x.byteOffset,x.byteOffset+x.byteLength))};
const nod=r.listNodes(),kulit=nod.find(n=>n.getName()==='Kulit'),pk=kulit.getMesh().listPrimitives()[0],sk=kulit.getSkin();
// 1. kulit: buang kepala, telinga dan leher lama; susun semula vertex
{const f=b(m.K,Uint32Array),u=[...new Set(f)].sort((a,c)=>a-c),p=new Map(u.map((x,i)=>[x,i]));for(const s of pk.listSemantics()){const a=pk.getAttribute(s),e=a.getElementSize(),S=a.getArray(),D=new S.constructor(u.length*e);u.forEach((x,i)=>{for(let q=0;q<e;q++)D[i*e+q]=S[x*e+q]});a.setArray(D)}pk.getIndices().setArray(Uint16Array.from(f,x=>p.get(x)))}
// 2. mesh baharu pada rangka sama: kedudukan dikuantumkan 16 bit, skala dimasukkan dalam matriks ikat
const js=sk.listJoints(),ava=r.listNodes().find(x=>x.getName()==='Avatar');
function tambah(nama,m2,kasar){const P=b(m2.P,Float32Array),N=b(m2.N,Float32Array),C=b(m2.C,Float32Array),W=b(m2.W,Float32Array),F=b(m2.F,Uint32Array),n=P.length/3,lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0];for(let i=0;i<P.length;i++){lo[i%3]=Math.min(lo[i%3],P[i]);hi[i%3]=Math.max(hi[i%3],P[i])}
const c=lo.map((x,i)=>(x+hi[i])/2),s=Math.max(...lo.map((x,i)=>(hi[i]-x)/2)),q=(x,k)=>Math.round(Math.max(-1,Math.min(1,x))*k),acc=(t,a,nz=false)=>d.createAccessor().setType(t).setArray(a).setNormalized(nz).setBuffer(buf);
const w8=new Uint8Array(n*4);for(let i=0;i<n;i++){let z=0,j=0;for(let k=0;k<4;k++){w8[i*4+k]=Math.round(W[i*4+k]*255);z+=w8[i*4+k];if(W[i*4+k]>W[i*4+j])j=k}w8[i*4+j]+=255-z}
const o=new Uint8Array(n*4);for(let i=0;i<n;i++){o[i*4]=o[i*4+1]=o[i*4+2]=Math.round(C[i]*255);o[i*4+3]=255}
const pr=d.createPrimitive().setMaterial(d.createMaterial(nama).setRoughnessFactor(kasar).setMetallicFactor(0).setDoubleSided(nama==='Serban')).setIndices(acc('SCALAR',Uint16Array.from(F))).setAttribute('POSITION',acc('VEC3',Int16Array.from(P,(x,i)=>q((x-c[i%3])/s,32767)),true)).setAttribute('NORMAL',acc('VEC3',Int8Array.from(N,x=>q(x,127)),true)).setAttribute('COLOR_0',acc('VEC4',o,true)).setAttribute('JOINTS_0',acc('VEC4',Uint8Array.from(b(m2.J,Uint16Array)))).setAttribute('WEIGHTS_0',acc('VEC4',w8,true));
const ib=new Float32Array(js.length*16);js.forEach((j,i)=>{const t=m.rehat[j.getName()];ib.set([s,0,0,0, 0,s,0,0, 0,0,s,0, c[0]-t[0],c[1]-t[1],c[2]-t[2],1],i*16)});
const sn=d.createSkin(nama).setSkeleton(sk.getSkeleton()).setInverseBindMatrices(acc('MAT4',ib));js.forEach(j=>sn.addJoint(j));ava.addChild(d.createNode(nama).setMesh(d.createMesh(nama).addPrimitive(pr)).setSkin(sn))}
tambah('Muka',m,.5);if(m.serban)tambah('Serban',m.serban,.62);
await d.transform(prune({keepAttributes:true,keepLeaves:true,keepExtras:true}));d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.FILTER});
await io.write(K,d);console.log(K,(fs.statSync(K).size/1e6).toFixed(2),'MB')
