"""Ujian automatik lobi iPrayer 3D. Guna: python3 ujian/uji_lobi.py [url]   (perlu Playwright + Chrome)"""
import os,subprocess,sys,time,json
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8897/';P=None
if len(sys.argv)<2:
    import tempfile;d=tempfile.mkdtemp();os.symlink(H,d+'/I-Prayer-3D');P=subprocess.Popen(['python3','-m','http.server','8897','-d',d],stdout=-3,stderr=-3);URL+='I-Prayer-3D/';time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info if not ok or info else '',flush=True)
J="const i=iprayer3d,A=i.avatar,K=i.haram.kumpulan.children[1].children[0].position;"
# arah hadap badan = (pinggul kiri - pinggul kanan) x atas; dibandingkan dengan arah sebenar ke pusat Kaabah
HADAP="const L=A.titik('LeftUpperLeg'),R=A.titik('RightUpperLeg'),H=A.titik('Hips'),x=L.x-R.x,z=L.z-R.z,fx=-z,fz=x,kx=K.x-H.x,kz=K.z-H.z;return Math.acos((fx*kx+fz*kz)/Math.hypot(fx,fz)/Math.hypot(kx,kz))*57.2958;"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':360,'height':780},has_touch=True,is_mobile=True);g=c.new_page();ralat=[];luar=[];fail=[]
    g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and ralat.append(m.text[:300]));g.on('response',lambda r:r.status>=400 and ralat.append(f'{r.status} {r.url}'))
    g.on('request',lambda r:(fail.append(r.url),None if r.url.startswith(URL) or r.url.startswith(('data:','blob:')) else luar.append(r.url)))
    e=lambda s:g.evaluate('()=>{'+J+s+'}')
    def buka():g.goto(URL);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    buka();semak('Lobi dibuka dahulu, antara muka solat tersembunyi',g.locator('#mulaBelajar').is_visible() and not g.locator('#panel').is_visible())
    g.wait_for_function('iprayer3d.jemaah.sedia&&iprayer3d.jemaah.nampak===1',timeout=60000)
    semak('Tiada fail dari luar',not luar,str(luar[:3]));semak('Dewan solat asal tidak dimuat selagi tidak dipilih',not any('aset/masjid' in x for x in fail))
    # ---------- kiblat ----------
    for m in('lelaki','wanita'):
        if m=='wanita':g.locator('[data-buka=pakaian]').tap();g.locator('.lPilih button').nth(1).tap();g.wait_for_function("iprayer3d.avatar.kini.info.id==='wanita'",timeout=120000);g.locator('#lTutup').tap();g.wait_for_timeout(600)
        h=e(HADAP);semak(f'{m}: badan menghadap Kaabah',h<3,f'{h:.2f} darjah dari pusat Kaabah')
        t=e("const T=n=>A.titik(n);return ['Left','Right'].map(s=>[T(s+'Hand').y-T(s+'LowerArm').y,T(s+'MiddleDistal').y-T('Chest').y,T(s+'Hand').z-T('Chest').z])");semak(f'{m}: dua tangan menadah doa di hadapan dada',all(a>.08 and q>.05 and z>.1 for a,q,z in t),str([[round(v,2) for v in q] for q in t]))
    k=e("const c=i.pentas.kamera.position,a=A.titik('Hips');return [Math.atan2(a.x-c.x,a.z-c.z)*57.2958,c.z,K.z]");semak('Kamera di belakang avatar, Kaabah di hadapannya',abs(k[0])<30 and k[1]<0<k[2],f'sudut {k[0]:.0f} darjah, kamera z {k[1]:.1f}, Kaabah z {k[2]:.0f} m')
    # ---------- nafas ----------
    q=e("window.__n=[];return 0");
    for _ in range(12):g.wait_for_timeout(260);g.evaluate("()=>__n.push(iprayer3d.avatar.titik('RightHand').y)")
    r=g.evaluate("()=>Math.max(...__n)-Math.min(...__n)");semak('Avatar bernafas halus, tidak kaku dan tidak bergoyang',.0004<r<.03,f'{r*1000:.1f} mm')
    semak(f'Avatar duduk semasa berdoa',e("return A.titik('Head').y")<1.1)
    # ---------- jemaah 2D ----------
    n=e("let s=0,o=0;i.pentas.babak.traverse(x=>{if(x.isSkinnedMesh){s++;let p=x;while(p&&p!==A.akar)p=p.parent;o+=!p}});return [s,o,i.jemaah.geo.index.count/3,i.jemaah.geo.instanceCount,i.jemaah.orang.filter(x=>x.jenis==='diam').length]");semak('Jemaah latar 2D sahaja: tiada rangka 3D selain avatar utama',n[1]==0 and n[2]==2,f'{n[3]} orang, 2 segi tiga setiap orang, satu panggilan lukis')
    t=e("return new Promise(y=>{const o=i.jemaah.orang.filter(x=>x.jenis==='tawaf'),a=o.map(x=>[x.x,x.z]);setTimeout(()=>y(o.map((x,n)=>{const vx=x.x-a[n][0],vz=x.z-a[n][1];return vz*(K.x-x.x)-vx*(K.z-x.z)})),1500)})");semak('Tawaf: Kaabah sentiasa di sebelah kiri jemaah (lawan arah jam)',len(t)>150 and all(v>0 for v in t),f'{len(t)} orang')
    semak('Jemaah yang berdoa semuanya duduk',e("return i.jemaah.orang.filter(x=>x.pose==='doa').length")>=12 and not e("return i.jemaah.d.duduk.isi.filter(x=>x[0]==='qiam').length"))
    d=e("const o=i.jemaah.orang.filter(x=>x.jenis==='tawaf');let m=9;for(let a=0;a<o.length;a++)for(let b=a+1;b<o.length;b++)m=Math.min(m,Math.hypot(o[a].x-o[b].x,o[a].z-o[b].z));return m");semak('Jemaah tawaf tidak bertindih',d>.45,f'paling rapat {d:.2f} m')
    s=e("return i.jemaah.orang.filter(x=>['rukuk','sujud','tahiyat'].includes(x.pose)).map(x=>{const a=Math.atan2(K.x-x.x,K.z-x.z);return Math.abs(a-x.h)*57.3})");semak('Jemaah yang sedang solat menghadap Kaabah',s and max(s)<.5,f'{len(s)} orang')
    # ---------- suasana ----------
    for m in('pagi','tengah','petang','malam'):
        g.locator('#lCahaya').tap();g.locator(f'[data-cahaya={m}]').tap();x=e("return i.haram.peralihan?1:0");g.wait_for_function(f"iprayer3d.haram.mod==='{m}'&&!iprayer3d.haram.peralihan",timeout=30000);semak(f'Suasana {m}',True,'peralihan lancar' if x else 'sudah aktif')
    a=e("i.suasana('tengah',{segera:true});i.suasana('malam');i.haram.kemaskini(.9);const v=i.haram.u.uMalam.value.x;i.haram.kemaskini(2);return [v,i.haram.u.uMalam.value.x]");semak('Cahaya bertukar beransur-ansur, bukan melompat',0<a[0]<a[1],str([round(v,2) for v in a]))
    semak('Tiada lampu dinamik tambahan',e("let n=0;i.pentas.babak.traverse(o=>{n+=!!o.isLight&&o.visible});return n")<=3)
    # ---------- susun atur ----------
    LIHAT="""const V=K.clone(),W=innerWidth,Hh=innerHeight,s=v=>{const q=v.clone().project(i.pentas.kamera);return[(q.x+1)/2*W,(1-q.y)/2*Hh]};const g=i.haram.kumpulan.children[1].children[0];const c=[[5.9,-5.1],[-5.9,-5.1],[-6,4.9],[6,5.1]].flatMap(([x,z])=>[0,13.1].map(y=>s(g.localToWorld(V.clone().set(x,y,z)))));const kepala=s(A.titik('Head')),kaki=s(A.titik('LeftFoot').setY(0));const U=[...document.querySelectorAll('#lobi button')].filter(b=>b.offsetParent).map(b=>{const r=b.getBoundingClientRect();return[b.id||b.dataset.buka||b.dataset.nav,r.left,r.top,r.right,r.bottom]});return{x0:Math.min(...c.map(q=>q[0])),x1:Math.max(...c.map(q=>q[0])),y0:Math.min(...c.map(q=>q[1])),kepala,kaki,U,W,H:Hh,luah:document.documentElement.scrollWidth>W||document.documentElement.scrollHeight>Hh,mula:document.getElementById('mulaBelajar').getBoundingClientRect().top,nav:document.getElementById('lBawah').getBoundingClientRect().top}"""
    for w,h in((300,620),(360,780),(412,915),(640,300),(847,309),(640,360),(800,360),(915,412),(768,1024),(1366,768),(1920,1080)):
        g.set_viewport_size({'width':w,'height':h});g.wait_for_timeout(900);d=e(LIHAT);U=d['U'];kecil=[u[0] for u in U if min(u[3]-u[1],u[4]-u[2])<44];tindih=[(a[0],q[0]) for n,a in enumerate(U) for q in U[n+1:] if min(a[3],q[3])-max(a[1],q[1])>1 and min(a[4],q[4])-max(a[2],q[2])>1];had=d['mula'] if h>w else d['nav']
        tindih+=[u[0] for u in U if u[0] not in('mulaBelajar','laman','solat','quran','doa','profil') and u[4]>d['nav']+1];ok=d['x0']>-2 and d['x1']<w+2 and d['y0']>-2 and 0<d['kepala'][0]<w and d['kaki'][1]<had and d['kepala'][1]>0;semak(f'{w}x{h}: Kaabah penuh dan avatar kelihatan, butang tidak bertindih',ok and not kecil and not tindih and not d['luah'],f"Kaabah x {d['x0']:.0f}..{d['x1']:.0f}, atas {d['y0']:.0f}; kaki {d['kaki'][1]:.0f} < {had:.0f} kecil={kecil} tindih={tindih} luah={d['luah']}" if not(ok and not kecil and not tindih and not d['luah']) else '')
    g.set_viewport_size({'width':360,'height':780});g.wait_for_timeout(600)
    ing=e("return i.pentas.r.info.render");semak('Beban lobi ringan',ing['triangles']<120000 and ing['calls']<70,f"{ing['triangles']} segi tiga, {ing['calls']} panggilan lukis");saiz=sum(os.path.getsize(f'{H}/aset/haram/{f}') for f in os.listdir(H+'/aset/haram'));semak('Semua aset Masjidil Haram kecil',saiz<1.6e6,f'{saiz/1e6:.2f} MB')
    # ---------- penyesuaian mutu ----------
    x=e("const P=i.pentas,s={m:P.mutu,k:P.mutuAsal};i.henti();const lari=(d,n)=>{let t=performance.now()+1e5;P.rentak.lukisLalu=t;for(let q=0;q<n;q++)P.nilai(t+=d)},reset=(m,z)=>{P.siling=0;P.mutu=m;P.pasangMutu();P.rentak.sampel=Array(60).fill(16.7);P.rentak.hz=60;P.rentak.langkau=1;P.rentak.buruk=P.rentak.baik=P.rentak.jumlah=0;P.rentak.lambat.length=0;P.abaiHingga=0;P.mutuAsal=z},A2=P.abai;P.abai=()=>{};const o={};reset(0,0);P.rentak.sampel=[];lari(120,60);o.perlahan=P.mutu;reset(2,2);lari(16.7,900);o.tetap=P.mutu;reset(1,1);lari(16.7,60);P.nilai(1);lari(90,4);lari(16.7,300);o.sekejap=P.mutu;reset(3,1);lari(16.7,1600);o.pulih=P.mutu;P.abai=A2;P.mutuAsal=s.k;P.siling=0;P.mutu=s.m;P.pasangMutu();localStorage.removeItem('iprayer3d.mutu2');return o")
    semak('Mutu turun sendiri walaupun peranti sangat perlahan',x['perlahan']==4,str(x));semak('Mutu kekal selepas tersangkut sekejap, dan pulih apabila lancar',x['sekejap']==1 and x['pulih']==1 and x['tetap']==2,str(x));buka();g.wait_for_function('iprayer3d.jemaah.sedia')
    # ---------- helaian ----------
    for q in('[data-buka=misi]','[data-buka=ganjaran]','[data-buka=pencapaian]','[data-buka=pakaian]','[data-buka=masjid]','[data-buka=tetapan]','[data-nav=quran]','[data-nav=doa]','[data-nav=profil]'):
        g.locator(q).tap();ok=g.locator('#lHelai').is_visible() and len(g.locator('#lIsi').inner_text())>10 and 'undefined' not in g.locator('#lIsi').inner_text();g.locator('#lTutup').tap();ok=ok and not g.locator('#lHelai').is_visible()
        if not ok:semak('Helaian '+q,0)
    semak('Semua helaian dibuka dan ditutup',True)
    g.locator('[data-nav=doa]').tap();g.locator('[data-doa=solat] summary').tap();g.locator('.lTajukDoa').nth(1).tap();semak('Doa memaparkan teks yang sama dengan data solat',g.locator('.lAyat [lang=ar]').first.text_content()==json.load(open(H+'/data/solat.json'))['bacaan']['d1'][0]);g.locator('.lDengar').tap();g.wait_for_selector('.lAyat.kini',timeout=20000);semak('Doa boleh didengar',True);g.locator('#lTutup').tap();semak('Suara berhenti apabila helaian ditutup',e('return !i.solat.suara.sumber'))
    # ---------- peralihan ----------
    g.locator('#mulaBelajar').tap();g.wait_for_function("!document.body.classList.contains('diLobi')",timeout=60000);g.wait_for_timeout(900)
    semak('MULA BELAJAR SOLAT membuka mod belajar',g.locator('#panel').is_visible() and not g.locator('#mulaBelajar').is_visible() and e("return i.pemain.kini.id")=='berdiri' and not e("return i.pemain.modSolat"))
    semak('Jemaah latar hilang dan animasinya berhenti',e("return i.jemaah.berhenti&&!i.jemaah.mesh.visible"));f=e("return [i.pentas.kamera.fov,i.kamera.lepas]");semak('Kamera kembali kepada tetapan mod belajar',f==[34,False],str(f))
    data=json.load(open(H+'/data/posisi.json'));m=max(e(f"i.pemain.pergi('{x['id']}',{{t:1,main:false,segera:true}});A.kemaskini(0,0);"+HADAP) for x in data['posisi']);semak('Semua 10 posisi kekal menghadap Kaabah',m<6,f'paling jauh {m:.1f} darjah')
    # gerakan solat tidak disentuh oleh nafas lobi
    z=e("i.pemain.pergi('bersedekap',{t:1,main:false,segera:true});for(let q=0;q<200;q++)A.kemaskini(0,0);const a=A.titik('RightHand').clone(),T=A.pemacu.tulang.RightUpperArm.quaternion.toArray();const k=A.pemacu.klip.get('bersedekap').tracks.find(t=>/RightUpperArm\\.quaternion/.test(t.name)),v=[...k.values.slice(-4)];return Math.min(Math.hypot(...T.map((x,n)=>x-v[n])),Math.hypot(...T.map((x,n)=>x+v[n])))");semak('Gerakan solat sama tepat dengan klip asal',z<.004,f'beza {z:.5f}')
    g.locator('[data-mod=solat]').tap();g.locator('#solatPilih [data-v=subuh]').tap();g.locator('#sMula').tap();g.wait_for_function("iprayer3d.solat.jam>1",timeout=60000);semak('Solat penuh berjalan di hadapan Kaabah',e("return i.solat.keadaan")=='jalan' and len(g.locator('#sArab').inner_text())>5)
    g.locator('#kembali').tap();g.wait_for_function("iprayer3d.lobi.aktif&&!iprayer3d.lobi.gerak",timeout=60000);semak('Kembali ke lobi menghentikan solat dan suara',e("return i.solat.keadaan")=='sedia' and g.locator('#mulaBelajar').is_visible());h=e(HADAP);semak('Avatar menghadap Kaabah selepas kembali',h<3,f'{h:.2f} darjah')
    # dewan solat asal
    g.locator('[data-buka=masjid]').tap();g.locator('.lPilih button').nth(1).tap();g.locator('#lTutup').tap();g.locator('#mulaBelajar').tap();g.wait_for_function("iprayer3d.tempat.kini==='dewan'&&!document.body.classList.contains('diLobi')",timeout=90000);semak('Dewan solat asal masih boleh digunakan',e("return i.masjid.kumpulan.visible&&!i.haram.kumpulan.visible"));g.wait_for_timeout(800)
    g.locator('#kembali').tap();g.wait_for_function("iprayer3d.lobi.aktif&&iprayer3d.tempat.kini==='haram'",timeout=60000);g.wait_for_timeout(900);semak('Lobi kembali ke Masjidil Haram',e("return i.haram.kumpulan.visible&&!i.masjid.kumpulan.visible"))
    # ---------- kemajuan sebenar ----------
    e("localStorage.removeItem('iprayer3d.jejak');localStorage.setItem('iprayer3d.tempat','haram')");buka();g.locator('[data-buka=misi]').tap();semak('Misi bermula dari kosong',g.locator('.lTuntut').count()==0);g.locator('#lTutup').tap();g.locator('#mulaBelajar').tap();g.wait_for_function("!document.body.classList.contains('diLobi')",timeout=60000)
    for x in('berdiri','rukuk','sujud'):g.locator(f'.posisi[data-id={x}]').evaluate('n=>n.click()');g.wait_for_function("iprayer3d.pemain.tamat",timeout=90000)
    g.locator('#kembali').tap();g.wait_for_function("iprayer3d.lobi.aktif&&!iprayer3d.lobi.gerak",timeout=60000);g.locator('[data-buka=misi]').tap();g.locator('.lTuntut').first.tap();semak('Misi dikira daripada gerakan yang ditonton, mata dituntut',e("return i.kemajuan.d.mata")==20 and e("return i.kemajuan.d.posisi.length")==3);g.locator('#lTutup').tap()
    buka();semak('Kemajuan kekal selepas dibuka semula',e("return i.kemajuan.d.mata")==20)
    # ---------- bahasa ----------
    T=json.load(open(H+'/data/bahasa.json'))['teks'];g.evaluate("k=>{window.__k=k}",T);sisa="n=>{const r=[],w=document.createTreeWalker(document.getElementById('lobi'),4);while(w.nextNode()){const k=w.currentNode.data.trim();if(k&&Object.hasOwn(__k,k)&&__k[k][n]!==k)r.push(k)}for(const e of document.querySelectorAll('#lobi [aria-label]')){const k=e.getAttribute('aria-label');if(Object.hasOwn(__k,k)&&__k[k][n]!==k)r.push(k)}return r}"
    for n,l in enumerate(('en','zh','ta','ar')):
        g.locator('[data-buka=tetapan]').tap();g.locator(f'.lBahasa [lang={l}]').tap();g.wait_for_function(f"document.documentElement.lang==='{l}'");g.locator('#lTutup').tap();r=[]
        for q in('[data-buka=misi]','[data-buka=ganjaran]','[data-buka=pencapaian]','[data-buka=pakaian]','[data-buka=masjid]','[data-buka=tetapan]','[data-nav=quran]','[data-nav=doa]','[data-nav=profil]'):g.locator(q).tap();g.wait_for_timeout(60);r+=g.evaluate(sisa,n);g.locator('#lTutup').tap()
        lebih=g.evaluate("()=>[...document.querySelectorAll('#lobi .nama,#mulaBelajar span')].filter(x=>x.scrollWidth>x.parentNode.clientWidth+1).map(x=>x.textContent)");semak(f'Lobi dalam bahasa {l}',not r and not lebih,f'tinggal {r[:5]} lebih {lebih}' if r or lebih else '')
    semak('Tiada ralat dalam konsol',not ralat,str(ralat[:4]))
finally:
  if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
