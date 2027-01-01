"""Ujian automatik mushaf. Guna: python3 ujian/uji_quran.py [url] [semakan.json]   (semakan.json daripada alat/quran/ambil.py: bandingkan setiap perkataan dengan KFGQPC)"""
import os,subprocess,sys,time,json,gzip,struct,re,unicodedata
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));A=sys.argv[1:];SEMAK=next((a for a in A if a.endswith('.json')),None);URL=next((a for a in A if a.startswith('http')),'http://localhost:8895/');P=None
if 'localhost' in URL:P=subprocess.Popen(['python3','-m','http.server','8895','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info,flush=True)
# ---------- data ----------
I=json.load(open(H+'/data/quran/indeks.json',encoding='utf8'));HAL=[];bil=len(json.loads(gzip.open(H+'/data/quran/bentuk-1.json.gz').read()));sah=True
for j in range(1,32):
    b=gzip.open(f'{H}/data/quran/jilid-{j:02d}-1.bin.gz').read();k,n=struct.unpack('<II',b[:8]);p=json.loads(b[8:8+k]);HAL+=p;o=8+k+k%2;sah&=len(b)==o+7*n==o+7*sum(l[1] for h in p for l in h) and max(struct.unpack(f'<{n}H',b[o:o+2*n]))<bil and max(b[-n:])<=8
semak('604 halaman, 114 surah, 30 juzuk, 6236 ayat',len(HAL)==604 and len(I['surah'])==114 and len(I['juzuk'])==30 and sum(s[2] for s in I['surah'])==6236);semak('Data huruf lengkap dan sah',sah,f'{bil} bentuk')
semak('Setiap halaman 15 baris (halaman 1 dan 2: 8 baris)',all(len(h)==(8 if i<2 else 15) for i,h in enumerate(HAL)))
U=[x for h in HAL for l in h if not l[0] for x in l[4]];A_=[x[0] for x in U];semak('Ayat berturutan tanpa tertinggal',sorted(set(A_))==list(range(6236)) and all(b-a in(0,1) for a,b in zip(A_,A_[1:])))
semak('Setiap halaman bermula dengan ayat baharu dan berakhir di hujung ayat',all([l for l in h if not l[0]][-1][5].split(' ')[-1][0]=='\u06dd' for h in HAL))
T=' '.join(l[5] for h in HAL for l in h if not l[0]);N=[int(x) for x in re.findall('\u06dd([٠-٩]+)',T)];semak('Nombor ayat betul dalam setiap surah',N==[a for s in I['surah'] for a in range(1,s[2]+1)])
if SEMAK:
    AY=[re.sub('[۞۩]','',x).split() for x in re.split('\u06dd[٠-٩]+',T)[:-1]];Q=json.load(open(SEMAK,encoding='utf8'));asas=lambda s:re.sub('[^\u0621-\u063a\u0641-\u064a\u0671\u0670\u06e5\u06e6]','',unicodedata.normalize('NFC',s.replace('\u034f',''))).replace('ى','ي');wq=lambda s:re.sub('[^\u06d6-\u06db]','',s);har=lambda s:sorted(re.sub('[^\u064e\u064f\u0650\u0651]','',s.replace('\u0623\u0653','\u0654\u064e\u0627')))  # KFGQPC mengekod hamzah dan mad sebagai satu huruf
    q=[[y for w in v[5] if w[4]!='end' for y in re.sub('[۞۩]','',w[0]).split()] for v in Q];sama=lambda f:[v[0] for v,a,b in zip(Q,q,AY) if [f(x) for x in a]!=[f(x) for x in b]]
    semak('Bilangan perkataan sama dengan KFGQPC',[len(x) for x in q]==[len(x) for x in AY],f'{sum(map(len,q))} perkataan');w=sama(wq);semak('Semua tanda waqaf sama dengan KFGQPC',not w,str(w[:5]));h=sama(har);semak('Semua baris dan syaddah sama dengan KFGQPC',not h,str(h[:5]))
    semak('Setiap ayat pada halaman yang sama dengan KFGQPC',[w[2] for v in Q for w in v[5] if w[4]=='end']==[i+1 for i,h in enumerate(HAL) for l in h if not l[0] for _ in re.findall('\u06dd',l[5])]);semak('Juzuk sama dengan KFGQPC',[i for i,v in enumerate(Q) if not i or Q[i-1][1]!=v[1]]==[j[1] for j in I['juzuk']])
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':360,'height':740},has_touch=True,is_mobile=True,device_scale_factor=2).new_page();ralat=[];g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and ralat.append(m.text[:300]))
    e=lambda s,*a:g.evaluate('(a)=>{const i=iprayer3d,q=i.pembaca;'+s+'}',*a);tunggu=lambda s:g.wait_for_function('()=>{const q=iprayer3d.pembaca;return '+s+'}',timeout=30000)
    def buka():g.goto(URL);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    buka();g.locator('[data-nav=quran]').tap();g.wait_for_selector('.lSurah');semak('Senarai 114 surah',g.locator('.lSurah').count()==114)
    g.locator('[data-f=cari]').fill('yasin');semak('Cari surah',g.locator('.lMushaf li:visible').count()==1 and 'Yasin' in g.locator('.lMushaf li:visible').inner_text());g.locator('.lMushaf li:visible button').tap();tunggu("q.hal===440&&q.kini.p");semak('Buka surah Yasin di halaman 440',g.locator('#qNama').inner_text()=='Yasin' and 'Juzuk 22 · Halaman 440'==g.locator('#qInfo').inner_text())
    n0=e('return i.pentas.r.info.render.frame');g.wait_for_timeout(700);semak('Lukisan 3D berehat semasa membaca (jimat bateri)',e('return i.pentas.r.info.render.frame')==n0)
    isi="const c=q.kini.k,d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,w=new Set;for(let k=0;k<d.length;k+=4)if(d[k+3]>200){n++;w.add([d[k]>>4,d[k+1]>>4,d[k+2]>>4].join())}return [n/(c.width*c.height),w.size]";a=e(isi);semak('Halaman dilukis dengan warna tajwid',.03<a[0]<.4 and a[1]>25,str(a))
    semak('Halaman muat pada skrin 360 px',e("const r=q.kini.k.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth"))
    # leret seperti menyelak mushaf: jari ke kanan = halaman seterusnya
    leret="(x0,x1)=>{const t=document.getElementById('qTrek'),f=(n,x)=>t.dispatchEvent(new PointerEvent(n,{bubbles:true,isPrimary:true,pointerId:1,button:0,clientX:x,clientY:300}));t.setPointerCapture=()=>{};f('pointerdown',x0);for(let k=1;k<6;k++)f('pointermove',x0+(x1-x0)*k/5);f('pointerup',x1)}"
    g.evaluate(f'({leret})(80,290)');tunggu('q.hal===441');semak('Leret ke kanan membuka halaman seterusnya',True);g.evaluate(f'({leret})(290,80)');tunggu('q.hal===440');g.locator('#qLepas').tap();tunggu('q.hal===441');g.locator('#qSebelum').tap();tunggu('q.hal===440');semak('Butang halaman berfungsi',True)
    g.wait_for_timeout(500);g.locator('#qTanda').tap();semak('Penanda halaman',e('return q.o.tanda')==[440]);g.locator('#qPilihan').tap();semak('Petunjuk 8 warna tajwid',g.locator('.qPetunjuk li').count()==8);g.locator('[data-f=tajwidfalse]').tap();a=e(isi);semak('Warna tajwid boleh ditutup',a[1]<25 and not g.locator('.qPetunjuk').count(),str(a));g.locator('[data-f=tajwidtrue]').tap();g.locator('[data-f=gelaptrue]').tap();semak('Latar gelap',g.evaluate("getComputedStyle(document.getElementById('mushaf')).backgroundColor")=='rgb(23, 25, 30)');g.locator('[data-f=gelapfalse]').tap();g.locator('#qPilihan').tap()
    # setiap ayat boleh ditekan di tempat yang betul
    semak('Kedudukan ayat tepat',e("const L=q.kini.L;return L.baris.every(({b,kanan,sx,atas})=>b.jenis||b.potong.every(([v,a,z])=>q.mushaf.ayatDi(L,kanan-(a+z)/2*sx*L.u,atas+L.r/2)===v))"))
    # ---------- bacaan imam ----------
    S=I['surah'];g.locator('#qMain').tap();tunggu("q.bacaan.keadaan==='main'&&q.bacaan.suara.currentTime>.3");semak('Bacaan bermula dengan basmalah dari rakaman imam',e('return q.bacaan.suara.src').endswith('/Abdurrahmaan_As-Sudais_64kbps/001001.mp3'));tunggu("q.bacaan.suara.src.startsWith('blob:')");semak('Bersambung ke ayat 1',e('return q.bacaan.ayat')==S[35][1] and g.locator('#qMain').inner_text().strip()=='Ayat 1');g.locator('#qMain').tap();x=e('return q.bacaan.suara.currentTime');g.wait_for_timeout(600);semak('Jeda',e('return q.bacaan.suara.paused&&q.bacaan.suara.currentTime')==x);g.locator('#qMain').tap();tunggu('!q.bacaan.suara.paused');semak('Sambung',True)
    e("q.bacaan.main(a)",S[35][1]+11);tunggu("q.bacaan.suara.currentTime>0");e("q.bacaan.suara.currentTime=q.bacaan.suara.duration-.2");tunggu("q.hal===441");semak('Halaman diselak sendiri mengikut bacaan',e('return q.bacaan.ayat')==S[35][1]+12)
    e("q.bacaan.main(a)",S[107][1]+2);tunggu("q.hal===602&&q.bacaan.suara.currentTime>0");e("q.bacaan.suara.currentTime=q.bacaan.suara.duration-.2");tunggu("q.bacaan.keadaan==='diam'");semak('Berhenti di hujung surah',True)
    g.route('https://everyayah.com/**',lambda r:r.abort());g.locator('#qMain').tap();g.wait_for_selector('#qKata:visible');semak('Tanpa internet: mesej jelas, bacaan berhenti','internet' in g.locator('#qKata').inner_text() and e('return q.bacaan.keadaan')=='diam');ralat[:]=[x for x in ralat if 'ERR_FAILED' not in x]
    g.locator('#qTutup').tap();semak('Kembali ke senarai',g.locator('#mushaf').is_hidden() and g.locator('#lHelai').is_visible());g.locator('[data-f=tab-tanda]').tap();semak('Halaman bertanda dalam senarai Penanda',g.locator('.lSurah').count()==1 and 'Yasin' in g.locator('.lSurah').inner_text());g.locator('[data-f=tab-juzuk]').tap();semak('Senarai 30 juzuk',g.locator('.lSurah').count()==30)
    buka();g.locator('[data-nav=quran]').tap();g.wait_for_selector('#sambungQuran');semak('Sambung bacaan dari halaman terakhir','Halaman 602' in g.locator('#sambungQuran').inner_text());g.locator('#sambungQuran').tap();tunggu('q.hal===602&&q.kini.p')
    # semua halaman boleh dilukis tanpa ralat
    semak('Semua 604 halaman boleh dilukis',g.evaluate("async()=>{const q=iprayer3d.pembaca,M=q.mushaf,k=document.createElement('canvas');for(let h=1;h<=604;h++){const p=await M.halaman(h),L=M.lukis(k,p,{lebar:330,tinggi:600,nisbah:.5});if(L.baris.some(b=>b.lebar>331))return h}return 0}")==0)
    g.set_viewport_size({'width':740,'height':360});g.wait_for_timeout(400);semak('Telefon dibaringkan: tulisan lebih besar dan boleh ditatal',e('return q.saiz.lebar>600&&q.kini.scrollHeight>q.kini.clientHeight') and g.locator('#qMain').is_visible());g.set_viewport_size({'width':360,'height':740})
    for bh,x in(('en','Juz 30 · Page 602'),('ar','الجزء 30 · صفحة 602')):g.evaluate('b=>iprayer3d.Bahasa.pilih(b)',bh);semak(f'Terjemahan {bh}',g.locator('#qInfo').inner_text()==x)
    semak('Tiada ralat dalam konsol',not ralat,str(ralat[:3]) if ralat else '');b.close()
finally:
  if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
