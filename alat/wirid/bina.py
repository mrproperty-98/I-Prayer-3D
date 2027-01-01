"""Ambil teks, susunan dan suara wirid serta doa daripada repo I Prayer. Teks dan bait suara disalin tepat, tidak diubah.
Guna: python3 alat/wirid/bina.py <folder repo i-prayer> [kamus keluar.json]
Hasil: data/wirid.json, aset/suara/{lelaki,wanita}/*.mp3. Fail kamus kemudian diberi kepada alat/bahasa/kamus.py."""
import sys,os,json,subprocess,time
from playwright.sync_api import sync_playwright
R=sys.argv[1];H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));P=subprocess.Popen(['python3',R+'/laman/kembang.py'],stdout=-3,stderr=-3);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);g=b.new_page();A='http://127.0.0.1:8878/'
    g.route(A,lambda r:(lambda x:r.fulfill(response=x,body=x.text().replace('Object.assign(window,{E3,','Object.assign(window,{DOA,SET,PB,PN,B,PP,kump,E3,')))(r.fetch()));g.goto(A);g.wait_for_function('window.DOA&&window.KAMUS&&window.KAMUS_AR')
    d=g.evaluate("()=>({DOA:DOA.map(x=>({...x,k:kump(x.i)})),SET,PB,PN,B,DP,PP,J:Imam.J,urut:susunDoa(),K:KAMUS,A:KAMUS_AR})")
finally:P.terminate()
wirid=[[x['g'],x['t'],x['l'],x['nt'],1 if x['x'] else 0] for x in d['urut'] if x['g'] in('Wirid','Al-Quran')]
kunci=list(dict.fromkeys(k for x in wirid for k in x[2]))+[k for s in d['PB']+d['PN'] for k in s[1]]+[k for x in d['DOA'] for k in x['l']]+['amin2'];kunci=list(dict.fromkeys(kunci))
ada=json.load(open(H+'/data/solat.json',encoding='utf8'))['bacaan'];bacaan={k:d['B'][k] for k in kunci if k not in ada};beza=[k for k in kunci if k in ada and ada[k]!=d['B'][k]];assert not beza,beza
json.dump({'sumber':'Teks, urutan dan rakaman daripada I Prayer. Jangan ubah teks bacaan tanpa kebenaran pemilik.','wirid':wirid,'doa':[{'id':x['i'],'tajuk':x['t'],'sumber':x['s'],'kumpulan':x['g'],'baris':x['l'],'jenis':x['k']} for x in d['DOA']],
  'susunan':[{'id':a,'nama':n,'info':i,'doa':l} for a,n,i,l in d['SET']],'pembuka':d['PB'],'penutup':d['PN'],'bacaan':bacaan,'kursi':{k:[v[0][1:],*v[1:]] for k,v in d['J'].items() if k.startswith('ak')}},open(H+'/data/wirid.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
F=[open(f'{R}/media/{f}','rb').read() for f in('suara-doa-6.mp3','suara-wanita-solat-1.mp3','suara-wanita-doa-1.mp3')];n=0
for k in bacaan:
    if k.startswith('ak'):continue
    o,l,_=d['DP'][k];f,o2,l2,_=d['PP'][k]
    for j,t in(('lelaki',F[0][o:o+l]),('wanita',F[f][o2:o2+l2])):
        assert len(t)==(l if j=='lelaki' else l2);open(f'{H}/aset/suara/{j}/{k}.mp3','wb').write(t);n+=len(t)
if len(sys.argv)>2:json.dump([d['K'],d['A']],open(sys.argv[2],'w',encoding='utf8'),ensure_ascii=False)
print(len(bacaan),'bacaan,',n//1024,'KB suara')
