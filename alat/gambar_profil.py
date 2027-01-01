"""Gambar avatar: kepala untuk bar profil (aset/profil/{serban,songkok,wanita}.webp) dan separuh badan untuk menu avatar (penuh-*.webp). Guna: python3 alat/gambar_profil.py"""
import base64,io,os,subprocess,time,numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=H+'/aset/profil';os.makedirs(D,exist_ok=True);P=subprocess.Popen(['python3','-m','http.server','8897','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
def tulis(u,n,saiz):
    B,W=[np.asarray(Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB')).astype(float) for x in u];a=np.clip(1-(W-B).mean(-1)/255,0,1);c=np.where(a[...,None]>.004,B/np.maximum(a[...,None],.004),0)
    Image.fromarray(np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8),'RGBA').resize(saiz,Image.LANCZOS).save(f'{D}/{n}.webp',quality=84,method=6)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page(viewport={'width':900,'height':700});g.goto('http://localhost:8897/#belajar');g.wait_for_function('window.iprayer3d?.siap',timeout=120000)
        for n,m,k in(('serban','lelaki','serban'),('songkok','lelaki','songkok'),('wanita','wanita','serban')):
            u=g.evaluate("""async([m,k])=>{const i=iprayer3d,T=await import('three');i.henti();i.pentas.r.setAnimationLoop(null);i.suasana('siang',{segera:true});await i.tukarModel(m);i.avatar.tutupKepala(k);i.haram.kumpulan.visible=i.pentas.lantai.visible=false;i.haram.depan=1;i.pemain.pergi('berdiri',{t:1,main:false,segera:true});for(let q=0;q<4;q++)i.avatar.kemaskini(0,0);i.haram.ikut(i.avatar.titik('Hips'));
              const r=i.pentas.r,h=i.avatar.titik('Head'),c=new T.PerspectiveCamera(13,1,.1,20);c.position.set(h.x+.32,h.y+.06,h.z+1.75);c.lookAt(h.x,h.y+.015,h.z);r.setPixelRatio(1);r.setSize(384,384,false);r.shadowMap.needsUpdate=true;const o=()=>['#000','#fff'].map(w=>{i.pentas.babak.background=new T.Color(w);r.render(i.pentas.babak,c);return r.domElement.toDataURL('image/png')}),a=o();i.pemain.pergi('bersedekap',{t:1,main:false,segera:true});for(let q=0;q<4;q++)i.avatar.kemaskini(0,0);const b=i.avatar.titik('Chest');c.fov=18.5;c.aspect=240/280;c.position.set(b.x+1.05,b.y+.25,b.z+2.9);c.lookAt(b.x,b.y+.15,b.z);c.updateProjectionMatrix();r.setSize(720,840,false);r.shadowMap.needsUpdate=true;return [...a,...o()]}""",[m,k])
            tulis(u[:2],n,(128,128));tulis(u[2:],'penuh-'+n,(240,280))
        b.close()
finally:P.kill()
