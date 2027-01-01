"""Ujian automatik tasbih dan notifikasi. Guna: python3 ujian/uji_alat.py [url]   (perlu Playwright + Chrome)
Pelayan notifikasi ditiru. Kiblat: uji_poket.py dan uji_kompas.mjs"""
import os,subprocess,sys,time,json
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8895/';P=None
if len(sys.argv)<2:P=subprocess.Popen(['python3','-m','http.server','8895','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info if not ok or info else '',flush=True)
TIRU="""window.__getar=[];navigator.vibrate=x=>{__getar.push(x);return true};
window.__hala=h=>{clearInterval(window.__i);window.__i=setInterval(()=>dispatchEvent(Object.assign(new Event('deviceorientationabsolute'),{alpha:((-h)%360+360)%360,beta:window.__beta??5,gamma:0,absolute:true})),40)};
if(window.PushManager){let s=null;const buat=k=>s={endpoint:'https://fcm.googleapis.com/fcm/send/uji',options:{applicationServerKey:k.buffer||k},unsubscribe:async()=>{s=null;return true},toJSON(){return{endpoint:this.endpoint,keys:{p256dh:'B'.repeat(87),auth:'A'.repeat(22)}}}};PushManager.prototype.getSubscription=async()=>s;PushManager.prototype.subscribe=async o=>{window.__kunci=o.applicationServerKey.length;return buat(o.applicationServerKey)}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required'])
    ralat=[];rpc=[];K={'ok':True}
    def halaman(simpan={},izin=('notifications','camera','accelerometer','gyroscope','magnetometer')):
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id='Asia/Kuala_Lumpur',permissions=list(izin));g=c.new_page();g.add_init_script(TIRU)
        g.add_init_script("for(const [k,v] of Object.entries(%s))if(localStorage.getItem('iprayer3d.'+k)===null)localStorage.setItem('iprayer3d.'+k,v)"%json.dumps(simpan))
        g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and ralat.append(m.text[:300]))
        c.route('https://api.waktusolat.app/**',lambda r:r.abort())
        def sb(r):
            f=r.request.url.split('/')[-1];rpc.append((f,r.request.post_data_json));h={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
            if r.request.method=='OPTIONS':return r.fulfill(status=200,headers=h)
            if not K['ok']:return r.abort()
            r.fulfill(json='BLjrHYCjfNYL0m9b6AoAMwCEgMVmREOl5uWTSkyOqu-jfujV4nX2VnbfxXPuegoE66BBK9WwIgglYQDzUKFyQsc' if f=='kunci_noti' else {'ok':True},headers=h)
        c.route('https://wrjtyxevndmcmrcxobtl.supabase.co/**',sb);buka(g);return c,g
    def buka(g,q=''):g.goto(URL+q);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    def e(s):return g.evaluate('()=>{const i=iprayer3d,T=i.tasbih,N=i.noti;'+s+'}')
    S={'tempat2':json.dumps({'zon':'SGR01'})}
    # ---------- tasbih ----------
    c,g=halaman(S);g.locator('[data-buka=tasbih]').tap();w=json.load(open(H+'/data/wirid.json'))['bacaan'];ar=lambda:g.locator('.tBaca [lang=ar]').first.inner_text()
    semak('Teks zikir sama dengan data wirid',ar()==w['z1'][0]);
    for _ in range(5):g.locator('#tKira').tap()
    semak('Kira, biji bertambah dan bergetar',g.locator('#tNombor').inner_text()=='5' and g.locator('#tBiji .ada').count()==5 and g.evaluate('__getar.length')==5);g.locator('#tUndur').tap();semak('Undur satu',g.locator('#tNombor').inner_text()=='4' and 'Hari ini 4' in g.locator('#tJumlah').inner_text())
    klik=lambda n:g.evaluate("n=>{for(let i=0;i<n;i++)document.querySelector('#tKira').click()}",n)
    klik(29);semak('33 kali: bertukar sendiri kepada Alhamdulillah',ar()==w['z2'][0] and g.locator('#tNombor').inner_text()=='0');g.locator('#tUndur').tap();semak('Undur merentas sasaran',ar()==w['z1'][0] and g.locator('#tNombor').inner_text()=='32',ar())
    klik(1);klik(33);klik(33);t=g.locator('.tBaca [lang=ar]').all_inner_texts();semak('Selepas 99: tahlil penutup daripada data wirid',t==[w[k][0] for k in('w3','w4a','w4b','w4c')] and g.locator('#tKira').count()==0 and 'Hari ini 99' in g.locator('#tJumlah').inner_text(),str(t))
    buka(g);g.locator('[data-buka=tasbih]').tap();semak('Kekal selepas aplikasi dibuka semula',e("return T.selesai&&T.jumlah===99"));g.locator('[data-f=lagi]').tap()
    g.locator('[data-f=z-ist]').tap();klik(100);semak('Sasaran 100 dan pusingan','pusingan 1' in g.locator('#tSasar').inner_text() and g.locator('#tBiji .ada').count()==33,g.locator('#tSasar').inner_text());klik(1);semak('Pusingan kedua bermula',g.locator('#tNombor').inner_text()=='1' and 'pusingan 2' in g.locator('#tSasar').inner_text())
    g.locator('#tSemula').tap();x=g.locator('#tNombor').inner_text();g.locator('[data-f=semula]').tap();semak('Mula semula boleh dibatalkan',x=='0' and g.locator('#tNombor').inner_text()=='1')
    g.locator('[data-f=z-bebas]').tap();klik(40);semak('Kiraan bebas tanpa had',g.locator('#tNombor').inner_text()=='40' and g.locator('#tBiji .ada').count()==7);g.locator('[data-f=getar]').tap();n=g.evaluate('__getar.length');klik(3);semak('Getaran boleh dimatikan',g.evaluate('__getar.length')==n);g.locator('#lTutup').tap()
    # ---------- notifikasi ----------
    g.locator('[data-buka=tetapan]').tap();g.locator('[data-f=noti]').tap();semak('Tiada sambungan ke pelayan sebelum notifikasi dihidupkan',not rpc,str(rpc[:2]));g.locator('[data-f=n-waktu]').tap();g.wait_for_function("document.querySelector('[data-f=n-waktu]').getAttribute('aria-checked')==='true'&&!iprayer3d.noti.sibuk",timeout=20000)
    d=[x for x in rpc if x[0]=='simpan_noti' and x[1]];d=d[-1][1]['p'] if d else {};semak('Hidupkan waktu solat: zon, bahasa dan lima waktu dihantar',d.get('zon')=='SGR01' and d.get('waktu')==31 and d.get('bahasa')=='ms' and d.get('tz')=='Asia/Kuala_Lumpur' and g.evaluate('__kunci')==65 and 'Dah hidup' in g.locator('#lIsi').inner_text(),str(d)[:200])
    semak('Nama dan rekod solat tidak dihantar',set(d)<={'endpoint','p256dh','auth','bahasa','tz','zon','lat','lon','hanafi','waktu','ingat','qada','qada_ada','tidur','tahajud','bangun','lama'},str(set(d)))
    g.locator('[data-f=w-subuh]').tap();g.wait_for_timeout(1800);d=[x for x in rpc if x[0]=='simpan_noti' and x[1]][-1][1]['p'];semak('Boleh pilih waktu tertentu',d['waktu']==30)
    K['ok']=False;g.locator('[data-f=n-ingat]').tap();g.wait_for_function("!iprayer3d.noti.sibuk",timeout=20000);semak('Pelayan gagal: suis kembali mati dan pengguna diberitahu',g.locator('[data-f=n-ingat]').get_attribute('aria-checked')=='false' and 'tak dapat dihidupkan' in g.locator('#lIsi').inner_text());K['ok']=True
    # push sebenar ke service worker
    e("i.kemajuan.namakan('Aisyah');i.jejakSolat.tetap('2026-12-20','asar','x');i.jejakSolat.tetap('2026-12-20','isyak','x');return 0");g.wait_for_timeout(1600);cdp=c.new_cdp_session(g);R=[];cdp.on('ServiceWorker.workerRegistrationUpdated',lambda x:R.extend(x['registrations']));cdp.send('ServiceWorker.enable');g.wait_for_timeout(600)
    asal='/'.join(URL.split('/')[:3]);rid=next((r['registrationId'] for r in reversed(R) if r['scopeURL'].startswith(URL[:-1])),None);semak('Service worker berdaftar',rid is not None)
    def tolak(x):
        cdp.send('ServiceWorker.deliverPushMessage',{'origin':asal,'registrationId':rid,'data':json.dumps(x)});g.wait_for_timeout(900);return g.evaluate("async()=>(await(await navigator.serviceWorker.ready).getNotifications()).map(n=>[n.title,n.body,n.tag,n.data])")
    n=tolak({'j':'waktu','w':'maghrib','m':1798802160000,'t':'Dah masuk waktu Maghrib','b':'7:16 PM. Jom solat.'});semak('Notifikasi masuk waktu',any(x[0]=='Dah masuk waktu Maghrib' and x[3]['azan']=='maghrib' for x in n),str(n))
    n=tolak({'j':'qada','satu':'{nama} ada satu solat yang masih belum diqada.','ramai':'{nama} ada {n} solat yang masih belum diqada.','anda':'Anda'});semak('Notifikasi qada: nama dan bilangan diisi dalam telefon',any(x[1]=='Aisyah ada 2 solat yang masih belum diqada.' for x in n),str(n))
    g.locator('[data-f=n-waktu]').tap();g.wait_for_function("!iprayer3d.noti.sibuk",timeout=20000);g.wait_for_timeout(300);semak('Matikan semua: langganan dipadam di pelayan',rpc[-1][0]=='henti_noti' and not e("return N.o.ep"),str(rpc[-1]))
    # ---------- dibuka dari notifikasi ----------
    buka(g,'?azan=subuh&m=1798754760000');g.wait_for_selector('#wKad:not([hidden])',timeout=9000);g.wait_for_timeout(300);semak('Dari notifikasi Subuh: kad azan muncul, alamat dibersihkan','Subuh' in g.locator('#wKadTajuk').inner_text() and '?' not in g.url);g.locator('#wPenuh').tap();g.wait_for_timeout(500);semak('Azan penuh Subuh guna rakaman azan Subuh',e("return i.azan.kini+(i.azan.suara.src.endsWith('subuh.mp3')&&!i.azan.suara.paused)")=='subuhtrue');g.locator('#wTutup').tap()
    buka(g,'?buka=qada');g.wait_for_selector('.wQada',timeout=9000);semak('Dari notifikasi qada: senarai qada terbuka',g.locator('.wQada li').count()==2);c.close()
    c,g=halaman(S,('camera','accelerometer','gyroscope','magnetometer'));g.locator('[data-buka=tetapan]').tap();g.locator('[data-f=noti]').tap();g.locator('[data-f=n-ingat]').tap();g.wait_for_timeout(800);x=g.locator('#lIsi').inner_text();semak('Izin ditolak: diterangkan, suis kekal mati',('disekat' in x or 'belum dibenarkan' in x) and g.locator('[data-f=n-ingat]').get_attribute('aria-checked')=='false');c.close()
    # ---------- aplikasi boleh dipasang ----------
    m=json.load(open(H+'/app.webmanifest'));semak('Manifest dan ikon lengkap',all(os.path.exists(f'{H}/{i["src"]}') for i in m['icons']) and m['display']=='standalone')
    c,g=halaman({'tasbih':'{"n":-4,"pilih":"constructor","sasar":7}','noti':'{"w":"x","tidur":"99:99"}'});semak('Data simpanan rosak tidak menghentikan aplikasi',e("return T.o.n===0&&T.o.pilih==='solat'&&N.o.tidur==='22:00'&&N.o.w===31"));c.close()
    semak('Tiada ralat konsol',not ralat,str(ralat[:4]));b.close()
finally:
    if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
