"""Hasilkan gambar kecil lutsinar bagi setiap posisi daripada avatar 3D sebenar. Jalankan semula jika model berubah.
Guna: python3 alat/gambar_posisi.py   (perlu Playwright, Chrome, Pillow)"""
import base64,io,json,os,subprocess,time,numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AZ=dict(berdiri=-20,takbiratul_ihram=10,bersedekap=16,rukuk=-85,iktidal=-32,sujud=-72,duduk_antara_dua_sujud=-66,tahiyat_awal=-50,tahiyat_akhir=-50,salam=0)
P=subprocess.Popen(['python3','-m','http.server','8897','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page(viewport={'width':1300,'height':800})
        g.goto('http://localhost:8897/#belajar');g.wait_for_function('window.iprayer3d?.siap',timeout=120000)
        g.evaluate("""async()=>{const i=iprayer3d,T=await import('three');i.henti();i.pentas.r.setAnimationLoop(null);i.pentas.kunciMutu=true;i.tempat.suasana('tengah',{segera:true});
          i.haram.kumpulan.visible=i.masjid.kumpulan.visible=false;i.haram.depan=1;i.pentas.lantai.visible=false;const r=i.pentas.r,k=new T.PerspectiveCamera(16,60/56,.1,40);r.setPixelRatio(1);
          window.ambil=(id,az)=>{i.pemain.pergi(id,{t:id==='salam'?.33:1,main:false,segera:true});i.avatar.kemaskini(0,0);i.haram.ikut(i.avatar.titik('Hips'));i.avatar.akar.traverse(o=>{if(o.name==='BayangLantai')o.visible=false});
            const b=i.avatar.kotak(),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),berdiri=s.y>1.2;let h=Math.max(s.y,Math.max(s.x,s.z)/1.07)*.5+.06;if(berdiri&&id!=='rukuk'&&id!=='iktidal'){c.y=s.y-.42;h=.47;if(id==='berdiri'){c.y=s.y/2;h=s.y/2+.05}}if(id==='salam'){const q=i.avatar.titik('Head');c.copy(q);c.y-=.1;h=.3}
            const j=h/Math.tan(8*Math.PI/180),A=az*Math.PI/180;k.position.set(c.x+Math.sin(A)*j,c.y+j*.09,c.z+Math.cos(A)*j);k.lookAt(c);r.setSize(480,448,false);
            return['#000000','#ffffff'].map(w=>{i.pentas.babak.background=new T.Color(w);r.render(i.pentas.babak,k);return r.domElement.toDataURL('image/png')})}}""")
        for m in('lelaki','wanita'):
            g.evaluate("m=>iprayer3d.tukarModel(m)",m);g.wait_for_timeout(300);D=f'{H}/aset/posisi/{m}';os.makedirs(D,exist_ok=True)
            for n,az in AZ.items():
                B,W=[np.asarray(Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB')).astype(float) for x in g.evaluate("a=>ambil(...a)",[n,az])]
                a=np.clip(1-(W-B).mean(-1)/255,0,1);c=np.where(a[...,None]>.004,B/np.maximum(a[...,None],.004),0);im=Image.fromarray(np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8),'RGBA').resize((180,168),Image.LANCZOS);im.save(f'{D}/{n}.webp',quality=82,method=6)
        b.close()
finally:P.kill()
