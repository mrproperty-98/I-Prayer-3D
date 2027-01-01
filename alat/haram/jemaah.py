"""Bina sprite 2D jemaah latar. Guna: python3 jemaah.py   -> aset/haram/jemaah_*-4.webp dan data/jemaah.json (tukar nombor bila gambar berubah)"""
import os,io,json,base64,subprocess,time,numpy as np
from PIL import Image
from scipy import ndimage as nd
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));P=subprocess.Popen(['python3','-m','http.server','8912','-d',H],stdout=-3,stderr=-3);time.sleep(.8);D={}
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();g.set_default_timeout(900000);g.on('pageerror',lambda e:print('RALAT',e));g.on('console',lambda m:m.type=='error' and print(m.text))
    g.goto('http://localhost:8912/alat/haram/jemaah.html');g.wait_for_function('window.siap')
    for n in('duduk','jalan'):
        u,d=g.evaluate(f'()=>{n}()');i=np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'));a=i[...,3];k=nd.distance_transform_edt(a<128,return_distances=False,return_indices=True);t=i[...,:3][tuple(k)];q=i.copy();jauh=a<8;q[...,:3][jauh]=t[jauh]
        Image.fromarray(q).save(f'{H}/aset/haram/jemaah_{n}-4.webp',quality=82,method=6,alpha_quality=88,exact=True);D[n]=dict(d,helai=list(i.shape[1::-1]));print(n,i.shape,os.path.getsize(f'{H}/aset/haram/jemaah_{n}-4.webp')//1024,'KB',flush=True)
finally:P.terminate()
json.dump(D,open(H+'/data/jemaah.json','w'),separators=(',',':'))
