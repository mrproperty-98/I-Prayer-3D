# Rakam bingkai avatar solat dari sudut telefon: python3 rakam.py <bahagian> <jumlah>
import os as _os;REPO=_os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
import sys,time,json,base64,os,subprocess
from playwright.sync_api import sync_playwright
bh,jm=int(sys.argv[1]),int(sys.argv[2]);D='pose/'
K=[]
for h in (.25,.05,.8):
  for d in (2.6,1.7,2.0,2.3,3.0):
    for m in ('lelaki','wanita'): K.append(dict(m=m,d=d,h=h,o='t',w='subuh',sy=1,yaw=0))
for d in (2.0,2.6,3.0):
  for m in ('lelaki','wanita'): K.append(dict(m=m,d=d,h=.25,o='l',w='subuh',sy=1,yaw=0))
for m in ('lelaki','wanita'):
  K+= [dict(m=m,d=2.3,h=.25,o='t',w='maghrib',sy=1,yaw=0),dict(m=m,d=2.6,h=.25,o='t',w='subuh',sy=.88,yaw=0),dict(m=m,d=2.3,h=.25,o='t',w='subuh',sy=1.1,yaw=0),dict(m=m,d=2.3,h=.25,o='t',w='subuh',sy=1,yaw=20),dict(m=m,d=2.6,h=.5,o='t',w='subuh',sy=1,yaw=-25)]
K=[k for i,k in enumerate(K) if i%jm==bh]
port=8900+bh
P=subprocess.Popen(['python3','-m','http.server',str(port),'-d',REPO],stdout=-3,stderr=-3);time.sleep(1)
JS=r"""async(K)=>{const i=iprayer3d,S=i.solat,P=i.pentas,B=P.babak;if(i.panel.kiniModel.id!==K.m)await i.tukarModel(K.m);S.tamat();await new Promise(r=>setTimeout(r,200));
 const T=await import('three');
 if(!window.__bilik){const akar=i.avatar.titik('Hips');for(const c of B.children)if(!c.isLight)c.userData.v0=c.visible;
  let a=null;B.traverse(o=>{if(o.isSkinnedMesh&&!a&&o.name!=='x')a=o});
  const simpan=new Set();B.traverse(o=>{if(o.isSkinnedMesh){let p=o;while(p){simpan.add(p);p=p.parent}}});
  for(const c of [...B.children])if(!c.isLight&&!simpan.has(c))c.visible=false;
  const d=new T.Mesh(new T.PlaneGeometry(8,4),new T.MeshStandardMaterial({color:0xb9b2a6}));d.position.set(0,2,-1.6);B.add(d);const l=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshStandardMaterial({color:0x8a7560}));l.rotation.x=-Math.PI/2;l.position.y=-.005;B.add(l);
  const s=new T.Mesh(new T.PlaneGeometry(.75,1.25),new T.MeshStandardMaterial({color:0x3e5f55}));s.rotation.x=-Math.PI/2;s.position.set(0,.002,.45);B.add(s);P.r.shadowMap.enabled=false;B.fog=null;window.__bilik=1}
 const W=K.o==='t'?336:448,H=K.o==='t'?448:336;P.r.setPixelRatio(1);P.r.setSize(W,H,false);
 const cam=new T.PerspectiveCamera(K.o==='t'?68:53,W/H,.05,50),y=K.yaw*Math.PI/180;cam.position.set(Math.sin(y)*K.d,K.h,Math.cos(y)*K.d);
 const a0=Math.atan2(-K.h-.03,K.d),a1=Math.atan2(1.78*K.sy-K.h,K.d),p=(a0+a1)/2;cam.lookAt(cam.position.x-Math.sin(y)*Math.cos(p),K.h+Math.sin(p),cam.position.z-Math.cos(y)*Math.cos(p));cam.updateMatrixWorld();
 const akarS=[];B.traverse(o=>{if(o.isSkinnedMesh){let q=o;while(q.parent!==B)q=q.parent;if(!akarS.includes(q))akarS.push(q)}});for(const q of akarS){q.userData.sy??=q.scale.y;q.scale.y=q.userData.sy*K.sy}
 S.suara.buka=async()=>{};S.suara.ambil=async()=>({});S.suara.diam=()=>{};S.suara.main=async()=>({tempoh:.45,habis:S.tunggu(.45)});
 const k=document.createElement('canvas');k.width=k.height=448;const G=k.getContext('2d',{willReadFrequently:true});let masa=0;const F=[];
 S.mula({waktu:K.w,penuh:false,ikut:false,imam:'s',jantina:K.m,bahasa:'ms'});await new Promise(r=>setTimeout(r,60));let t0=performance.now();
 for(let n=0;n<1500&&S.keadaan!=='tamat';n++){for(let q=0;q<4;q++){S.kemaskini(.035);masa+=.035;i.avatar.kemaskini(i.pemain.kemaskini(.035),masa);for(let z=0;z<4;z++)await 0}
  if(n%4===0)await new Promise(r=>setTimeout(r));
  B.updateMatrixWorld(true);P.r.setRenderTarget(null);P.r.render(B,cam);G.fillStyle='#000';G.fillRect(0,0,448,448);G.drawImage(P.kanvas,(448-W)/2,(448-H)/2);
  F.push([+masa.toFixed(3),S.badan,i.pemain.klipKini||'',k.toDataURL('image/jpeg',.85).slice(23)])}
 return{F,ms:(performance.now()-t0)/F.length}}"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':300,'height':400});g.on('pageerror',lambda e:print('ralat',str(e)[:300]))
    g.goto(f'http://localhost:{port}/#belajar');g.wait_for_function('window.iprayer3d?.siap',timeout=240000);g.evaluate('iprayer3d.henti()');g.wait_for_timeout(500)
    for k in K:
        n='_'.join(map(str,[k['m'],k['d'],k['h'],k['o'],k['w'],k['sy'],k['yaw']]))
        if os.path.exists(D+'besar/'+n+'.json'):continue
        r=g.evaluate(JS,k);os.makedirs(D+'besar',exist_ok=True);json.dump(r['F'],open(D+'besar/'+n+'.json','w'));print(n,len(r['F']),round(r['ms']),'ms/bingkai',flush=True)
        if len(sys.argv)>3:break
    b.close()
P.kill()
