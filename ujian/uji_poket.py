"""Ujian automatik Pocket Qibla. Guna: python3 ujian/uji_poket.py [url]   (perlu Playwright + Chrome)
Lokasi, sensor dan kamera ditiru. Ia tidak membuktikan ketepatan sensor telefon sebenar."""
import os,subprocess,sys,time,json
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8894/';P=None
if len(sys.argv)<2:P=subprocess.Popen(['python3','-m','http.server','8894','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info if not ok or info else '',flush=True)
TIRU="""window.__getar=[];navigator.vibrate=x=>{__getar.push(x);return true};window.__geo=[];window.__G=null;
navigator.geolocation.getCurrentPosition=(y,x,o)=>{__geo.push(o);const g=window.__G;setTimeout(()=>g?.lat!==undefined?y({coords:{latitude:g.lat,longitude:g.lon,accuracy:g.acc??20}}):x({code:g?.code??2}),60)};
window.__sensor=(h,b=8,goyang=0)=>{clearInterval(window.__i);let n=0;window.__i=setInterval(()=>{const j=goyang*(Math.sin(++n*12.9898)*43758.5453%1);dispatchEvent(Object.assign(new Event('deviceorientationabsolute'),{alpha:((-(typeof h==='function'?h():h)-j)%360+360)%360,beta:b,gamma:0,absolute:true}))},16)};"""
SEMUA=('camera','accelerometer','gyroscope','magnetometer')
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    ralat=[];luar=[]
    def halaman(simpan={},izin=SEMUA,w=390,h=844,sentuh=True):
        global c,g
        c=b.new_context(viewport={'width':w,'height':h},has_touch=sentuh,is_mobile=sentuh,timezone_id='Asia/Kuala_Lumpur',permissions=list(izin));g=c.new_page();g.add_init_script(TIRU);g.add_init_script("for(const [k,v] of Object.entries(%s))localStorage.setItem('iprayer3d.'+k,v)"%json.dumps({'ringan':'1',**simpan}))
        g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and ralat.append(m.text[:300]));g.on('request',lambda r:r.url.startswith(URL) or r.url.startswith(('data:','blob:','https://everyayah.com/','https://api.waktusolat.app/')) or luar.append(r.url));c.route('https://api.waktusolat.app/**',lambda r:r.abort())
        g.goto(URL);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000);return g
    e=lambda s:g.evaluate('()=>{const i=iprayer3d,K=i.poket,Q=i.panelPoket,A=i.avatar;'+s+'}')
    def buka(tunggu=True):
        g.locator('[data-buka=kiblat]').tap()
        if tunggu:g.wait_for_function("iprayer3d.poket.fasa==='guna'",timeout=90000);g.wait_for_timeout(500)
    def tutup():g.locator('#pKeluar').tap();g.wait_for_function("!iprayer3d.poket.aktif&&!document.querySelector('#lobi').hidden",timeout=60000);g.wait_for_timeout(200)
    teks=lambda s:g.locator(s).inner_text()
    POSE="A.nafas=0;return ['RightUpperArm','RightLowerArm','RightHand','RightIndexProximal','LeftHand'].map(n=>A.pemacu.tulang[n].quaternion.toArray())"
    # ---------- buka, jujukan dan kiblat ----------
    halaman();diam=lambda:(e('A.nafas=0;return 0'),g.wait_for_timeout(6000),e(POSE),e('A.nafas=1;return 0'))[2];awal=diam();semak('Lokasi tidak diminta sebelum Pocket Qibla dibuka',g.evaluate('__geo.length')==0);sebelum=e("return [i.pentas.babak.children.length,i.pentas.r.info.memory.geometries,i.pentas.r.info.memory.textures]")
    g.evaluate("()=>{__G={lat:3.0738,lon:101.5183,acc:18};__sensor(250)}");buka(False);g.wait_for_function("iprayer3d.poket.capai>.95",timeout=60000)
    r=e("const a=A.titik('RightHand'),s=A.titik('RightUpperLeg');return [a.distanceTo(s),K.kompas.akar.visible]");semak('Avatar mencapai poket dahulu, kompas belum kelihatan',r[0]<.3 and not r[1],str(r))
    g.wait_for_function("iprayer3d.poket.fasa==='guna'",timeout=90000);g.wait_for_timeout(700)
    r=e("const a=K.kompas.akar.position,t=K.tapak(),c=i.pentas.kamera,v=a.clone().project(c);return [a.distanceTo(t.h),c.position.distanceTo(a),(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,document.querySelector('#pKad').getBoundingClientRect().top,K.kompas.akar.visible]");semak('Kompas di atas tapak tangan, kamera dekat, kompas di tengah ruang kosong',r[0]<.13 and r[1]<.6 and abs(r[2]-195)<25 and 56<r[3]<r[4]-100 and r[5],str([round(float(x),2) for x in r]))
    semak('Arah, hala, beza dan jarak dipaparkan',[teks(x) for x in('#pKiblat','#pHala','#pBeza')]==['293°','250°','43°'] and '6,959' in teks('#pJarak') and 'kanan 43°' in teks('#pTajuk'),str([teks(x) for x in('#pKiblat','#pHala','#pBeza','#pJarak','#pTajuk')]));semak('Status: sensor sedia, lokasi dengan ralatnya','Sensor sedia' in teks('#pStatus') and '± 18 m' in teks('#pLokasi'))
    baca=lambda:e('Q.teksPada=0;Q.kemaskini(.016,performance.now());return 0')
    JARUM="const P=K.kompas,u=P.akar.getWorldDirection(new (P.akar.position.constructor)()),q=P.jarum.rotation.y*57.29578,c=P.piring.rotation.y*57.29578;const n=x=>((x+180)%360+360)%360-180;return [n(-q),n(-c)]" # sudut jarum dan utara dari atas kompas, ikut arah jam
    r=e(JARUM);semak('Jarum 3D menunjuk 43° ke kanan, utara pada piring 110° ke kanan',abs(r[0]-42.6)<1.5 and abs(r[1]-110)<1.5,str([round(x,1) for x in r]))
    r=e("const P=K.kompas,c=i.pentas.kamera,V=P.akar.position.constructor,a=P.akar.position.clone().project(c),k=P.kaabah.children[0].getWorldPosition(new V()).project(c);return Math.atan2((k.x-a.x)*c.aspect,k.y-a.y)*57.29578");semak('Pada skrin, Kaabah kecil berada di arah yang sama dengan jarum',30<r<56,f'{r:.0f}°')
    g.evaluate("__sensor(292.6)");g.wait_for_timeout(1800);semak('Sejajar: teks, cincin menyala dan getaran sekali','Anda menghadap kiblat' in teks('#pTajuk') and e("return K.kompas.kilau")>.8 and g.evaluate('__getar').count(35)==1,teks('#pTajuk'))
    # ---------- goyangan dan kelewatan ----------
    g.evaluate("__sensor(200,8,6)");g.wait_for_timeout(1500);r=g.evaluate("async()=>{const a=[];for(let k=0;k<40;k++){await new Promise(y=>setTimeout(y,30));a.push(iprayer3d.panelPoket.hala)}const m=a.reduce((x,y)=>x+y)/a.length;return [Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length),m]}");semak('Goyangan sensor ±6° ditapis',r[0]<2.6,f'sisa {r[0]:.2f}° daripada 3.46° (pelayar tiruan perlahan; ukuran tepat dalam uji_kompas.mjs)')
    g.evaluate("__sensor(200)");g.wait_for_timeout(1200);r=g.evaluate("async()=>{const t=performance.now();__sensor(260);const d=()=>Math.abs(((iprayer3d.panelPoket.hala-260+540)%360+360)%360-180);while(d()>6&&performance.now()-t<5000)await new Promise(y=>setTimeout(y,10));return performance.now()-t}");semak('Jarum mengikut pusingan 60° tanpa lengah ketara',r<900,f'{r:.0f} ms ke 90%')
    # ---------- kalibrasi ----------
    g.locator('#pStatus').tap();semak('Tekan status membuka panduan angka 8',g.locator('#pKalibrasi').is_visible() and 'angka 8' in teks('#pKalibrasi') and 'Sensor' in teks('#pKStatus') and '%' not in teks('#pKalibrasi'));g.locator('#pCubaSensor').tap();g.wait_for_timeout(1600);semak('Cuba semula sensor memulakan bacaan baru','Sensor sedia' in teks('#pKStatus'),teks('#pKStatus'));g.locator('#pSiap').tap()
    # ---------- kamera ----------
    g.evaluate("__sensor(292.6,88)");g.wait_for_timeout(1200);g.evaluate("window.__kanvas=document.querySelectorAll('canvas').length");g.locator('#pKamera').tap();g.wait_for_function("iprayer3d.panelPoket.kamera&&iprayer3d.panelPoket.video.videoWidth>0",timeout=20000);g.wait_for_timeout(1500)
    r=e("const G=Q.G,v=G.q.getWorldPosition(new (G.q.position.constructor)()).project(G.c);return [v.x,v.y,v.z,G.K.visible,document.querySelectorAll('canvas').length-__kanvas]");semak('Kamera: Kaabah di tengah, dilukis dengan renderer yang sama',abs(r[0])<.2 and abs(r[1])<.6 and r[2]<1 and r[3] and r[4]==0,str([round(float(x),2) for x in r]))
    if os.environ.get('GAMBAR'):g.screenshot(path=os.environ['GAMBAR'])
    g.evaluate("window.__t=iprayer3d.panelPoket.aliran.getTracks()");g.locator('.kTutup').tap();g.wait_for_timeout(300);semak('Tutup kamera mematikannya dan kembali ke kompas',g.evaluate("__t.every(t=>t.readyState==='ended')") and g.locator('#pKad').is_visible())
    # ---------- keluar dan masuk semula ----------
    tutup();r=e("return [i.pentas.babak.children.length,A.tambahan,i.lobi.cuti,i.pentas.kamera.near,i.pentas.kamera.up.y]");semak('Keluar: kompas dibuang, lobi sambung, kamera kembali',r[0]==sebelum[0] and r[1] is None and not r[2] and abs(r[3]-.02)>.001 and r[4]==1 and g.locator('#mulaBelajar').is_visible(),str(r));g.wait_for_timeout(2500)
    m=e("return [i.pentas.r.info.memory.geometries,i.pentas.r.info.memory.textures]")
    for _ in range(2):g.evaluate("__sensor(100)");buka();tutup()
    g.wait_for_timeout(1500);n=e("return [i.pentas.r.info.memory.geometries,i.pentas.r.info.memory.textures]");semak('Masuk dan keluar berulang: tiada sumber tertinggal',n[0]<=m[0] and n[1]<=m[1],f'{m} -> {n}')
    buka(False);g.wait_for_timeout(700);g.locator('#pKeluar').tap();g.wait_for_function("!iprayer3d.poket.aktif&&!document.querySelector('#lobi').hidden",timeout=30000);semak('Ditutup semasa kompas belum keluar: kembali ke lobi dengan selamat',e("return !A.tambahan&&i.lobi.aktif&&!i.lobi.cuti"))
    # ---------- solat selepas Pocket Qibla ----------
    akhir=diam();r=[max(min(abs(x-y),abs(x+y)) for x,y in zip(p1,p2)) for p1,p2 in zip(awal,akhir)];semak('Tulang lengan dan jari kembali tepat kepada pose lobi asal',max(r)<.002,str([round(x,5) for x in r]))
    g.evaluate("iprayer3d.avatar.nafas=1");g.locator('#mulaBelajar').tap();g.wait_for_function("!iprayer3d.lobi.aktif&&!document.body.classList.contains('diLobi')",timeout=60000);g.locator('[data-mod=solat]').tap();g.locator('#sMula').tap();g.wait_for_function("iprayer3d.solat.keadaan==='jalan'",timeout=20000);g.wait_for_timeout(1500);semak('Solat penuh masih berfungsi selepas Pocket Qibla',g.locator('#sLangkah').inner_text()!='' and e("return !K.aktif"));c.close()
    # ---------- tempat lain memberi arah lain ----------
    halaman();H2=[]
    for lat,lon,a in((51.5072,-.1276,119),(-33.8688,151.2093,277),(40.7128,-74.006,58)):
        g.evaluate("([a,b])=>{__G={lat:a,lon:b}}",[lat,lon]);e("Q.papar();return 0");g.wait_for_timeout(300);H2.append((teks('#pKiblat'),a));e("Q.sorok();return 0")
    semak('London, Sydney dan New York: arah berbeza dan betul',all(abs(int(x[:-1])-a)<=1 for x,a in H2),str(H2))
    # ---------- lokasi gagal ----------
    for kod,kata in((1,'tak dibenarkan'),(2,'GPS telefon'),(3,'terlalu lama')):
        g.evaluate("k=>{__geo.length=0;__G={code:k}}",kod);e("Q.papar();return 0");g.wait_for_timeout(400);baca();n=g.evaluate('__geo.length');semak(f'Lokasi gagal (kod {kod}): sebab jelas, tiada arah rekaan, zon ditawarkan',kata in teks('#pLokasi') and teks('#pKiblat')=='–' and 'Lokasi diperlukan' in teks('#pTajuk') and g.locator('#pZon select').is_visible() and n==(2 if kod==3 else 1),teks('#pLokasi'))
        if kod==1:g.evaluate("()=>{__G={lat:3.07,lon:101.52,acc:30}}");g.locator('#pCari').tap();g.wait_for_timeout(300);semak('Cuba lagi selepas lokasi dibenarkan',teks('#pKiblat')=='293°')
        if kod==3:g.locator('#pZon select').select_option('SBH07');g.wait_for_timeout(300);semak('Zon dipilih sendiri: arah ditanda sebagai anggaran','anggaran dari zon' in teks('#pLokasi') and teks('#pKiblat')!='–',teks('#pKiblat')+' '+teks('#pLokasi'))
        e("Q.sorok();return 0")
    g.evaluate("()=>{__G={lat:21.45,lon:39.85,acc:3000}}");e("Q.papar();return 0");g.wait_for_timeout(300);semak('Lokasi kurang tepat dekat Makkah: amaran arah boleh lari','boleh lari' in teks('#pLokasi'),teks('#pLokasi'));e("Q.sorok();return 0")
    g.evaluate("()=>{__G={lat:3.07,lon:101.52,acc:30000}}");e("Q.papar();return 0");g.wait_for_timeout(300);semak('Lokasi kasar di Malaysia: diberitahu, arah hampir sama','hampir sama' in teks('#pLokasi'),teks('#pLokasi'));
    # ---------- sensor tiada, ditolak ----------
    g.evaluate("clearInterval(window.__i)");e("Q.sorok();Q.papar();return 0");g.wait_for_timeout(3200);baca();semak('Tanpa sensor: dinyatakan, panduan manual ikut sudut sebenar','Sensor tiada' in teks('#pStatus') and '293° dari utara' in teks('#pTajuk') and 'barat laut' in teks('#pNota') and teks('#pHala')=='–' and g.locator('#pKamera').is_disabled(),teks('#pNota'));c.close()
    # ---------- tukar lokasi ----------
    halaman();g.evaluate("()=>{__G={lat:3.07,lon:101.52,acc:20};__sensor(250)}");e("Q.papar();return 0");g.wait_for_timeout(400);g.locator('#pTukar').tap();a=g.locator('#pTempatLain').is_visible() and g.locator('#pGunaZon').is_disabled();g.locator('#pSenaraiZon').select_option('SBH07');g.locator('#pGunaZon').tap();g.wait_for_timeout(300);z=teks('#pKiblat');n=g.evaluate('__geo.length')
    semak('Tukar lokasi: zon menggantikan GPS, juga untuk waktu solat',a and g.locator('#pTempatLain').is_hidden() and 'anggaran dari zon' in teks('#pLokasi') and z not in('–','293°') and e("return i.waktu.d.zon")=='SBH07',z+' '+teks('#pLokasi'))
    e("Q.sorok();Q.papar();return 0");g.wait_for_timeout(400);semak('Pilihan zon diingat, GPS tidak diminta lagi',teks('#pKiblat')==z and g.evaluate('__geo.length')==n and g.evaluate("localStorage.getItem('iprayer3d.kiblat.sumber')")=='zon')
    g.locator('#pTukar').tap();g.locator('#pGunaGps').tap();g.wait_for_timeout(400);semak('Kembali ke GPS dengan satu tekanan',teks('#pKiblat')=='293°' and 'Lokasi semasa' in teks('#pLokasi'),teks('#pLokasi'));g.locator('#pTukar').tap();g.keyboard.press('Escape');semak('Esc menutup pilihan lokasi sahaja',g.locator('#pTempatLain').is_hidden() and g.locator('#poket').is_visible());c.close()
    halaman();g.evaluate("()=>{__G={lat:3.07,lon:101.52};DeviceOrientationEvent.requestPermission=async()=>window.__izin||'denied'}");e("Q.papar();return 0");g.wait_for_timeout(600);baca();a='belum dibenarkan' in teks('#pStatus') and g.locator('#pIzin').is_visible() and teks('#pHala')=='–';g.evaluate("()=>{window.__izin='granted';__sensor(250)}");g.locator('#pIzin').click();g.wait_for_timeout(1500);baca();semak('Kebenaran sensor ditolak, kemudian dibenarkan dengan satu tekanan',a and teks('#pHala')=='250°' and g.locator('#pIzin').is_hidden(),teks('#pStatus')+teks('#pHala'));c.close()
    # ---------- melintang, avatar wanita, rig tidak menyokong ----------
    halaman({'model':'wanita'},w=844,h=390);g.evaluate("()=>{__G={lat:3.07,lon:101.52};__sensor(250)}");buka();r=e("const v=K.kompas.akar.position.clone().project(i.pentas.kamera),k=document.querySelector('#pKad').getBoundingClientRect();return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight,k.left,document.querySelector('#pKad').scrollHeight-document.querySelector('#pKad').clientHeight,window.orientation]");semak('Melintang, avatar wanita: kompas di sebelah kad, semua muat',r[0]<r[2]-120 and 120<r[1]<270 and r[3]<=0,str([round(float(x)) for x in r]));semak('Melintang: hala ikut bahagian atas skrin',teks('#pHala')==f"{(250+r[4])%360:.0f}°",f'orientasi {r[4]}, hala {teks("#pHala")}');tutup();c.close()
    halaman();g.evaluate("()=>{__G={lat:3.07,lon:101.52};__sensor(250);Object.defineProperty(iprayer3d.poket,'bolehGerak',{get:()=>false})}");buka();r=e("const v=K.kompas.akar.position.clone().project(i.pentas.kamera);return [v.x,v.y,K.kompas.akar.scale.x]");semak('Rig tanpa tulang yang perlu: kompas tetap muncul',abs(r[0])<.3 and r[2]>.99 and teks('#pBeza')=='43°',str(r));tutup();c.close()
    semak('Tiada sambungan ke luar, tiada ralat konsol',not luar and not ralat,str([luar[:3],ralat[:4]]));b.close()
finally:
    if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
