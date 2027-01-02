// kalibrasi pada bingkai penuh, kemudian potong kawasan sejadah (sama seperti aplikasi)
import fs from 'fs';import jpeg from 'jpeg-js';import {kesan} from './kamera_kesan.mjs';import {Kalibrasi,kotak,keBingkai} from '../../src/rakaat/posisi.js';
const D='pose/',cara=process.argv[2]||'';fs.mkdirSync(D+'t2'+cara,{recursive:true});
export function kecil(g,N,q){const o=new Uint8ClampedArray(192*192*4),s=q.sisi*N/192,n=Math.max(1,Math.round(s));for(let y=0;y<192;y++)for(let x=0;x<192;x++){let r=0,h=0,b=0;for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=Math.floor(q.x*N+(x+(i+.5)/n)*s),Y=Math.floor(q.y*N+(y+(j+.5)/n)*s);if(X<0||Y<0||X>=N||Y>=N)continue;const p=(Y*N+X)*4;r+=g[p];h+=g[p+1];b+=g[p+2]}const p=(y*192+x)*4,m=n*n;o[p]=r/m;o[p+1]=h/m;o[p+2]=b/m}return o}
const PENUH={x:0,y:0,sisi:1};
function ganggu(g,i){ // gangguan pada gambar 448
 const N=448;if(cara==='gelap')for(let p=0;p<g.length;p+=4){const z=(Math.random()-.5)*30;for(let c=0;c<3;c++)g[p+c]=g[p+c]*.25+z}
 if(cara==='lindung'){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(y>N*.80||(x>N*.53&&x<N*.60&&y>N*.35)){const p=(y*N+x)*4;g[p]=70;g[p+1]=60;g[p+2]=55}} // perabot menutup sebahagian badan
 if(cara==='silau')for(let y=0;y<N;y++)for(let x=0;x<N;x++){const p=(y*N+x)*4,z=Math.max(0,1-Math.hypot(x-N*.6,y-N*.3)/(N*.45))*200;for(let c=0;c<3;c++)g[p+c]=g[p+c]*.55+z}
 return g}
for(const f of fs.readdirSync(D+'besar')){const k=D+'t2'+cara+'/'+f;if(fs.existsSync(k))continue;if(cara&&!/_0.25_t_subuh_1_0/.test(f))continue;let F;try{F=JSON.parse(fs.readFileSync(D+'besar/'+f))}catch{continue}
 const K=new Kalibrasi();let q=null;const O=[];
 for(let i=0;i<F.length;i++){const g=ganggu(jpeg.decode(Buffer.from(F[i][3],'base64')).data,i);
  if(!q){const a=[...kesan(kecil(g,448,PENUH))];for(let n=0;n<16&&!K.ref;n++)K.proses(a,n*140);if(K.ref)q=kotak(K.ref);if(i===0)O.ref=K.ref;if(!q){O.push([...F[i].slice(0,3),a]);continue}}
  O.push([...F[i].slice(0,3),keBingkai([...kesan(kecil(g,448,q))],q).map(v=>+v.toFixed(4))])}
 fs.writeFileSync(k,JSON.stringify(O));console.log(f,O.length,JSON.stringify(q))}
