"""Ambil surah pilihan rakaat 1 dan 2 serta masa rakaman setiap imam daripada repo I Prayer ke data/solat.json. Teks disalin tepat.
Guna: python3 alat/solat/surah.py <folder repo i-prayer>"""
import sys,os,re,json
R=sys.argv[1];H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));F=H+'/data/solat.json'
S=json.load(open(F,encoding='utf8'));T=open(R+'/app/index.html',encoding='utf8').read();I=open(R+'/app/imam.js',encoding='utf8').read()
su=re.search(r'\bSU=\{(.*?)\};',T).group(1);SU={k:[n,re.findall(r"'(\w+)'",l)] for k,n,l in re.findall(r"(\w):\['([^']+)',\[([^\]]+)\]\]",su)};assert len(SU)==5
B={k:json.loads(v) for k,v in re.findall(r'"(\w+)": ?(\["(?:[^"\\]|\\.)*", ?"(?:[^"\\]|\\.)*", ?"(?:[^"\\]|\\.)*"\])',T)}
for k in dict.fromkeys(x for _,l in SU.values() for x in l):
    assert S['bacaan'].get(k,B[k])==B[k],k;S['bacaan'][k]=B[k]
    for m,v in S['imam'].items():
        f,a,d,g=json.loads(re.search(rf'"{m}_{k}":(\[[^\]]+\])',I).group(1));x=[f[1:],a,d,g];assert f[0]==m and v['ayat'].get(k,x)==x,(m,k);v['ayat'][k]=x
S['surah']={k:SU[k] for k in 'ikany'};S={k:S[k] for k in('dalam_semakan','sumber','waktu','surah','urutan','bacaan','imam')}
json.dump(S,open(F,'w',encoding='utf8'),ensure_ascii=False,indent=0);print({k:(v[0],len(v[1])) for k,v in S['surah'].items()},os.path.getsize(F)//1024,'KB')
