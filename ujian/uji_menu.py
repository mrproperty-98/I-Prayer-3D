"""Ujian menu aksi avatar. Guna: python3 ujian/uji_menu.py   (perlu Playwright + Chrome)
Dengan Kira Rakaat dipaparkan: SOAL='?rakaat=1' python3 ujian/uji_menu.py"""
import os,subprocess,sys,time
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));S=os.environ.get('SOAL','');BIL=4 if 'rakaat=1' in S else 3;U='http://localhost:8895/'+S;P=subprocess.Popen(['python3','-m','http.server','8895','-d',H],stdout=-3,stderr=-3);time.sleep(.7);LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info if not ok or info else '',flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ralat=[]
    def halaman(w,h,sentuh=True):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=sentuh,is_mobile=sentuh);g=c.new_page();g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and ralat.append(m.text[:300]));buka(g);return c,g
    def buka(g):g.goto(U);g.wait_for_function('window.iprayer3d?.siap',timeout=240000);g.wait_for_selector('#muat',state='detached',timeout=60000);g.wait_for_timeout(300)
    ada=lambda g:g.evaluate('iprayer3d.menu.terbuka');dada=lambda g:g.evaluate('iprayer3d.ketuk.skrin()')
    def tutup(g):
        if ada(g):g.evaluate('iprayer3d.menu.tutup()');
        g.wait_for_function("document.getElementById('aMenu').hidden&&!iprayer3d.lobi.alih",timeout=20000)
    c,g=halaman(412,915);cdp=c.new_cdp_session(g)
    def sentuh(titik,jari=1,tahan=0):
        T=lambda q:[{'x':q[0]+i*40,'y':q[1],'id':i} for i in range(jari)]
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':T(titik[0])})
        for q in titik[1:]:cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':T(q)});g.wait_for_timeout(30)
        if tahan:g.wait_for_timeout(tahan)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});g.wait_for_timeout(350)
    # ---------- kesan ketukan ----------
    # kawasan ketukan dibandingkan dengan piksel avatar yang sebenar
    r=g.evaluate("""async()=>{const i=iprayer3d,P=i.pentas,T=await import('three');i.henti();const A=i.avatar.akar,l=[];P.babak.traverse(o=>{if(o.isMesh&&o.visible){let q=o;while(q&&q!==A)q=q.parent;if(!q||o.name==='BayangLantai')l.push(o)}});
      l.forEach(o=>o.visible=false);const bg=P.babak.background,W=103,H=229,G=P.r.getContext(),px=new Uint8Array(W*H*4),baca=w=>{const t=new T.WebGLRenderTarget(W,H);P.babak.background=new T.Color(w);P.r.setRenderTarget(t);P.r.render(P.babak,P.kamera);P.r.readRenderTargetPixels(t,0,0,W,H,px);P.r.setRenderTarget(null);return px.slice()},a=baca(0),c=baca(0xffffff);P.babak.background=bg;l.forEach(o=>o.visible=true);
      let av=0,kena=0,luar=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=((H-1-y)*W+x)*4,ada=Math.abs(a[k]-c[k])<90,h=i.ketuk.kena((x+.5)*4,(y+.5)*4);av+=ada;if(ada&&h)kena++;if(!ada&&h)luar++}return [av,kena,luar]}""")
    semak('Kawasan ketukan sepadan dengan badan avatar',r[0]>300 and r[1]/r[0]>.85 and r[2]/r[0]<.30,f'{r[1]/r[0]:.0%} badan dikesan, lebihan {r[2]/r[0]:.0%} keliling badan');buka(g)
    d=dada(g);g.touchscreen.tap(*d);g.wait_for_timeout(700);semak('Ketuk avatar membuka menu, dan ia kekal terbuka',ada(g) and g.locator('#aMenu').is_visible() and g.locator('#aTajuk').inner_text().upper()=='PILIH AKSI')
    semak('Masih di lobi, tiada navigasi',g.evaluate("iprayer3d.lobi.aktif&&document.body.classList.contains('diLobi')"))
    semak(f'{BIL} pilihan dan butang tutup',[x.upper() for x in g.locator('.aPilih b').all_inner_texts()]==['TUKAR JANTINA','KOMPAS KIBLAT','TASBIH','KIRA RAKAAT'][:BIL] and g.locator('.aTutup').is_visible())
    g.evaluate('iprayer3d.menu.buka();iprayer3d.menu.buka()');semak('Menu tidak dibuka berganda',g.locator('#aMenu').count()==1 and g.locator('.aPilih').count()==BIL)
    x0=g.evaluate('iprayer3d.lobi.seretKe');sentuh([(200,300),(260,300),(330,300)]);semak('Babak 3D tidak bergerak semasa menu terbuka',g.evaluate('iprayer3d.lobi.seretKe')==x0==0);tutup(g)
    d=dada(g);sentuh([d,(d[0]+15,d[1]),(d[0]+60,d[1]),(d[0]+110,d[1])]);semak('Seret kamera dari atas avatar tidak membuka menu',not ada(g))
    sentuh([d,(d[0]+60,d[1]),(d[0]+30,d[1]),d]);semak('Seret pergi dan balik ke titik asal juga tidak membuka menu',not ada(g));g.wait_for_function('Math.abs(iprayer3d.lobi.seret)<.01',timeout=30000)
    sentuh([dada(g)],tahan=900);semak('Tekan lama bukan ketukan',not ada(g));sentuh([dada(g)],jari=2);semak('Dua jari bukan ketukan',not ada(g))
    for n,q in(('Kaabah',(206,360)),('jemaah latar',(110,520)),('lantai',(110,735)),('langit',(300,262))):
        g.touchscreen.tap(*q);g.wait_for_timeout(200)
        if ada(g):semak('Ketuk '+n+' tidak membuka menu',0);tutup(g)
    semak('Ketuk Kaabah, jemaah, lantai atau langit tidak membuka menu',not ada(g))
    # ---------- tutup ----------
    def bukaMenu():g.touchscreen.tap(*dada(g));g.wait_for_function('iprayer3d.menu.terbuka',timeout=5000);g.wait_for_function('!iprayer3d.lobi.alih',timeout=20000)
    bukaMenu();g.locator('.aTutup').tap();g.wait_for_timeout(400);semak('Butang tutup berfungsi',not ada(g) and g.locator('#aMenu').is_hidden() and g.locator('#mulaBelajar').is_visible())
    bukaMenu();g.touchscreen.tap(206,300);g.wait_for_timeout(400);semak('Ketuk di luar menutup menu',not ada(g));g.wait_for_function('!iprayer3d.lobi.alih')
    bukaMenu();g.locator('[data-nav=quran]').tap();g.wait_for_timeout(300);semak('Navigasi bawah kekal berfungsi semasa menu terbuka',not ada(g) and g.locator('#lHelai').is_visible() and g.locator('#lTajuk').inner_text()=='Al-Quran');g.locator('#lTutup').tap();g.wait_for_timeout(300)
    # ---------- jantina ----------
    for j,nama,kini in(('wanita','Perempuan','lelaki'),('lelaki','Lelaki','wanita')):
        bukaMenu();g.locator('[data-aksi=jantina]').tap();ok=g.locator('.aJantina b').all_inner_texts()==['Lelaki','Perempuan'] and g.locator('.aJantina [aria-checked=true]').get_attribute('data-f')==kini
        g.locator(f'.aJantina [data-f={j}]').tap();g.wait_for_timeout(200);ok=ok and g.evaluate('iprayer3d.avatar.kini.info.id')==kini and g.locator(f'.aJantina [data-f={j}]').get_attribute('aria-checked')=='true' and g.evaluate("[...document.querySelectorAll('.aJantina img')].every(x=>x.complete&&x.naturalWidth>0)");semak(f'{nama}: pratonton dahulu, avatar belum bertukar',ok)
        g.locator('.aSah').tap();g.wait_for_function(f"iprayer3d.avatar.kini.info.id==='{j}'&&!iprayer3d.menu.terbuka",timeout=120000);semak(f'{nama}: avatar dimuat selepas disahkan dan pilihan disimpan',g.evaluate("localStorage.getItem('iprayer3d.model')")==j);g.wait_for_timeout(400)
        buka(g);semak(f'{nama}: kekal selepas aplikasi dibuka semula',g.evaluate('iprayer3d.avatar.kini.info.id')==j and g.evaluate('iprayer3d.avatar.kini.lengkap'))
    bukaMenu();g.locator('[data-aksi=jantina]').tap();g.locator('.aJantina [data-f=wanita]').tap();g.locator('.aTutup').tap();semak('Kembali tanpa mengesahkan tidak menukar avatar',g.evaluate('iprayer3d.avatar.kini.info.id')=='lelaki' and g.locator('.aPilih').count()==BIL)
    # ---------- ciri sedia ada ----------
    g.locator('[data-aksi=tasbih]').tap();g.wait_for_selector('#tKira');g.locator('#tKira').tap();g.locator('#tKira').tap();semak('Tasbih membuka tasbih sedia ada dan kiraannya berfungsi',not ada(g) and g.locator('#tNombor').inner_text()=='2' and g.locator('#tKira').count()==1);g.locator('#lTutup').tap();g.wait_for_timeout(400)
    bukaMenu();g.locator('[data-aksi=kiblat]').tap();g.wait_for_function("iprayer3d.poket.fasa==='guna'",timeout=90000);semak('Kompas membuka Pocket Qibla sedia ada',g.locator('#pKeluar').is_visible() and g.locator('#poket').count()==1 and not ada(g));d=(206,300);g.touchscreen.tap(*d);g.wait_for_timeout(200);semak('Menu tidak terbuka semasa kompas digunakan',not ada(g));g.locator('#pKeluar').tap();g.wait_for_function('!iprayer3d.poket.aktif&&!iprayer3d.lobi.cuti',timeout=90000);g.wait_for_timeout(500)
    bukaMenu();semak('Menu boleh dibuka semula selepas kompas',ada(g));g.locator('[data-nav=solat]').tap();g.wait_for_function("!document.body.classList.contains('diLobi')",timeout=60000);g.wait_for_timeout(500);semak('Belajar Solat terus dari menu terbuka, menu hilang',not ada(g) and g.locator('#panel').is_visible() and g.evaluate("iprayer3d.pemain.kini.id")=='berdiri')
    g.touchscreen.tap(190,330);g.wait_for_timeout(300);semak('Ketuk avatar dalam mod belajar tidak membuka menu',not ada(g));c.close()
    # ---------- susun atur ----------
    buruk=[]
    for w,h in((300,620),(360,640),(360,780),(412,915),(640,300),(640,360),(800,360),(915,412),(768,1024),(1366,768),(1920,1080)):
        c,g=halaman(w,h);g.evaluate("localStorage.setItem('iprayer3d.tempat2',JSON.stringify({zon:'SGR01'}))")
        for bhs in('ms','ta','ar'):
            g.evaluate('async b=>{iprayer3d.menu.tutup({segera:true});await iprayer3d.Bahasa.pilih(b);iprayer3d.panelLobi.ruang();iprayer3d.menu.buka()}',bhs)
            for v in('aksi','jantina'):
                g.evaluate('v=>iprayer3d.menu.tukarPandangan(v)',v);g.wait_for_timeout(500);g.wait_for_function('!iprayer3d.lobi.alih',timeout=20000);g.evaluate('iprayer3d.bingkai(performance.now()+50)')
                q=g.evaluate("""async()=>{const T=await import('three'),i=iprayer3d,R=e=>e.getBoundingClientRect(),m=R(document.getElementById('aMenu')),s=[],W=innerWidth,H=innerHeight,tindih=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
                  if(m.left<0||m.top<0||m.right>W||m.bottom>H)s.push('keluar skrin');for(const n of['lBawah','lPlat','lWaktu','lGear'])if(tindih(m,R(document.getElementById(n))))s.push('melindungi '+n);
                  for(const b of document.querySelectorAll('#aMenu button')){const r=R(b);if(r.height<43.5||r.width<43.5)s.push('kecil '+(b.dataset.f||''));if(b.scrollWidth>b.clientWidth+1)s.push('teks lebih '+b.dataset.f)}
                  const V=(x,y,z)=>{const v=new T.Vector3(x,y,z).project(i.pentas.kamera);return[(v.x+1)/2*W,(1-v.y)/2*H]},h=i.avatar.titik('Head'),p=i.avatar.titik('Hips'),K=i.haram.kumpulan.children[1].children[0],Q=[[5.9,-5.1],[-5.9,-5.1],[-6,4.9],[6,5.1]].flatMap(([x,z])=>[0,13.1].map(y=>{const v=K.localToWorld(new T.Vector3(x,y,z));return V(v.x,v.y,v.z)}));
                  const kotak=q=>({left:Math.min(...q.map(a=>a[0])),right:Math.max(...q.map(a=>a[0])),top:Math.min(...q.map(a=>a[1])),bottom:Math.max(...q.map(a=>a[1]))}),k=kotak(Q),a=kotak([V(h.x-.2,h.y+.15,h.z),V(p.x+.25,p.y-.05,p.z)]);
                  for(const[n,z]of[['Kaabah',k],['avatar',a]]){if(tindih(m,z))s.push('menu menutup '+n);if(z.left<0||z.right>W||z.top<0)s.push(n+' keluar skrin')}return s}""")
                if q:buruk.append((w,h,bhs,v,q))
        c.close()
    semak('11 saiz, 3 bahasa: menu muat, avatar dan Kaabah kelihatan, navigasi tidak dilindungi',not buruk,str(buruk[:6]))
    # ---------- desktop ----------
    c,g=halaman(1366,768,False);d=dada(g);g.mouse.move(*d);g.wait_for_timeout(100);a=g.evaluate("iprayer3d.pentas.kanvas.style.cursor");g.mouse.move(400,600);g.wait_for_timeout(100);semak('Penunjuk tetikus bertukar di atas avatar sahaja',a=='pointer' and g.evaluate("iprayer3d.pentas.kanvas.style.cursor")=='')
    g.mouse.click(*d);g.wait_for_timeout(500);semak('Klik tetikus membuka menu',ada(g));g.keyboard.press('Escape');g.wait_for_timeout(400);semak('Escape menutup menu',not ada(g));g.wait_for_function('!iprayer3d.lobi.alih')
    d=dada(g);g.mouse.move(*d);g.mouse.down();g.mouse.move(d[0]+120,d[1],steps=6);g.mouse.up();g.wait_for_timeout(300);semak('Seret tetikus tidak membuka menu',not ada(g))
    g.locator('#lAvatar').focus();g.keyboard.press('Enter');g.wait_for_timeout(400);f=lambda:g.evaluate("document.activeElement.dataset.f||document.activeElement.id");s=[ada(g),f()];g.keyboard.press('ArrowDown');s.append(f());g.keyboard.press('ArrowDown');s.append(f());g.keyboard.press('ArrowUp');g.keyboard.press('ArrowUp');g.keyboard.press('Enter');g.wait_for_timeout(200);s.append(f());g.keyboard.press('Escape');s.append(f());g.keyboard.press('Escape');g.wait_for_timeout(300);s+=[ada(g),f()]
    semak('Papan kekunci: Enter, anak panah dan Escape',s==[True,'jantina','kiblat','tasbih','lelaki','jantina',False,'lAvatar'],str(s))
    # avatar gagal dimuat: menu kekal, avatar lama kekal
    g.route('**/wanita-3.glb.gz',lambda r:r.abort());g.evaluate("iprayer3d.avatar.simpanan.delete('wanita')");g.evaluate("iprayer3d.menu.buka();iprayer3d.menu.tukarPandangan('jantina')");g.locator('.aJantina [data-f=wanita]').click();g.locator('.aSah').click();g.wait_for_function("!iprayer3d.menu.memuat",timeout=60000);g.wait_for_timeout(200);semak('Avatar gagal dimuat: makluman dipaparkan, avatar asal kekal',ada(g) and g.evaluate('iprayer3d.avatar.kini.info.id')=='lelaki' and g.locator('#makluman').is_visible());ralat[:]=[x for x in ralat if 'fetch' not in x.lower() and 'muat' not in x.lower()]
    for _ in range(25):g.evaluate("iprayer3d.menu.tutup({segera:true});iprayer3d.menu.buka()")
    g.evaluate("window.__k=0;const m=iprayer3d.menu,a=m.ruang.bind(m);m.ruang=()=>{__k++;a()};dispatchEvent(new Event('resize'))");semak('Pendengar tidak bertambah selepas dibuka 25 kali',g.evaluate('__k')==1,str(g.evaluate('__k')))
    semak('Tiada ralat dalam konsol',not ralat,str(ralat[:4]));b.close()
finally:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
