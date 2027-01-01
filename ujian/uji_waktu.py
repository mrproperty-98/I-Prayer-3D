"""Ujian automatik waktu solat, jejak, qada dan azan. Guna: python3 ujian/uji_waktu.py [url]   (perlu Playwright + Chrome)
Jadual JAKIM dan lokasi ditiru, jadi ujian ini tidak bergantung pada internet atau tarikh sebenar."""
import os,subprocess,sys,time,json,datetime as dt
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8896/';P=None
if len(sys.argv)<2:P=subprocess.Popen(['python3','-m','http.server','8896','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info if not ok or info else '',flush=True)
KL=dt.timezone(dt.timedelta(hours=8))
def jadual(y,m): # jadual tiruan: Subuh 6:06, Syuruk 7:18, Zuhur 13:20, Asar 16:42, Maghrib 19:16, Isyak 20:31
    n=(dt.date(y+(m==12),m%12+1,1)-dt.date(y,m,1)).days;s=lambda d,j,k:int(dt.datetime(y,m,d,j,k,tzinfo=KL).timestamp())
    return {'zone':'SGR01','year':y,'prayers':[{'day':d,'hijri':f'1448-07-{min(29,21+d):02d}','fajr':s(d,6,6),'syuruk':s(d,7,18),'dhuhr':s(d,13,20),'asr':s(d,16,42),'maghrib':s(d,19,16),'isha':s(d,20,31)} for d in range(1,n+1)]}
JAM="{const D=Date,a=new D('%s').getTime()-D.now();window.__g=+(sessionStorage.g||0);window.Date=class extends D{constructor(...x){x.length?super(...x):super(D.now()+a+__g)}static now(){return D.now()+a+__g}}}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    ralat=[];minta=[];K={'api':True}
    def halaman(masa='2027-01-01T15:20:00+08:00',zon='Asia/Kuala_Lumpur',geo=None,izin=True,simpan={}):
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,timezone_id=zon,geolocation=geo,permissions=['geolocation'] if geo and izin else []);g=c.new_page();g.add_init_script(JAM%masa)
        g.add_init_script("for(const [k,v] of Object.entries(%s))if(localStorage.getItem('iprayer3d.'+k)===null)localStorage.setItem('iprayer3d.'+k,v)"%json.dumps(simpan))
        g.add_init_script("window.__bunyi=[];const m=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!this.muted)__bunyi.push(this.src.split('/').pop());return m.call(this)}")
        g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and 'ERR_FAILED' not in m.text and ralat.append(m.text[:300]))
        def api(r):
            u=r.request.url;minta.append(u)
            if not K['api']:return r.abort()
            if '/zones/' in u:return r.fulfill(json={'zone':'SGR01'},headers={'access-control-allow-origin':'*'})
            q=dict(x.split('=') for x in u.split('?')[1].split('&'));r.fulfill(json=jadual(int(q['year']),int(q['month'])),headers={'access-control-allow-origin':'*'})
        c.route('https://api.waktusolat.app/**',api);buka(g);return c,g
    def buka(g):g.goto(URL);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    def e(s):return g.evaluate('()=>{const i=iprayer3d,W=i.waktu,J=i.jejakSolat,Z=i.azan;'+s+'}')
    tab=lambda k:g.locator(f'[data-f=w-{k}]').tap()
    isi=lambda:g.locator('#lIsi').inner_text()
    # ---------- belum ditetapkan ----------
    c,g=halaman(geo={'latitude':3.0738,'longitude':101.5183})
    semak('Kad lobi meminta tempat, tiada sambungan ke luar sebelum itu','Tetapkan tempat anda' in g.locator('#lWaktu').inner_text() and not minta,str(minta))
    semak('Tanpa tempat, Solat penuh mengagak ikut jam telefon',e("return i.panelSolat.o.waktu")=='zuhur')
    g.locator('#lWaktu').tap();semak('60 zon JAKIM boleh dipilih',g.locator('#wZon option').count()==61)
    g.locator('#wLokasi').tap();g.wait_for_function("iprayer3d.waktu.sehari()?.jakim",timeout=15000);g.wait_for_timeout(200)
    semak('Lokasi dibundarkan sebelum dihantar',any(u.endswith('/zones/3.07/101.52') for u in minta),str(minta));d=json.loads(g.evaluate("localStorage.getItem('iprayer3d.tempat2')"));semak('Koordinat tidak disimpan di Malaysia, hanya zon',d.get('zon')=='SGR01' and 'lat' not in d)
    x=isi();semak('Helaian: waktu seterusnya, kiraan undur, tarikh Hijri dan sumber',all(k in x for k in('Asar','4:42','1 jam 22 minit lagi','22 Rejab 1448','Shah Alam','JAKIM')),x[:200])
    semak('Enam waktu dipaparkan tepat seperti jadual JAKIM',[t.replace('\u202f',' ').split(' ')[0] for t in g.locator('.wSenarai span').all_inner_texts()]==['6:06','7:18','1:20','4:42','7:16','8:31'],str(g.locator('.wSenarai span').all_inner_texts()))
    semak('Waktu sekarang ditonjolkan, dan kad lobi sama',g.locator('.wSenarai .kini b').inner_text()=='Zuhur' and 'Asar' in g.locator('#lWaktu').inner_text() and '4:42' in g.locator('#lWaktu').inner_text())
    for w in('subuh','zuhur'):g.locator(f'[data-f=tanda-{w}]').tap()
    semak('Tanda solat hari ini, titik pada kad lobi bertambah',e("return J.siap('2027-01-01').join()")=='subuh,zuhur' and g.locator('#lWaktu .ada').count()==2)
    buka(g);semak('Kekal selepas aplikasi dibuka semula',g.locator('#lWaktu .ada').count()==2 and '4:42' in g.locator('#lWaktu').inner_text())
    # ---------- jejak dan qada ----------
    asalSaiz=g.viewport_size;buruk=[]
    for w_,h_ in((300,620),(360,640),(360,780),(412,915),(640,360),(915,412),(1366,768)):
        g.set_viewport_size({'width':w_,'height':h_});g.wait_for_timeout(250)
        for bhs in('ms','ta','ar'):
            r=g.evaluate("async b=>{await iprayer3d.Bahasa.pilih(b);const q=x=>document.querySelector(x).getBoundingClientRect(),W=q('#lWaktu'),out=[];for(const s of ['#lPlat','[data-buka=kiblat]','#lCahaya','[data-buka=tasbih]']){const r=q(s);if(Math.min(W.right,r.right)-Math.max(W.left,r.left)>1&&Math.min(W.bottom,r.bottom)-Math.max(W.top,r.top)>1)out.push(s)}const a=q('#lWaktu .wBaris b:last-child'),s=q('#lWaktu .wSisa');if(Math.min(a.right,s.right)-Math.max(a.left,s.left)>1)out.push('masa');return out}",bhs)
            if r:buruk.append((w_,h_,bhs,r))
    g.evaluate("iprayer3d.Bahasa.pilih('ms')");g.set_viewport_size(asalSaiz);semak('Plat waktu solat muat pada semua saiz dan bahasa',not buruk,str(buruk[:6]))
    g.locator('#lWaktu').tap();tab('jejak');g.locator('[data-f=x-subuh]').tap();semak('Tertinggal menggantikan tanda Dah solat',e("return J.hari('2027-01-01').sort().join()")=='xsubuh,zuhur')
    semak('Solat yang belum masuk waktu tidak boleh ditanda tertinggal',g.locator('[data-f=x-asar]').is_disabled() and not g.locator('[data-f=x-zuhur]').is_disabled())
    semak('Hari akan datang tidak boleh dipilih',g.locator('[data-f="h-2027-01-02"]').is_disabled() and g.locator('[data-f=selepas]').is_disabled())
    g.locator('[data-f=sebelum]').tap()
    for d in(31,30,29):g.locator(f'[data-f="h-2026-12-{d}"]').tap();g.locator('[data-f=semua]').tap()
    a=g.locator('.lAngka dd').all_inner_texts();semak('Hari berturut-turut, jumlah solat dan hari lengkap dikira',a==['3','15','3'],str(a))
    g.locator('[data-f="h-2026-12-28"]').tap();g.locator('[data-f=x-isyak]').tap();g.locator('[data-f=x-maghrib]').tap();semak('Uzur hanya untuk avatar wanita',g.locator('[data-f=uzur]').count()==0)
    tab('qada');semak('Senarai qada mengikut tarikh',g.locator('.wQada li').count()==3 and g.locator('.lJumlah b').inner_text()=='3' and '28 Dis 2026' in g.locator('.wQada li').first.inner_text(),isi())
    g.locator('.wQada button').first.tap();semak('Dah qada mengeluarkannya dan menandanya selesai',g.locator('.wQada li').count()==2 and 'maghrib' in e("return J.siap('2026-12-28').join()"));g.locator('[data-f=batalQada]').tap();semak('Batal mengembalikannya',g.locator('.wQada li').count()==3 and e("return J.tinggal('2026-12-28').join()")=='maghrib,isyak')
    semak('Nota mualaf dipaparkan','sebelum memeluk Islam' in isi())
    tab('jejak');g.locator('[data-f=pilihSunat]').tap();g.locator('[data-f=p-dhuha]').tap();g.locator('[data-f=s-dhuha]').tap();semak('Solat sunat dijejak tanpa menjejaskan lima fardu',e("return [J.hari('2026-12-28').includes('s_dhuha'),J.siap('2026-12-28').length].join()")=='true,0')
    g.locator('#lTutup').tap();g.locator('[data-buka=pakaian]').tap();g.locator('.lPilih button').nth(1).tap();g.wait_for_function("iprayer3d.avatar.kini.info.id==='wanita'",timeout=120000);g.locator('#lTutup').tap();g.locator('#lWaktu').tap();tab('jejak')
    g.locator('[data-f=uzur]').tap();semak('Hari uzur tidak masuk senarai qada dan tidak memutuskan hari berturut-turut',e("return J.qada().length+','+J.turut()")=='1,3' and g.locator('[data-f=x-isyak]').is_disabled());g.locator('#lTutup').tap()
    # ---------- solat dalam aplikasi ----------
    tamat="const s=i.solat,o={waktu:'%s',ikut:%s,jantina:'wanita',wirid:%s};s.pilihan=o;s.keadaan='jalan';s.siar('keadaan');s.keadaan='tamat';s.siar('keadaan');const n=document.getElementById('sNota').textContent;s.keadaan='sedia';s.pilihan=null;s.siar('keadaan');return [J.siap('2027-01-01').join(),n]"
    e("J.tetap('2027-01-01','zuhur','');return 0");r=[e(tamat%x) for x in(('asar','true','null'),('zuhur','false','null'),('zuhur','true','null'))]
    semak('Solat dalam aplikasi ditanda hanya jika waktunya sama dan dibaca bersama',r[0][0]==r[1][0]=='' and r[2][0]=='zuhur' and 'Ditanda' in r[2][1] and 'Ditanda' not in r[0][1],str(r))
    semak('Solat penuh bermula dengan waktu sebenar',e("i.panelSolat.dipilih=false;i.panelSolat.mod('solat');const w=i.panelSolat.o.waktu;i.panelSolat.mod('posisi');return w")=='zuhur')
    # ---------- azan ----------
    ke=lambda j:e(f"__g+=new Date('2027-01-0{j}+08:00')-Date.now();sessionStorage.g=__g;i.panelWaktu.detik();Z.jaga();return 0")
    ke('1T16:42:20');g.wait_for_timeout(200);semak('Azan tidak berbunyi selagi tidak dihidupkan',g.locator('#wKad').is_hidden() and not g.evaluate('__bunyi'))
    g.locator('#lWaktu').tap();tab('azan');semak('11 rakaman dengan kredit',g.locator('.wAzan li').count()==11 and g.locator('.wKredit a').count()>=11);semak('Had azan dinyatakan jelas','terbuka sahaja' in isi())
    g.locator('[data-f=main-naif]').tap();g.wait_for_timeout(300);semak('Azan penuh boleh didengar dan dihentikan',g.evaluate('__bunyi.at(-1)')=='naif.mp3' and e("return Z.kini+','+!Z.suara.paused")=='naif,true');g.locator('#lTutup').tap();semak('Menutup helaian menghentikan azan',e("return Z.kini===''&&Z.suara.paused"))
    g.locator('#lWaktu').tap();tab('azan');g.locator('[data-f=az-quba]').tap();g.locator('[data-f=azanHidup]').tap();g.locator('#lTutup').tap()
    ke('1T19:16:05');g.wait_for_timeout(300);semak('Masuk waktu Maghrib: kad muncul dan dua takbir berbunyi',g.locator('#wKad').is_visible() and 'Maghrib' in g.locator('#wKadTajuk').inner_text() and e("const f=Z.fail('quba',true);return Z.kini==='quba'&&f.endsWith('quba-p.mp3')&&(Z.suara.src===Z.simpanan[f]||Z.suara.src.endsWith(f))"),str(g.evaluate('__bunyi')))
    g.locator('#wPenuh').tap();g.wait_for_timeout(200);g.locator('#wTutup').tap();semak('Tutup menghentikan azan',g.locator('#wKad').is_hidden() and e("return Z.suara.paused"));ke('1T19:16:40');g.wait_for_timeout(200);semak('Sekali sahaja bagi setiap waktu',g.locator('#wKad').is_hidden())
    semak('Kad lobi bertukar kepada Isyak, suasana ikut waktu sebenar','Isyak' in g.locator('#lWaktu').inner_text())
    e("i.solat.keadaan='jalan';return 0");ke('1T20:31:10');g.wait_for_timeout(200);a=g.locator('#wKad').is_hidden();e("i.solat.keadaan='sedia';return 0");ke('1T20:33:10');semak('Tidak mengganggu semasa solat, dan tidak berbunyi lewat',a and g.locator('#wKad').is_hidden())
    ke('2T06:06:08');g.wait_for_timeout(300);a=g.locator('#wKad').is_visible();g.locator('#wPenuh').tap();g.wait_for_timeout(300);semak('Subuh: azan penuh guna rakaman azan Subuh',a and g.evaluate('__bunyi.at(-1)')=='subuh.mp3',str(g.evaluate('__bunyi')))
    g.locator('#wMula').tap();g.wait_for_function("!iprayer3d.lobi.aktif&&document.body.classList.contains('modSolat')",timeout=30000);semak('Mula solat membuka Solat penuh dengan waktu itu',e("return i.panelSolat.o.waktu+','+i.solat.keadaan")=='subuh,sedia' and 'Subuh' in g.locator('#sMula').inner_text())
    c.close()
    # ---------- suasana ----------
    c,g=halaman(simpan={'tempat2':json.dumps({'zon':'SGR01'})});g.wait_for_function("iprayer3d.waktu.sehari()?.jakim",timeout=15000);r=[]
    for j in('05:50','06:30','10:00','10:40','16:30','16:50','19:20','19:40'):e(f"__g+=new Date('2027-01-01T{j}:00+08:00')-Date.now();W.siar();return 0");r.append(e("return i.tempat.mod"))
    semak('Suasana lobi ikut Subuh, Asar dan Maghrib sebenar',r==['malam','pagi','pagi','tengah','tengah','petang','petang','malam'],str(r));c.close()
    # ---------- tiada internet, tiada izin, luar Malaysia ----------
    K['api']=False;c,g=halaman(simpan={'tempat2':json.dumps({'zon':'SGR01'})});g.locator('#lWaktu').tap();t=e("return W.sehari().t");J0=[v for k,v in jadual(2027,1)['prayers'][0].items() if k not in('day','hijri')];semak('Tanpa internet: kiraan dalam telefon, beza kecil daripada JAKIM, dan dinyatakan',max(abs(x-y) for x,y in zip(t,J0))<=300 and 'Kiraan app sementara' in isi(),str([(x-y)//60 for x,y in zip(t,J0)]))
    K['api']=True;e("W.muat();return 0");g.wait_for_function("iprayer3d.waktu.sehari()?.jakim",timeout=15000);semak('Jadual JAKIM dimuat sendiri bila internet kembali','Kiraan app sementara' not in isi());c.close()
    c,g=halaman(geo={'latitude':3.07,'longitude':101.52},izin=False);g.locator('#lWaktu').tap();g.locator('#wLokasi').tap();g.wait_for_function("document.querySelector('#lIsi .lKata')",timeout=20000);semak('Lokasi tidak dibenarkan: arahan jelas dan zon masih boleh dipilih','tak dibenarkan' in isi() or 'tak dapat dicari' in isi());g.locator('#wZon').select_option('SGR01');g.wait_for_function("iprayer3d.waktu.ada",timeout=9000);semak('Pilih zon sendiri',g.locator('.wSenarai li').count()==6);c.close()
    n=len(minta);c,g=halaman(masa='2027-01-01T13:00:00+00:00',zon='Europe/London',geo={'latitude':51.5072,'longitude':-.1276});g.locator('#lWaktu').tap();g.locator('#wLokasi').tap();g.wait_for_function("iprayer3d.waktu.ada",timeout=15000);g.wait_for_timeout(200)
    a=e("return W.sehari().t[3]");g.locator('[data-f=asar-true]').tap();h=e("return W.sehari().t[3]");j=dt.datetime.fromtimestamp(a,dt.timezone.utc);semak('London: dikira dalam telefon, Asar Hanafi lebih lewat',len(minta)==n and 13<=j.hour<=14 and h-a>1200 and 'MWL' in isi() and 'London' in isi(),f'Asar {j:%H:%M}, Hanafi +{(h-a)//60} minit');c.close()
    # ---------- data rosak ----------
    c,g=halaman(simpan={'tempat2':'{rosak','solat':'{"hari":{"x":1,"2026-12-01":[1,"subuh"]},"sunat":"a"}','azan':'[]]'});semak('Data simpanan rosak tidak menghentikan aplikasi',e("return J.siap('2026-12-01').join()")=='subuh' and g.locator('#lWaktu').is_visible());c.close()
    semak('Tiada ralat konsol',not ralat,str(ralat[:4]));b.close()
finally:
    if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
