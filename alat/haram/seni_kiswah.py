"""Lukis artwork kiswah (4 muka) dengan Chrome, supaya huruf Arab dibentuk dengan betul.
Guna: python3 seni_kiswah.py <quran.json daripada pakej npm quran-json> <folder keluar>"""
import json,sys,os,base64,subprocess,time,unicodedata
from playwright.sync_api import sync_playwright
Q=json.load(open(sys.argv[1]));O=sys.argv[2];H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));os.makedirs(O,exist_ok=True)
# pangkalan ini guna kod fon KFGQPC untuk tanwin terbuka; tukar kepada kod Unicode sebenar. Tanda waqaf tidak disulam pada kiswah.
TANWIN={0x657:0x8f0,0x65e:0x8f1,0x656:0x8f2,**{k:None for k in range(0x6d6,0x6dc)}}
A=lambda s,a:Q[s-1]['verses'][a-1]['text'].translate(TANWIN)
polos=lambda t:''.join(h for h in unicodedata.normalize('NFD',t) if 'ء'<=h<='ي')
def belah(ayat,*kata):
    """belah ayat tepat sebelum perkataan yang bermula dengan huruf ini (baris diabaikan)"""
    w=ayat.split(' ');p=[0]
    for k in kata:p.append(next(i for i in range(p[-1]+1,len(w)) if polos(w[i]).startswith(k)))
    p.append(len(w));return [' '.join(w[i:j]) for i,j in zip(p,p[1:])]
hizam_pintu=belah(A(2,125),'وعهدن');sitara=belah(A(2,144),'فلنولينك','فول')[:2];hizam_hijr=belah(A(2,127),'ربنا')
ikhlas=[A(112,1),A(112,2),A(112,3),A(112,4)]
muka={'pintu':dict(hizam=hizam_pintu,pintu=4.15,sitara=sitara),'hajar':dict(hizam=[A(3,95),A(3,96)]),'belakang':dict(hizam=[A(22,26),A(22,27)]),'hijr':dict(hizam=hizam_hijr)}
P=subprocess.Popen(['python3','-m','http.server','8911','-d',H],stdout=-3,stderr=-3);time.sleep(.8)
try:
  with sync_playwright() as p:
    br=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']);g=br.new_page();g.goto('http://localhost:8911/alat/haram/seni_kiswah.html');g.evaluate("()=>document.fonts.load('40px AQ','بسم')")
    for n,d in muka.items():d['ikhlas']=ikhlas;open(f'{O}/{n}.png','wb').write(base64.b64decode(g.evaluate('([n,d])=>lukis(n,d)',[n,d]).split(',')[1]))
    open(f'{O}/sejadah.png','wb').write(base64.b64decode(g.evaluate('()=>sejadah()').split(',')[1]))
finally:P.terminate()
