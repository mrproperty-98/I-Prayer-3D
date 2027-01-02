# Tetingkap latihan pengelas jenis bacaan: hingar, cakap, qiam, zikir, tahiyat. python3 bacaan_set.py <bahagian> <bilangan>   (90 ke atas = pengesahan)
# Guna semula gema, hingar dan warna suara daripada suara_set.py. Bacaan al-Quran oleh qari sebenar TIDAK dipakai sebagai qiam: ia akan mengajar "suara sebenar = qiam". Ia disimpan untuk penilaian.
import sys;_n=int(sys.argv[2]);_bh=sys.argv[1];sys.argv[2]='0'
exec(open(__file__.replace('bacaan_set','suara_set')).read().split("X=[];Y=[];S=[]")[0])
J=['hingar','cakap','qiam','zikir','tahiyat'];BA=[np.load(f,mmap_mode='r') for f in sorted(glob.glob('bacaan/*.npy'))];BM=[json.load(open(f)) for f in sorted(glob.glob('bacaan/*.json'))]
BK={c:[(i,m) for i,M0 in enumerate(BM) for m in M0 if m[1]==c and sah(m)==(mod=='sah')] for c in J[2:]};LN=[m for m in PK['lain'] if any(w in m[3] for w in('kwˈɪk','tənˈaɪt','plˈiːz','lˈeɪt','oʊkeɪ','kabar','pintu','dapur','ajah'))];print({k:len(v) for k,v in BK.items()},len(LN),flush=True)
def baca(c,n):
    i,m=random.choice(BK[c]);y=np.array(BA[i][m[4]:m[4]+m[5]],'f4')/32768;y=warna(y)
    if random.random()<.3:y=librosa.effects.time_stretch(y,rate=random.uniform(.6,.9)).astype('f4')
    while len(y)<n:y=np.concatenate([y,y])
    a=random.randrange(len(y)-n+1);return y[a:a+n]
def cakap(n):return potong(F,n) if random.random()<.75 else np.concatenate([warna(klip(random.choice(LN))) for _ in range(7)]+[np.zeros(n,'f4')])[:n]
def hingar(n):
    j=random.random()
    if j<.15:return rng.standard_normal(n).astype('f4')*random.choice([1e-5,1e-4,1e-3])
    if j<.75:return sebenar(n)*.1
    X=np.fft.rfft(rng.standard_normal(n));X*=(np.arange(len(X))+1)**(-random.uniform(.2,1.2));x=np.fft.irfft(X,n);return (x/x.std()*.1).astype('f4')
X=[];Y=[]
for i in range(_n):
    c=i%5;n=L
    if c==0:
        y=hingar(n);y=gema(y) if random.random()<.3 else y;y=y/(abs(y).max()+1e-6)*10**(random.uniform(-45,-1)/20) if y.std()>2e-3 else y
    else:
        b=cakap if c==1 else (lambda n,c=c:baca(J[c],n));y=b(n)
        if random.random()<.3:k=random.randrange(int(.15*n),int(.45*n));y[:k]=(cakap(k) if random.random()<.4 else baca(random.choice(J[2:]),k) if random.random()<.6 else np.zeros(k,'f4')) # jenis lain baru berlalu
        y=siap(y,1)
    X.append(mel(y));Y.append(c)
    if i%1000==0:print(i,flush=True)
m=min(len(x) for x in X);E=np.concatenate([benam(np.stack([x[:m] for x in X[i:i+32]])) for i in range(0,len(X),32)]).astype('f2');np.savez(f'set/jenis_{mod}{_bh}.npz',X=E,Y=np.array(Y));print('siap',E.shape)
