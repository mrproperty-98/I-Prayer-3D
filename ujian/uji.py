"""Ujian automatik iPrayer 3D. Guna: python3 ujian/uji.py [url]   (perlu Playwright + Chrome)
Setiap ujian memakai butang sebenar pada skrin, bukan fungsi dalaman.
Fail ini menguji mod belajar dan solat penuh di dewan solat asal. Lobi diuji oleh uji_lobi.py."""
import json,os,subprocess,sys,time
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8896/';P=None
if len(sys.argv)<2:
    # laman dihidang dalam subfolder, sama seperti GitHub Pages (/I-Prayer-3D/)
    import tempfile;d=tempfile.mkdtemp();os.symlink(H,d+'/I-Prayer-3D');P=subprocess.Popen(['python3','-m','http.server','8896','-d',d],stdout=-3,stderr=-3);URL+='I-Prayer-3D/';time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info if not ok or info else '',flush=True)
J="const i=iprayer3d;"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    c=b.new_context(viewport={'width':300,'height':620},has_touch=True,is_mobile=True);g=c.new_page();g.add_init_script("localStorage.getItem('iprayer3d.tempat')||localStorage.setItem('iprayer3d.tempat','dewan')");ralat=[];luar=[]
    g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and ralat.append(m.text[:300]));g.on('request',lambda r:None if r.url.startswith(URL) or r.url.startswith(('data:','blob:')) else luar.append(r.url));g.on('response',lambda r:r.status>=400 and ralat.append(f'{r.status} {r.url}'))
    g.goto(URL+'#belajar');g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    e=lambda s:g.evaluate('()=>{'+J+s+'}')
    data=json.load(open(H+'/data/posisi.json'))
    semak('Aplikasi dimuat',True);semak('Tiada fail dari luar (boleh jalan sendiri)',not luar,str(luar[:3]))
    semak('10 posisi dalam senarai',g.locator('.posisi').count()==len(data['posisi']))
    klip=e("return [...i.avatar.kini.klip.keys()]");semak('Setiap posisi ada klip sendiri',all(x['klip'] in klip for x in data['posisi']) and len({x['klip'] for x in data['posisi']})==len(data['posisi']))
    jari=e("return ['Left','Right'].map(s=>['Thumb','Index','Middle','Ring','Little'].filter(j=>i.avatar.kini.tulang[s+j+'Distal']).length)");semak('Lima jari berangka pada setiap tangan',jari==[5,5],str(jari))
    for m in('lelaki','wanita'):
        g.locator(f'#jantina [data-id={m}]').tap();g.wait_for_function(f"iprayer3d.avatar.kini.info.id==='{m}'",timeout=120000);semak(f'Pilih avatar {m}',g.locator(f'#jantina [data-id={m}]').get_attribute('aria-checked')=='true')
        for x in data['posisi']:
            g.locator(f".posisi[data-id={x['id']}]").evaluate('n=>n.click()')
            ok=e(f"return i.pemain.kini.id==='{x['id']}'&&i.pemain.aksi.getClip().name==='{x['klip']}'") and g.locator('#nama').text_content()==x['nama']
            if not ok:semak(f"{m}: {x['nama']}",0)
        else:semak(f'{m}: semua posisi boleh dipilih dan namanya dipaparkan',True)
        # ketepatan gerakan: tapak tangan pada lutut semasa rukuk; jarak kaki semasa berdiri
        r=e("i.pemain.pergi('rukuk',{t:1,main:false,segera:true});i.avatar.kemaskini(0,0);const T=n=>i.avatar.titik(n);return ['Left','Right'].map(s=>T(s+'Hand').lerp(T(s+'MiddleProximal'),.62).distanceTo(T(s+'LowerLeg'))*100)")
        semak(f'{m}: tapak tangan pada lutut semasa rukuk',max(r)<9.5,f'{max(r):.1f} cm dari pusat sendi lutut')
        for q in('duduk_antara_dua_sujud','tahiyat_awal','tahiyat_akhir'):
            h=e("i.pemain.pergi('"+q+"',{t:1,main:false,segera:true});i.avatar.kemaskini(0,0);const V=n=>i.avatar.titik(n);return ['Left','Right'].map(s=>{const k=V(s+'LowerLeg'),d=k.clone().sub(V(s+'UpperLeg'));d.y=0;d.normalize();return Math.max(...['Index','Middle','Ring','Little'].map(j=>V(s+j+'Distal').sub(k).dot(d)))*100+2.2})")
            semak(f'{m}: {q}: tangan di penjuru lutut, jari tidak melebihi lutut',max(h)<6.6 and h[0]>1,f'hujung jari kiri {h[0]:.1f}, kanan {h[1]:.1f} cm dari sendi lutut')
        # sujud: lelaki tapak tangan sejajar bahu dan jauh dari muka; wanita di sisi muka dan rapat
        d=e("i.pemain.pergi('sujud',{t:1,main:false,segera:true});i.avatar.kemaskini(0,0);const T=n=>i.avatar.titik(n),h=T('Head');return ['Left','Right'].map(s=>{const p=T(s+'Hand').lerp(T(s+'MiddleProximal'),.6);return [Math.abs(p.x-h.x)*100,(p.z-h.z)*100,p.y*100,(T(s+'LowerArm').y)*100]})")
        semak(f'{m}: tangan semasa sujud',all(28<x[0]<34 and x[1]<-3 and x[2]<7 and x[3]>18 for x in d) if m=='lelaki' else all(x[0]<18 and x[2]<7 for x in d),f'sisi {d[0][0]:.0f} cm, belakang muka {-d[0][1]:.0f} cm, siku {d[0][3]:.0f} cm dari lantai')
        # sambungan klip solat penuh: kedudukan akhir klip lama = awal klip baharu
        j=e("""const m=i.avatar.pemacu,T=['Hips','Head','LeftHand','RightHand','LeftFoot','RightFoot','RightIndexDistal','LeftLowerArm','RightLowerArm'];
          const pose=(n,t)=>{m.adun.stopAllAction();const a=i.pemain.aksiKlip(n);a.reset();a.play();a.setEffectiveWeight(1);a.time=t*a.getClip().duration;i.avatar.kemaskini(0,0);return T.map(x=>i.avatar.titik(x))};let mx=[0,''];
          for(const L of ['berdiri takbiratul_ihram bersedekap rukuk iktidal sujud duduk_antara_dua_sujud sujud_kedua bangun rukuk iktidal qunut selepas_qunut sujud','sujud_kedua duduk_awal telunjuk_awal_naik telunjuk_awal_turun bangun_awal rukuk','sujud_kedua duduk_akhir telunjuk_akhir_naik telunjuk_akhir_turun salam_kanan salam_tengah salam_kiri salam_selesai'].map(x=>x.split(' ')))for(let k=1;k<L.length;k++){const a=pose(L[k-1],.9999),b=pose(L[k],0);const d=Math.max(...a.map((p,q)=>p.distanceTo(b[q])*100));if(d>mx[0])mx=[d,L[k-1]+' ke '+L[k]]}
          return mx""");semak(f'{m}: semua gerakan solat bersambung tanpa lompatan',j[0]<1,f'{j[0]:.2f} cm {j[1]}')
        k=e("i.pemain.pergi('berdiri',{t:1,main:false,segera:true});i.avatar.kemaskini(0,0);return i.avatar.titik('LeftFoot').distanceTo(i.avatar.titik('RightFoot'))*100");semak(f'{m}: jarak buku lali semasa berdiri',k<11 if m=='wanita' else 17<k<26,f'{k:.1f} cm')
    g.locator('.posisi[data-id=rukuk]').evaluate('n=>n.click()');g.wait_for_timeout(500);t0=e('return i.pemain.aksi.time');g.wait_for_timeout(1500);t1=e('return i.pemain.aksi.time');semak('Animasi bermain',t1>t0,f'{t0:.2f} ke {t1:.2f}')
    g.locator('#main').tap();g.wait_for_timeout(300);t0=e('return i.pemain.aksi.time');g.wait_for_timeout(900);t1=e('return i.pemain.aksi.time');semak('Berhenti',abs(t1-t0)<.12,f'{t0:.2f} ke {t1:.2f}')
    g.locator('#main').tap();g.wait_for_timeout(1200);semak('Sambung main',e('return i.pemain.aksi.time')>t1)
    g.locator('#laju').tap();semak('Kelajuan perlahan',e('return i.pemain.laju')==.5);g.locator('#laju').tap();g.locator('#laju').tap()
    g.locator('#garis').evaluate("n=>{n.value=990;n.dispatchEvent(new Event('input',{bubbles:true}))}");g.wait_for_timeout(500);semak('Seret garis masa',e('return i.pemain.kemajuan')>.98)
    g.locator('#ulang').tap();g.locator('#main').tap();a=0
    for _ in range(80):
        g.wait_for_timeout(300);k=e('return i.pemain.kemajuan')
        if k<.5:a=1;break
    semak('Ulang automatik',a);g.locator('#ulang').tap()
    g.locator('#berturut').tap();g.wait_for_function("iprayer3d.pemain.kini.id==='iktidal'",timeout=90000);semak('Ikut urutan ke posisi seterusnya',True);g.locator('#berturut').tap()
    g.locator('#maju').tap();semak('Butang posisi seterusnya',e("return i.pemain.kini.id")=='sujud');g.locator('#undur').tap();semak('Butang posisi sebelum',e("return i.pemain.kini.id")=='iktidal')
    # kamera
    az="const p=i.pentas.kamera.position,t=i.kamera.o.target;return [Math.atan2(p.x-t.x,p.z-t.z)*57.2958,p.distanceTo(t)]"
    g.wait_for_timeout(2500);k0=e(az);kum=0;lalu=k0[0]
    for _ in range(5):
        g.mouse.move(60,180);g.mouse.down();g.mouse.move(150,182,steps=4);g.mouse.move(240,184,steps=4);g.mouse.up();g.wait_for_timeout(700);n=e(az)[0];kum+=abs((n-lalu+540)%360-180);lalu=n
    semak('Kamera pusing 360 darjah',kum>=360,f'{kum:.0f} darjah')
    j0=e(az)[1];g.locator('#zumMasuk').tap();g.wait_for_timeout(400);j1=e(az)[1];g.locator('#zumKeluar').tap();g.locator('#zumKeluar').tap();g.wait_for_timeout(400);j2=e(az)[1];semak('Zum masuk dan keluar',j1<j0<j2,f'{j1:.2f} < {j0:.2f} < {j2:.2f}')
    g.locator('#bukaKamera').tap();semak('Menu kamera dibuka',g.locator('#kamera').is_visible());g.locator('#kamera button',has_text='Kaki').tap();g.wait_for_timeout(300);semak('Fokus kaki',e("return i.kamera.fokus")=='kaki' and not g.locator('#kamera').is_visible())
    # suasana
    m0=e('return i.masjid.mod');g.locator('#suasana').tap();g.wait_for_timeout(300);m1=e('return i.masjid.mod');semak('Tukar siang dan malam',{m0,m1}=={'siang','malam'});g.locator('#suasana').tap() if m1=='siang' else None;g.wait_for_timeout(300);semak('Lampu masjid menyala waktu malam',e("return i.masjid.titikHalo.visible&&i.masjid.titikHalo.geometry.attributes.position.count")>40,str(e("return i.masjid.titikHalo.geometry.attributes.position.count"))+' lampu')
    # penerangan
    g.locator('.posisi[data-id=sujud]').evaluate('n=>n.click()');g.locator('#baca').tap();g.wait_for_timeout(400);x=g.locator('#butiran').inner_text();semak('Penerangan, rujukan dan status semakan dipaparkan',all(s in x for s in('Tujuh anggota','YADIM','muka surat','Disahkan')) and 'undefined' not in x)
    n_sah=sum(p['semakan']['status']=='disahkan' for p in data['posisi']);semak('Posisi disahkan diasingkan daripada yang masih disemak',g.locator('.kumpulan[data-status=disahkan] .posisi').count()==n_sah and g.locator('.kumpulan[data-status=dalam_semakan] .posisi').count()==len(data['posisi'])-n_sah,f'{n_sah} disahkan')
    kotak=g.evaluate("()=>[document.documentElement.scrollWidth<=innerWidth,[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.offsetHeight<36).map(b=>b.id||b.className)]");semak('Muat dalam telefon kecil, butang cukup besar',kotak[0] and set(kotak[1])<={'tarik'},str(kotak[1]))
    ing=e("return i.pentas.r.info.render");semak('Beban ringan',ing['triangles']<200000 and ing['calls']<80,f"{ing['triangles']} segi tiga, {ing['calls']} panggilan lukis")
    # ---------- solat penuh ----------
    S=json.load(open(H+'/data/solat.json'));tiada=[f'{j}/{k}' for j in('lelaki','wanita') for k in S['bacaan'] if k not in S['imam']['s']['ayat'] and not os.path.exists(f"{H}/aset/suara/{'niat' if k[:8] in('niat_en','niat_en_','niat_zh','niat_zh_','niat_ta','niat_ta_') else j}/{k}.mp3")]
    semak('Setiap bacaan ada rakaman untuk lelaki dan wanita',not tiada,str(tiada[:4]));semak('Al-Fatihah dan surah guna rakaman imam, bukan suara jana',all(set(x['ayat'])>={f'f{n}' for n in range(1,8)} for x in S['imam'].values()) and not any(os.path.exists(f'{H}/aset/suara/{j}/f{n}.mp3') for j in('lelaki','wanita') for n in range(1,8)),f"{len(S['imam'])} imam")
    g.locator('#jantina [data-id=lelaki]').tap();g.wait_for_function("iprayer3d.avatar.kini.info.id==='lelaki'");g.locator('[data-mod=solat]').tap();semak('Mod solat penuh dibuka',g.locator('#sMula').is_visible() and not g.locator('#kawalan').is_visible())
    g.locator('#solatPilih [data-v=maghrib]').tap();semak('Pilih waktu','3 rakaat' in g.locator('#sNota').inner_text() and 'Maghrib' in g.locator('#sMula').inner_text())
    semak('Gerakan belum disahkan ditanda dalam solat penuh',not S['dalam_semakan'] or 'masih dalam semakan' in g.locator('#sNota').inner_text())
    g.locator('#solatPilih [data-v=subuh]').tap();g.locator('#sMula').tap();g.wait_for_function("iprayer3d.solat.jam>1.5",timeout=60000)
    semak('Bacaan Arab, rumi dan maksud dipaparkan',all(len(g.locator(x).inner_text())>5 for x in('#sArab','#sRumi','#sMaksud')) and 'Rakaat 1 daripada 2' in g.locator('#sLangkah').inner_text())
    semak('Tiada butang langkau semasa solat',g.evaluate("()=>[...document.querySelectorAll('#panel button')].filter(b=>b.offsetParent&&!b.closest('[inert]')).map(b=>b.id).sort().join()")in('sMula,sTamat','sMula,sTamat,tarik'))
    g.locator('#sMula').tap();g.wait_for_timeout(300);t0=e('return i.solat.jam');g.wait_for_timeout(1200);semak('Jeda solat',e('return i.solat.jam')==t0 and e('return i.solat.keadaan')=='jeda');g.locator('#sMula').tap();g.wait_for_timeout(1200);semak('Sambung solat',e('return i.solat.jam')>t0)
    g.locator('#sTamat').tap();semak('Tamat solat',e('return i.solat.keadaan')=='sedia' and g.locator('#solatPilih').is_visible())
    # lima waktu penuh dari niat hingga salam, masa dipercepat dan suara diganti senyap
    lari="""async([w,penuh])=>{const i=iprayer3d,s=i.solat,b=[],k=[],a=s.suara,ab=a.ambil,am=a.main,ak=i.pemain.klip;a.ambil=async()=>{};a.main=async x=>{b.push(x);return{tempoh:.5,habis:s.tunggu(.5)}};i.pemain.klip=function(n,p){k.push(n);return ak.call(this,n,p)};let t=0,n=0;s.mula({waktu:w,penuh,ikut:false,imam:'s',jantina:'lelaki'}).then(()=>t=1);
      while(!t&&n++<30000){s.kemaskini(.05);i.avatar.kemaskini(i.pemain.kemaskini(.05),0);for(let q=0;q<6;q++)await 0;if(n%40==0)await new Promise(r=>setTimeout(r))}
      const r=[s.keadaan,b.join()===s.urutan({waktu:w,penuh}).flatMap(x=>x[4]).join(),k.filter(x=>x==='rukuk').length,k.filter(x=>x.startsWith('sujud')).length,k.at(-1)];a.ambil=ab;a.main=am;i.pemain.klip=ak;s.tamat();return r}"""
    for w,(nama,r) in S['waktu'].items():
        for f in(False,True):x=g.evaluate(lari,[w,f]);semak(f"Solat {nama} {'penuh' if f else 'ringkas'}: niat hingga salam",x==['tamat',True,r,r*2,'salam_selesai'],str(x))
    # surah pilihan rakaat 1 dan 2
    semak('Lima surah, semuanya ada rakaman bagi setiap imam',list(S['surah'])==['i','k','a','n','y'] and all(k in S['bacaan'] and all(S['bacaan'][k]) and all(k in m['ayat'] for m in S['imam'].values()) for _,l in S['surah'].values() for k in l))
    g.locator('#solatPilih [data-k=penuh] [data-v="0"]').tap();semak('Pilihan surah disembunyikan dalam bacaan ringkas',not g.locator('#surah1').is_visible());g.locator('#solatPilih [data-k=penuh] [data-v="1"]').tap();semak('Surah asal kekal: al-Kauthar dan al-Ikhlas',[g.locator('#surah1').input_value(),g.locator('#surah2').input_value()]==['k','i'])
    m0=e("return i.solat.minit({...i.panelSolat.o,waktu:'zuhur'})");g.select_option('#surah1','y');g.select_option('#surah2','a')
    L=e("return i.solat.urutan({...i.panelSolat.o,waktu:'zuhur'})");A=S['urutan']['zuhur_penuh'];beda=[n for n,(x,y) in enumerate(zip(L,A)) if x!=y];semak('Surah pilihan dibaca dalam rakaat 1 dan 2, langkah lain tidak berubah',len(L)==len(A) and [(L[n][0],L[n][2],L[n][4]) for n in beda]==[(1,'Surah asy-Syarh',S['surah']['y'][1]),(2,'Surah al-Asr',S['surah']['a'][1])] and e("return i.solat.minit({...i.panelSolat.o,waktu:'zuhur'})")>=m0)
    semak('Pilihan surah disimpan',e("return [localStorage['iprayer3d.surah1'],localStorage['iprayer3d.surah2']]")==['y','a'])
    tak=e("const h=[];i.solat.keadaan='jalan';i.panelSolat.lukis();for(const k in i.solat.data.bacaan){i.panelSolat.baris({k,teks:i.solat.data.bacaan[k],fasa:'dengar'});const q=document.getElementById('sBaca');if(q.scrollHeight>q.clientHeight+1||(k[0]!=='n'&&document.getElementById('sArab').textContent!==i.solat.data.bacaan[k][0]))h.push(k)}i.solat.keadaan='sedia';i.panelSolat.lukis();return h");semak('Semua bacaan muat pada skrin telefon kecil, tiada yang terpotong',not tak,str(tak))
    g.select_option('#surah1','k');g.select_option('#surah2','i');g.locator('#solatPilih [data-k=penuh] [data-v="0"]').tap()
    # bahasa
    K=json.load(open(H+'/data/bahasa.json'))['teks'];semak('Kamus lengkap empat bahasa',all(len(v)==4 and all(v[:3]) for v in K.values()),f'{len(K)} teks')
    g.evaluate("k=>{window.__k=k}",K);tinggal="n=>{const r=[],w=document.createTreeWalker(document.body,4);while(w.nextNode()){const x=w.currentNode,k=x.data.trim();if(k&&!x.parentElement.closest('#bahasa,#sRumi,script,noscript')&&Object.hasOwn(__k,k)&&__k[k][n]!==k)r.push(k)}for(const e of document.querySelectorAll('[aria-label]')){const k=e.getAttribute('aria-label');if(Object.hasOwn(__k,k)&&__k[k][n]!==k)r.push(k)}return r}"
    for n,b_ in enumerate(('en','zh','ta','ar')):
        g.locator('[data-mod=solat]').tap();g.locator('#bukaBahasa').tap();g.locator(f'#bahasa [data-bahasa={b_}]').tap();g.wait_for_function(f"document.documentElement.lang==='{b_}'&&document.querySelector('[data-mod=solat]').textContent!=='Solat penuh'")
        r=g.evaluate(tinggal,n);g.locator('#solatPilih [data-v=subuh]').tap();g.locator('#sMula').tap();g.wait_for_function("document.querySelector('#sArab').textContent.length>5",timeout=60000);r+=g.evaluate(tinggal,n);u=e("return i.solat.urutan(i.solat.pilihan)[0][4].join()");g.locator('#sTamat').tap();g.locator('[data-mod=posisi]').tap()
        for x in data['posisi']:g.locator(f".posisi[data-id={x['id']}]").evaluate('n=>n.click()');r+=g.evaluate(tinggal,n)
        semak(f'Bahasa {b_}: tiada teks Melayu tertinggal, niat ikut bahasa',not r and u==('niat_ar' if b_=='ar' else 'niat_ar,niat_'+b_),str(r[:5])+' '+u)
        muat=g.evaluate("()=>document.documentElement.scrollWidth<=innerWidth");muat or semak(f'Bahasa {b_}: muat dalam telefon kecil',0)
    g.locator('#bukaBahasa').tap();g.locator('#bahasa [data-bahasa=ms]').tap();semak('Kembali ke bahasa Melayu',g.locator('#baca').inner_text()=='Penerangan' and g.locator('#nama').inner_text()=='Salam');g.locator('[data-mod=solat]').tap()
    g.locator('[data-mod=posisi]').tap();semak('Kembali ke belajar posisi',g.locator('#kawalan').is_visible())
    luar2=[x for x in luar if not x.startswith('https://everyayah.com/data/')];semak('Hanya ayat al-Quran dimuat dari luar',not luar2,str(luar2[:3]))
    ralat=[x for x in ralat if 'everyayah' not in x and 'ERR_' not in x];semak('Tiada ralat dalam konsol',not ralat,str(ralat[:4]))
    b.close()
finally:
    P and P.kill()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
