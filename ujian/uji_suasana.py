"""Ujian suasana hidup lobi: susunan melintang, burung dan bunyi. Guna: python3 ujian/uji_suasana.py [url]   (perlu Playwright + Chrome)
Bunyi diukur pada isyarat audio sebenar (AnalyserNode), bukan hanya pada tetapan."""
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8893/';P=None
if len(sys.argv)<2:P=subprocess.Popen(['python3','-m','http.server','8893','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info,flush=True)
LAPIS=('muzik','burung','langkah','budak','angin','jemaah')
ALAT="""()=>{const i=iprayer3d,S=i.bunyi;window.__A={};for(const k of ['utama','muzik','burung','langkah','budak','angin','jemaah']){const a=S.ac.createAnalyser();a.fftSize=8192;S.nod[k].connect(a);__A[k]=a}
 window.__rms=k=>{const b=new Float32Array(8192);__A[k].getFloatTimeDomainData(b);return Math.sqrt(b.reduce((s,x)=>s+x*x,0)/b.length)};
 window.__puncak=(k,ms)=>new Promise(y=>{let m=0;const t=setInterval(()=>{m=Math.max(m,__rms(k))},40);setTimeout(()=>{clearInterval(t);y(m)},ms)})}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':393,'height':852},has_touch=True,is_mobile=True);c.add_init_script("localStorage.getItem('iprayer3d.cahaya')||localStorage.setItem('iprayer3d.cahaya','tengah');localStorage.setItem('iprayer3d.ringan','1')")
    g=c.new_page();ralat=[];fail=[];g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and ralat.append(m.text[:300]));g.on('request',lambda r:fail.append(r.url))
    e=lambda s:g.evaluate('()=>{const i=iprayer3d,B=i.burung,S=i.bunyi;'+s+'}')
    def buka():g.goto(URL);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    def tunggu(s,ms=15000):
        try:g.wait_for_function('()=>{const i=iprayer3d,B=i.burung,S=i.bunyi;return '+s+'}',timeout=ms);return True
        except Exception:return False
    buka()
    # ---------- burung ----------
    semak('Burung muncul sejak lobi dibuka',tunggu('B.mesh.visible&&B.geo.instanceCount>0'),str(e('return B.geo.instanceCount'))+' ekor')
    q=e("const T=()=>[...B.aT.slice(0,4)],A=()=>[...B.aR.slice(0,2)];return new Promise(y=>{const l=B.laluan[0],a=l.t,s=l.burung[0].sudut;setTimeout(()=>y([l.t-a,l.burung[0].sudut-s]),900)})");semak('Burung bergerak merentas langit dan mengepak',q[0]>0 and q[1]>1,f'maju {q[0]*100:.1f}% laluan, kepak {q[1]/6.283:.1f} kitaran dalam 0.9 s')
    n=e("const r=i.pentas.r,k=()=>{i.pentas.bil=1;r.shadowMap.needsUpdate=false;i.pentas.lukis();return r.info.render.calls};r.shadowMap.autoUpdate=false;B.mesh.visible=false;const a=k();B.mesh.visible=true;const b=k();return [b-a,B.geo.attributes.position.count/3]");semak('Semua burung satu panggilan lukis, tanpa rangka 3D',n[0]<=1 and n[1]<40,f'{n[0]} panggilan, {n[1]:.0f} segi tiga seekor')
    # simulasi lima minit bagi setiap suasana: bilangan burung, dan kedudukannya terhadap Kaabah dan avatar
    SIM="""async([w,h])=>{const i=iprayer3d,B=i.burung,V=i.avatar.titik('Hips').constructor,cam=i.pentas.kamera,out={};i.henti();await new Promise(y=>setTimeout(y,500));
      for(const m of ['tengah','petang','malam']){B.laluan.length=0;B.mod=null;let jum=0,n=0,maks=0,tutup=0,av=0,nampak=0,jenis={};const pr=(x,y,z)=>{const v=new V(x,y,z).project(cam);return[(v.x+1)/2*w,(1-v.y)/2*h,v.z]};i.lobi.kemaskini(.02);cam.updateMatrixWorld(true);
        const K=i.haram.kumpulan.children[1].children[0],S=[[5.84,-5.05],[-5.84,-5.05],[-6.02,4.85],[6.02,5.13]].map(([x,z])=>{const q=K.localToWorld(new V(x,13.1,z));return pr(q.x,q.y,q.z)}),k0=Math.min(...S.map(s=>s[0])),k1=Math.max(...S.map(s=>s[0])),ky=Math.min(...S.map(s=>s[1])),H=pr(...i.avatar.titik('Head').toArray());
        for(let t=0;t<300;t+=.1){B.kemaskini(.1,{aktif:true,mod:m,mutu:1});const c=B.geo.instanceCount;jum+=c;n++;maks=Math.max(maks,c);for(const l of B.laluan)if(!l.__){l.__=1;jenis[l.jenis]=(jenis[l.jenis]||0)+1;jenis.ramai=Math.max(jenis.ramai||0,l.burung.length);if(l.burung.length===1)jenis.seekor=(jenis.seekor||0)+1}
          for(let j=0;j<c;j++){const [x,y,z,s]=B.aT.slice(j*4,j*4+4),q=pr(x,y-s*.3,z);if(q[0]>0&&q[0]<w&&q[1]>0&&q[1]<h)nampak++;if(z<50&&q[0]>k0&&q[0]<k1&&q[1]>ky+1)tutup++;if(Math.abs(q[0]-H[0])<60&&q[1]>H[1]-12)av++}}
        out[m]={purata:jum/n,maks,tutup,av,nampak:nampak/n,jenis}}return out}"""
    for w,h in((393,852),(852,393),(1366,768)):
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(700);r=g.evaluate(SIM,[w,h]);T,S_,M=r['tengah'],r['petang'],r['malam']
        semak(f'{w}x{h}: burung tidak menutup Kaabah atau avatar',sum(x['tutup']+x['av'] for x in r.values())==0,'5 minit simulasi bagi setiap suasana');semak(f'{w}x{h}: siang ramai, senja kurang, malam jarang',T['purata']>S_['purata']*1.25>0 and M['purata']<.6 and M['maks']<=1 and T['maks']<=15,f"purata serentak {T['purata']:.1f} / {S_['purata']:.1f} / {M['purata']:.2f}, kelihatan {T['nampak']:.1f} / {S_['nampak']:.1f} / {M['nampak']:.2f}")
        semak(f'{w}x{h}: seekor, kumpulan kecil dan latar jauh',T['jenis'].get('seekor',0)>3 and 3<=T['jenis']['ramai']<=7 and T['jenis'].get('jauh',0)>2 and len([k for k in T['jenis'] if k in('depan','sisi','belakang')])>=2,str(T['jenis']));buka()
    # ---------- susunan melintang ----------
    for w,h in((568,320),(667,375),(740,360),(852,393),(915,412),(932,430)):
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(700);d=g.evaluate("""()=>{const i=iprayer3d,A=i.avatar,V=A.titik('Hips').constructor,c=i.pentas.kamera,h=innerHeight,y=v=>(1-v.project(c).y)/2*h,a=y(A.titik('Head').add(new V(0,.16,0))),b=y(A.titik('Hips').setY(0)),R=[...document.querySelectorAll('#lobi button')].filter(x=>x.offsetParent).map(x=>[x.id||x.dataset.buka||x.dataset.nav,x.getBoundingClientRect()]);
          return{av:(b-a)/h,kecil:R.filter(([,r])=>Math.min(r.width,r.height)<44).map(x=>x[0]),luar:R.filter(([,r])=>r.left<-1||r.top<-1||r.right>innerWidth+1||r.bottom>h+1).map(x=>x[0]),tindih:R.flatMap(([n,r],j)=>R.slice(j+1).filter(([,q])=>Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1).map(x=>n+'+'+x[0])),tulis:Math.min(...[...document.querySelectorAll('#lobi .nama,#lWaktu small,#lWaktu b,.lSiapa *')].filter(x=>x.offsetParent&&x.textContent).map(x=>parseFloat(getComputedStyle(x).fontSize)))}}""")
        semak(f'{w}x{h}: avatar besar, butang selesa disentuh dan tidak bertindih',d['av']>.30 and not d['kecil'] and not d['luar'] and not d['tindih'] and d['tulis']>=10.5,f"avatar {d['av']*100:.0f}% tinggi skrin, tulisan paling kecil {d['tulis']}px {d['kecil']}{d['luar']}{d['tindih']}")
    g.set_viewport_size({'width':393,'height':852});g.wait_for_timeout(500)
    # ---------- bunyi ----------
    fail.clear();buka();g.wait_for_timeout(1500);semak('Tiada bunyi dimuat sebelum sentuhan',not any('aset/suasana' in x for x in fail) and e('return !S.ac'))
    g.locator('#lGear').tap();semak('Selepas satu sentuhan: muzik dan semua lapisan dimuat',tunggu("S.ac?.state==='running'&&S.fail.jauh?.b&&"+'&&'.join(f'S.fail.{k}?.b' for k in LAPIS),30000),f"{e('return S.ac.sampleRate')} Hz")
    semak('Setiap fail dimuat sekali sahaja',sorted(x.split('/')[-1] for x in fail if 'aset/suasana' in x)==sorted(f'{k}.mp3' for k in ('tenang','jauh',*LAPIS[1:])),'lagu utama: Quiet Resolution');g.locator('#lTutup').tap();g.evaluate(ALAT)
    g.wait_for_timeout(5000);g.evaluate("()=>{const S=iprayer3d.bunyi;S.burung();S.langkah();S.budak()}");q=g.evaluate("()=>Promise.all(['muzik','burung','langkah','budak','angin','jemaah','utama'].map(k=>__puncak(k,3500)))")
    for k,n,v in zip((*LAPIS[:1],'burung','langkah','budak','angin','jemaah'),('Muzik latar','Bunyi burung','Langkah kaki','Suasana kanak-kanak','Bunyi angin','Dengung jemaah'),q):semak(f'{n} benar-benar berbunyi',v>.0002,f'RMS {v:.4f}')
    semak('Muzik di hadapan; dengung jemaah dan angin di bawahnya, burung dan langkah kaki di latar',q[0]>max(q[4:6]) and min(q[4:6])>max(q[1:3])*1.5,f'muzik {q[0]:.4f}, jemaah {q[5]:.4f}, angin {q[4]:.4f}, burung {q[1]:.4f}, langkah {q[2]:.4f}')
    semak('Campuran tidak pecah',0<q[6]<.35,f'RMS tertinggi {q[6]:.3f}');a=e('return S.aras');semak('Aras asal: muzik 34, jemaah 26, angin 22, burung 14, langkah 20, kanak-kanak 5',[round(a[k],3) for k in LAPIS]==[.34,.14,.2,.05,.22,.26])
    e("S.__n=0;const f=S.ac.createBufferSource.bind(S.ac);S.ac.createBufferSource=()=>{const s=f(),q=s.start.bind(s);s.start=(...a)=>{if(s.loop||s.buffer.duration>60)S.__n++;return q(...a)};return s};return 0")
    for k in('#lGear','[data-buka=misi]','[data-buka=pakaian]','[data-buka=tasbih]','#lLoceng'):g.locator(k).first.tap();g.wait_for_timeout(350);g.locator('#lTutup').tap();g.wait_for_timeout(250)
    semak('Buka dan tutup menu: muzik dan angin tidak dimulakan semula',e('return S.__n')==0 and e('return !!S.sumber.muzik&&!!S.sumber.angin'))
    semak('Burung yang melintas disahut dari arahnya, tidak bertalu-talu',e("S.sahut=-99;return [S.burungLalu({pan:.6,ramai:4}),S.burungLalu({pan:-.6,ramai:4})]")==[True,False])
    # pilihan lagu
    fail.clear();g.locator('#lGear').tap();g.locator('[data-f=bunyi]').tap();a=g.locator('[data-f=l-tenang]').get_attribute('aria-checked');g.locator('[data-f=l-muzik]').tap();k=tunggu("S.o.lagu==='muzik'&&!S.beralih&&S.sumber.muzik&&Math.abs(S.sumber.muzik.s.buffer.duration-90.5)<1",15000);g.wait_for_timeout(5000);v=g.evaluate("()=>__puncak('muzik',1500)")
    semak('Lagu kedua boleh dipilih dan benar-benar berbunyi',a=='true' and k and v>.002 and [x.split('/')[-1] for x in fail if 'aset/suasana' in x]==['muzik.mp3'],f'RMS {v:.4f}')
    for x in('tenang','muzik','tenang'):g.locator(f'[data-f=l-{x}]').tap();g.wait_for_timeout(150)
    k=tunggu("S.o.lagu==='tenang'&&!S.beralih&&S.sumber.muzik&&Math.abs(S.sumber.muzik.s.buffer.duration-74.8)<1",15000);g.wait_for_timeout(3500);v=g.evaluate("()=>__puncak('muzik',1500)");semak('Tukar lagu bertalu-talu: satu lagu sahaja, dan pilihan terakhir dimainkan',k and v>.002,f'RMS {v:.4f}');g.locator('#lTutup').tap();g.wait_for_timeout(300)
    # mod aplikasi
    g.locator('[data-buka=tasbih]').tap();g.wait_for_timeout(500);a=e('return S.sasaran()');semak('Tasbih: minimum dan tenang',a['budak']==a['langkah']==0 and abs(a['muzik']-.136)<.001);g.locator('#lTutup').tap()
    e('i.bukaPoket();return 0');g.wait_for_timeout(600);a=e('return [S.sasaran(),B.nampak]');semak('Kompas: hanya bunyi halus',a[0]['budak']==a[0]['langkah']==0 and 0<a[0]['muzik']<.25);tunggu("i.poket.fasa==='guna'",60000);semak('Burung berhenti semasa kompas dibuka',tunggu('!B.mesh.visible'));e('i.tutupPoket();return 0');tunggu('i.lobi.aktif&&!i.poket.aktif',60000);g.wait_for_timeout(600)
    semak('Kembali ke lobi: aras pilihan pengguna dipulihkan',[round(e('return S.sasaran()')[k],3) for k in LAPIS]==[.34,.14,.2,.05,.22,.26])
    tunggu("!i.lobi.gerak&&document.querySelector('#mulaBelajar').offsetParent");g.locator('#mulaBelajar').tap();tunggu('!i.lobi.aktif&&!i.lobi.gerak',60000);g.wait_for_timeout(900);a=e('return S.sasaran()');semak('Belajar Solat: muzik dan angin diperlahankan, yang lain senyap',a['budak']==a['langkah']==a['burung']==0 and a['muzik']<.15)
    t=e("return new Promise(y=>{const a=B.masa;setTimeout(()=>y([B.masa-a,B.mesh.visible]),700)})");semak('Burung tidak dikira di luar lobi',t==[0,False])
    e("i.solat.keadaan='jalan';S.detik();return 0");g.wait_for_timeout(1300);v=g.evaluate("()=>__puncak('utama',400)");k=tunggu("S.ac.state==='suspended'",6000);semak('Semasa bacaan solat: suasana senyap sepenuhnya',k or v<.0005,f'RMS {v:.5f}');e("i.solat.keadaan='sedia';S.detik();return 0")
    e('i.keLobi();return 0');tunggu('i.lobi.aktif&&!i.lobi.gerak',60000);semak('Selepas bacaan: suasana kembali',tunggu("S.ac.state==='running'&&S.aras.muzik===.34&&S.sumber.muzik&&S.sumber.angin",8000));g.wait_for_timeout(1500);v=g.evaluate("()=>__puncak('utama',1500)");semak('Isyarat audio kedengaran semula',v>.001,f'RMS {v:.4f}')
    # aplikasi di latar belakang
    e("Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));return 0");semak('Aplikasi di latar belakang: audio dijeda',tunggu("S.ac.state==='suspended'",4000));e("Object.defineProperty(document,'hidden',{configurable:true,get:()=>false});document.dispatchEvent(new Event('visibilitychange'));return 0");semak('Kembali ke aplikasi: audio bersambung',tunggu("S.ac.state==='running'",4000))
    # tetapan
    g.locator('#lGear').tap();g.locator('[data-f=bunyi]').tap();L=g.locator('#lIsi').inner_text();semak('Tetapan Bunyi lengkap dalam Bahasa Melayu',all(x in L for x in('Kelantangan Utama','Muzik Latar','Bunyi Persekitaran','Dengung Jemaah','Bunyi Burung','Langkah Kaki','Suasana Kanak-kanak','Bunyi Angin','Senyapkan semua')));g.screenshot(path=os.environ.get('GAMBAR','/tmp/')+'bunyi.png')
    def gelang(k,v):g.evaluate("([k,v])=>{const i=document.querySelector(`[data-f=a-${k}]`);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}",[k,v])
    for k,v in(('utama',50),('muzik',40),('alam',60),('burung',70),('langkah',5),('budak',0),('angin',35),('jemaah',45)):gelang(k,v)
    a=e('return S.sasaran()');semak('Setiap gelangsar mengawal lapisannya sendiri',[round(a[k],3) for k in('utama','alam',*LAPIS)]==[.5,.6,.4,.7,.05,0,.35,.45],str({k:round(v,2) for k,v in a.items()}));g.wait_for_timeout(1800);v=e("return [S.nod.utama.gain.value,S.nod.muzik.gain.value]");semak('Aras sebenar mengikut gelangsar',abs(v[0]-.5)<.04 and abs(v[1]-.4)<.04,str([round(x,3) for x in v]))
    g.locator('[data-f=s-muzik]').tap();a=e('return S.sasaran()');semak('Muzik boleh dimatikan sendiri',a['muzik']==0 and a['angin']>0);g.locator('[data-f=s-muzik]').tap();g.locator('[data-f=s-alam]').tap();a=e('return S.sasaran()');semak('Bunyi persekitaran boleh dimatikan sendiri',a['alam']==0 and a['muzik']>0);g.locator('#lTutup').tap()
    buka();semak('Tetapan kekal selepas muat semula',e("const o=S.o;return [o.utama,o.muzik,o.alam,o.burung,o.langkah,o.budak,o.angin,o.mainMuzik,o.mainAlam]")==[50,40,60,70,5,0,35,True,False])
    fail.clear();g.locator('#lBunyi').tap();g.wait_for_timeout(1500);semak('Suis di lobi menyenyapkan semua, dan tiada fail dimuat semasa senyap',e('return S.o.senyap&&!S.hidup') and g.locator('#lBunyi').get_attribute('aria-pressed')=='false' and not any('aset/suasana' in x for x in fail));buka();g.locator('#lGear').tap();g.locator('#lTutup').tap();g.wait_for_timeout(800);semak('Kekal senyap selepas muat semula',e('return S.o.senyap&&!S.ac'))
    g.locator('#lBunyi').tap();semak('Suis di lobi menghidupkan semula',tunggu("S.ac?.state==='running'&&!S.o.senyap",8000));g.locator('#lGear').tap();g.locator('[data-f=bunyi]').tap();g.locator('[data-f=asal]').tap();semak('Kembali ke tetapan asal',e('return [S.o.utama,S.o.muzik,S.o.mainMuzik,S.o.mainAlam,S.o.lagu]')==[100,34,True,True,'tenang']);g.locator('#lTutup').tap()
    e("i.suasana('malam',{segera:true});return 0");g.wait_for_timeout(500);a=e('return S.sasaran()');semak('Malam: tiada kicauan, kanak-kanak lebih perlahan',a['burung']==0 and a['budak']<.1)
    semak('Tiada ralat',not ralat,str(ralat[:3]));b.close()
finally:
    if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
