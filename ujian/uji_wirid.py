"""Ujian automatik wirid dan doa. Guna: python3 ujian/uji_wirid.py [url]   (perlu Playwright + Chrome)"""
import os,subprocess,sys,time,json
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8896/';P=None
if len(sys.argv)<2:P=subprocess.Popen(['python3','-m','http.server','8896','-d',H],stdout=-3,stderr=-3);time.sleep(.7)
LULUS=GAGAL=0
def semak(n,ok,info=''):
    global LULUS,GAGAL;LULUS+=bool(ok);GAGAL+=not ok;print(('LULUS ' if ok else 'GAGAL ')+n,info,flush=True)
W=json.load(open(H+'/data/wirid.json',encoding='utf8'));S=json.load(open(H+'/data/solat.json',encoding='utf8'));B={**S['bacaan'],**W['bacaan']}
# ---------- data ----------
semua=[k for x in W['wirid'] for k in x[2]]+[k for s in W['pembuka']+W['penutup'] for k in s[1]]+[k for d in W['doa'] for k in d['baris']]+['amin2']
semak('Setiap bacaan ada teks Arab, rumi dan maksud',all(k in B and all(B[k]) for k in semua),f'{len(set(semua))} bacaan')
tiada=[f'{j}/{k}' for k in set(semua) for j in('lelaki','wanita') if k not in W['kursi'] and not(k[0]=='f' and k[1:].isdigit()) and not os.path.exists(f'{H}/aset/suara/{j}/{k}.mp3')];semak('Setiap bacaan ada suara lelaki dan wanita',not tiada,str(tiada[:5]))
semak('Al-Fatihah dan ayat Kursi guna rakaman imam sebenar',all(f'f{n}' in S['imam']['s']['ayat'] for n in range(1,8)) and len(W['kursi'])==9 and not os.path.exists(f'{H}/aset/suara/lelaki/ak1.mp3'))
semak('Turutan: istighfar, memuji Allah, zikir, tahlil, al-Fatihah, ayat Kursi',[x[1] for x in W['wirid']]==['Istighfar','Memuji Allah','Subhanallah','Alhamdulillah','Allahu akbar','Tahlil','Al-Fatihah','Ayat Kursi'])
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    g=b.new_context(viewport={'width':360,'height':780},has_touch=True,is_mobile=True).new_page();ralat=[];g.on('pageerror',lambda e:ralat.append(str(e)[:300]));g.on('console',lambda m:m.type=='error' and ralat.append(m.text[:300]))
    e=lambda s:g.evaluate('()=>{const i=iprayer3d;'+s+'}')
    def buka():g.goto(URL);g.wait_for_function('window.iprayer3d?.siap',timeout=180000);g.wait_for_selector('#muat',state='detached',timeout=60000)
    LAJU="window.__d=[];if(!i.solat.__p){i.solat.__p=1;i.solat.suara.main=async(k,o)=>{const a=i.solat.suara.alamat(k,o);__d.push([k,a.url]);return{tempoh:.04,habis:new Promise(y=>setTimeout(y,40))}};i.solat.suara.ambil=async()=>({});i.solat.masaGiliran=()=>.05;const t=i.solat.tunggu.bind(i.solat);i.solat.tunggu=s=>t(Math.min(s,.05))}"
    buka()
    # ---------- pilihan ----------
    g.locator('[data-nav=doa]').tap();g.locator('[data-doa=susun] summary').tap();g.locator('.lBaris').nth(0).tap();semak('Susunan ringkas dipilih',e("return i.wirid.doa")==['mualaf','dunia'],g.locator('#mulaWirid small').inner_text())
    g.locator('[data-doa=pilih] summary').tap();g.locator('.lTanda[aria-label="Taubat Nabi Adam"]').tap();g.locator('.lTanda[aria-label="Dimudahkan urusan"]').tap()
    semak('Doa yang dipilih diatur sendiri: Allahumma, Rabbi, Rabbana',e("return i.wirid.doa")==['mualaf','mudah','adam','dunia'],str(e("return i.wirid.doa")));g.locator('.lTanda[aria-label="Taubat Nabi Adam"]').tap();semak('Doa boleh dibuang semula',e("return i.wirid.doa")==['mualaf','mudah','dunia'])
    g.locator('[data-doa=hujung] summary').tap();g.locator('.lSeg button').nth(0).tap();semak('Zikir 10 kali',e("return i.wirid.o.kira")==10)
    buka();semak('Pilihan kekal selepas dibuka semula',e("return [i.wirid.doa.join(),i.wirid.o.kira,i.wirid.o.set].join('|')")=='mualaf,mudah,dunia|10|milik')
    # ---------- suara sebenar ----------
    g.locator('[data-nav=doa]').tap();g.locator('#mulaWirid').tap();g.wait_for_function("iprayer3d.solat.keadaan==='jalan'&&iprayer3d.solat.suara.sumber&&document.getElementById('sArab').textContent",timeout=60000);semak('Wirid bermula dari lobi tanpa avatar berdiri',e("return i.avatar.titik('Head').y")<1.15 and g.locator('#sArab').text_content()==B['ist1'][0],g.locator('#sLangkah').inner_text())
    semak('Rakaman dimainkan',e("return !!i.solat.suara.sumber&&i.solat.suara.sumber.buffer.duration>1.5"));semak('Jemaah kekal menemani',not e("return i.jemaah.berhenti"))
    g.locator('#sMula').tap();j=e("return i.solat.jam");g.wait_for_timeout(900);semak('Jeda dan sambung',e("return i.solat.jam")==j);g.locator('#sMula').tap()
    # ---------- jalan penuh ----------
    e(LAJU+"window.__l=[];window.__t=[];i.solat.addEventListener('langkah',x=>{__l.push(x.detail.tajuk)});i.solat.addEventListener('baris',x=>{if(x.detail.fasa==='kira')__t.push(x.detail.k+x.detail.kira)})")
    g.wait_for_function("iprayer3d.solat.badan==='doa'",timeout=120000);g.wait_for_timeout(1500);semak('Semasa doa, dua tangan diangkat',e("return ['Left','Right'].every(s=>i.avatar.titik(s+'Hand').y>i.avatar.titik('Chest').y-.1)"))
    g.wait_for_function("iprayer3d.solat.keadaan==='tamat'",timeout=180000);t=e("return __t");semak('Setiap zikir dikira 10 kali',[x for x in t if x[:2] in('z2','z3')]==[f'{k}{n}' for k in('z2','z3') for n in range(1,11)])
    l=e("return __l");semak('Langkah ikut turutan hingga penutup',l[-5:]==['Pembuka doa','Ampun, rahmat dan rezeki','Dimudahkan urusan','Baik di dunia dan akhirat','Penutup doa'],str(l[-5:]));d=e("return __d");semak('Ayat Kursi dari rakaman Sheikh Sudais',all('As-Sudais' in u for k,u in d if k.startswith('ak')) and sum(k.startswith('ak') for k,_ in d)==9)
    semak('Kemajuan harian merekod wirid',e("return i.kemajuan.hariIni().wirid")==1);g.locator('#sMula').tap();g.wait_for_function("iprayer3d.lobi.aktif&&!iprayer3d.lobi.gerak",timeout=60000);semak('Kembali ke lobi selepas selesai',g.locator('#mulaBelajar').is_visible() and e("return i.solat.keadaan")=='sedia')
    # ---------- sambung dari solat ----------
    g.wait_for_timeout(1500);g.locator('#mulaBelajar').tap();g.wait_for_function("!document.body.classList.contains('diLobi')",timeout=60000);g.locator('[data-mod=solat]').tap();g.locator('#solatPilih [data-v=subuh]').tap();e("const k=i.pemain.klip.bind(i.pemain);i.__k=k;i.pemain.klip=async n=>{i.pemain.akhir=n;k(n,0);i.pemain.aksi.time=i.pemain.aksi.getClip().duration*.999;await new Promise(y=>setTimeout(y,10))}")
    g.locator('#sMula').tap();g.wait_for_function("iprayer3d.solat.keadaan==='tamat'",timeout=180000);e("i.pemain.klip=i.__k");semak('Selepas salam, butang utama ialah Wirid dan doa',g.locator('#sMula').inner_text().strip()=='Wirid dan doa' and g.locator('#sTamat').inner_text()=='Ulang',g.locator('#sNota').inner_text())
    g.locator('#sMula').tap();g.wait_for_function("iprayer3d.solat.keadaan==='jalan'&&iprayer3d.solat.badan==='wirid'",timeout=60000);semak('Wirid bersambung terus selepas salam',e("return i.avatar.titik('Head').y")<1.15);g.locator('#sTamat').tap();g.wait_for_function("iprayer3d.lobi.aktif",timeout=60000);semak('Tamat awal kembali ke lobi',True)
    # ---------- doa sendiri dan turutan ----------
    g.wait_for_function("iprayer3d.lobi.aktif&&!iprayer3d.lobi.gerak",timeout=60000);e("i.wirid.pilih('ringkas')");g.locator('[data-nav=doa]').tap();g.locator('[data-doa=tulis] summary').tap();T=lambda:g.locator('.lBorang button[type=submit]').tap()
    T();semak('Borang kosong tidak diterima',g.locator('.lBorang .lKata').inner_text()=='Tulis doa dulu, dalam ruang Doa atau Tulisan Arab.' and not e('return i.wirid.o.sendiri.length'))
    DOA='Ya Allah, ampunkan dosa ibu dan ayah. Rahmatilah mereka sebagaimana mereka mendidik aku semasa kecil. Panjangkan umur mereka dalam ketaatan, dan kumpulkan kami di syurga-Mu.'
    g.locator('[data-f=tajuk]').fill('Doa <b>untuk</b> mak');g.locator('[data-f=d]').fill(DOA);buka();g.locator('[data-nav=doa]').tap();g.locator('[data-doa=tulis] summary').tap();semak('Draf kekal selepas aplikasi dibuka semula',g.locator('[data-f=d]').input_value()==DOA)
    T();ID=e('return i.wirid.o.sendiri[0].id');semak('Doa sendiri ditambah dalam bahagian Allahumma',e('return i.wirid.doa')==['mualaf',ID,'dunia'] and 'Allahumma' in g.locator('.lBorang .lKata').inner_text() and g.locator('[data-f=d]').input_value()=='')
    J=lambda *l:e('return '+json.dumps(l,ensure_ascii=False)+'.map(([d,a])=>{const x=i.wirid.tulis({tajuk:"u",d,a}),j=i.wirid.jenis(x.id);i.wirid.padam(x.id);return j})');semak('Bahagian doa dikesan daripada perkataan pertama',J(['Ya Allah, x',''],['','رَبَّنَا اغْفِرْ لَنَا'],['x','اللَّهُمَّ اغْفِرْ لِي'],['','رَبِّ زِدْنِي عِلْمًا'],['Semoga ibu sihat',''])==[0,2,0,1,1])
    g.locator('[data-doa=pilih] summary').tap();semak('Tajuk pengguna dipaparkan sebagai teks biasa',g.locator('.lTajukDoa b').first.text_content()=='Doa <b>untuk</b> mak');g.locator('.lTajukDoa').first.tap();semak('Teks doa sendiri lengkap dan tiada butang Dengar',' '.join(g.locator('.lAyat p').all_text_contents())==DOA and not g.locator('.lDengar').count())
    g.locator('[data-doa=ubah] summary').tap();g.locator('[data-f=cara-sendiri]').tap();g.locator(f'[data-f="naik-{ID}"]').tap();semak('Turutan diubah dengan anak panah',e('return i.wirid.doa')==[ID,'mualaf','dunia'] and g.locator(f'[data-f="naik-{ID}"]').is_disabled());g.locator('[data-f=turun-mualaf]').tap();semak('Susunan sendiri tidak diatur semula',e('return i.wirid.doa')==[ID,'dunia','mualaf'] and e("return document.activeElement.dataset.f")=='naik-mualaf')
    g.locator('[data-f=nama]').fill('Doa Subuh saya');g.locator('.lSimpan button').tap();buka();semak('Susunan bernama kekal selepas dibuka semula',e('return [i.wirid.nama,i.wirid.cara,...i.wirid.doa]')==['Doa Subuh saya','sendiri',ID,'dunia','mualaf'])
    g.locator('[data-nav=doa]').tap();g.locator('[data-doa=susun] summary').tap();g.locator('.lBaris').nth(0).tap();semak('Susunan siap tidak berubah',e('return i.wirid.doa')==['mualaf','dunia']);g.locator('.lBaris',has_text='Doa Subuh saya').tap();semak('Susunan bernama boleh dipilih semula',e('return i.wirid.doa')==[ID,'dunia','mualaf'])
    g.locator('#mulaWirid').tap();g.wait_for_function("iprayer3d.solat.keadaan==='jalan'",timeout=60000);e(LAJU+"window.__l=[];window.__b=[];i.solat.addEventListener('langkah',x=>__l.push(x.detail.tajuk));i.solat.addEventListener('baris',x=>{if(x.detail.k[0]==='@'){__b.push([x.detail.teks[1],x.detail.fasa,x.detail.masa,document.getElementById('sBaca').scrollHeight<=document.getElementById('sBaca').clientHeight+1])}})")
    g.wait_for_function("iprayer3d.solat.keadaan==='tamat'",timeout=180000);l=e('return __l');bb=e('return __b');semak('Wirid mengikut susunan sendiri',l[-5:]==['Pembuka doa','Doa <b>untuk</b> mak','Baik di dunia dan akhirat','Ampun, rahmat dan rezeki','Penutup doa'],str(l[-5:]))
    semak('Doa sendiri dipaparkan penuh dengan masa membaca, tanpa suara',' '.join(x[0] for x in bb)==DOA and all(x[1]=='baca' and x[2]>=4 and x[3] for x in bb) and not any(k[0]=='@' for k,_ in e('return __d')),str([round(x[2],1) for x in bb]))
    g.locator('#sMula').tap();g.wait_for_function("iprayer3d.lobi.aktif&&!iprayer3d.lobi.gerak",timeout=60000);g.locator('[data-nav=doa]').tap();g.locator('[data-doa=pilih] summary').tap();g.locator('.lTajukDoa').first.tap();g.get_by_role('button',name='Ubah doa ini').tap();g.locator('[data-f=tajuk]').fill('Doa ibu');T();semak('Doa sendiri boleh disunting',e('return i.wirid.o.sendiri.map(x=>x.tajuk)')==['Doa ibu'] and e('return i.wirid.doa.length')==3)
    g.locator('[data-doa=pilih] summary').tap();g.locator('.lTajukDoa').first.tap();g.get_by_role('button',name='Padam doa ini').tap();semak('Doa yang dipadam hilang daripada susunan, teksnya kembali ke borang',e('return i.wirid.doa')==['dunia','mualaf'] and not e('return i.wirid.o.sendiri.length') and g.locator('[data-f=d]').input_value()==DOA)
    g.locator('[data-doa=ubah] summary').tap();g.get_by_role('button',name='Padam susunan ini').tap();semak('Susunan bernama boleh dipadam',not e('return i.wirid.o.simpanan.length') and g.locator('[data-f=nama]').input_value()=='Doa Subuh saya')
    L=e('return i.Bahasa.pilih("en").then(()=>0)');semak('Bahagian baharu diterjemah',g.locator('[data-doa=ubah] summary b').inner_text()=='Edit this set',g.locator('[data-doa=tulis] summary b').inner_text());e('return i.Bahasa.pilih("ms").then(()=>0)')
    semak('Tiada ralat dalam konsol',not ralat,str(ralat[:3]) if ralat else '')
finally:
  if P:P.terminate()
print(f'\n{LULUS} lulus, {GAGAL} gagal');sys.exit(GAGAL>0)
