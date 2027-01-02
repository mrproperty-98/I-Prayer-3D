# Bina tetingkap latihan: 32 benam (3.24 s) setiap satu. python3 suara_set.py <bahagian> <bilangan>
import os as _os;REPO=_os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
import sys
from suara_ciri import *;import json,glob,random,os,librosa,scipy.signal as sg
bh,NB=int(sys.argv[1]),int(sys.argv[2]);rng=np.random.default_rng(bh);random.seed(bh);SR=16000
T=32;L=(76+8*(T-1)-1)*160+512 # sampel bagi 32 benam
K=['lain','takbir','samia','rabbana','salam']
A=np.load('jana/0.npy',mmap_mode='r');M=json.load(open('jana/0.json'))
sah=lambda m:(m[0]=='libri' and m[2]%10==0) or m[0] in('it_IT-paola-medium','fa_IR-gyro-medium') # penutur untuk pengesahan sahaja
mod='sah' if bh>=90 else 'latih';M=[m for m in M if sah(m)==(mod=='sah')]
def klip(m):
    y=np.array(A[m[4]:m[4]+m[5]],'f4')/32768;i=np.flatnonzero(abs(y)>.02);return y[max(0,i[0]-800):i[-1]+1600] if len(i) else y
PK={c:[m for m in M if m[1]==c] for c in K}
bahagi=lambda f:[x for i,x in enumerate(sorted(f)) if (i%8==0)==(mod=='sah')]
fl=bahagi(glob.glob('fleurs/*/*/*.wav')+glob.glob('fleurs/*/*.wav'));qu=bahagi(glob.glob('quran/*.mp3'))
print(mod,len(fl),len(qu),{k:len(v) for k,v in PK.items()},flush=True)
random.shuffle(fl);random.shuffle(qu);F=[muat(f).copy() for f in fl[:220]];Q=[muat(f).copy() for f in qu]
# bunyi sebenar: ESC-10 sahaja (CC BY). Baki ESC-50 ialah CC BY-NC, jadi ia tidak dipakai untuk latihan; kipas dijana sendiri
_K=[x.split(',') for x in open('esc/esc50.csv').read().split()[1:]];TERUS={'rain','sea_waves','helicopter','chainsaw','crackling_fire'}
_E=[(f'esc/{x[0]}',x[3]) for x in _K if x[4]=='True' and os.path.exists(f'esc/{x[0]}') and (int(x[1])==5)==(mod=='sah')];KP=[muat(f).copy() for f,k in _E if k in TERUS];RM=[muat(f).copy() for f,k in _E if k not in TERUS];KP=[x for x in KP if x.std()>1e-3];RM=[x for x in RM if x.std()>1e-3]
def kipas(n): # kipas siling, kipas berdiri, penghawa dingin: hingar berwarna yang beralun mengikut pusingan bilah, dengan dengung motor
    X=np.fft.rfft(rng.standard_normal(n));f=np.fft.rfftfreq(n,1/SR)+20;X*=f**-random.uniform(.3,1.5)
    for _ in range(random.randrange(4)):c,l=random.uniform(150,3500),random.uniform(60,900);X*=1+random.uniform(.5,4)*np.exp(-((f-c)/l)**2) # gema badan kipas dan bilik
    x=np.fft.irfft(X,n);x/=x.std();t=np.arange(n)/SR;b=random.uniform(3,28);x*=1+random.uniform(0,.45)*np.sin(2*np.pi*b*t+random.random()*6)
    if random.random()<.6:h=random.choice([49.5,50,99,100,random.uniform(60,420)]);x+=random.uniform(.1,1.1)*sum(np.sin(2*np.pi*h*k*t+random.random()*6)*random.random()/k**.5 for k in range(1,9))
    if random.random()<.15:k=random.uniform(.6,2.2);x+=random.uniform(1,4)*np.sin(2*np.pi*random.uniform(500,2500)*t)*np.exp(-((t*k)%1)*25) # bunyi kelikan kipas
    return (x/x.std()).astype('f4')
def sebenar(n):
    if random.random()<.6:return kipas(n)
    x=random.choice(KP if random.random()<.75 else RM);x=x/(x.std()+1e-6);x=np.tile(x,n//len(x)+2);i=random.randrange(len(x)-n);return x[i:i+n].astype('f4')
def potong(S,n): # potongan rawak n sampel
    y=np.zeros(0,'f4')
    while len(y)<n:x=random.choice(S);x=x/(abs(x).max()+1e-6)*.7;y=np.concatenate([y,x,np.zeros(random.randrange(1600,9600),'f4')])
    i=random.randrange(len(y)-n+1);return y[i:i+n]
def bising(n):
    j=random.random()
    if random.random()<.45:return sebenar(n)
    if j<.3:x=rng.standard_normal(n).astype('f4')
    elif j<.65: # hingar berwarna: kipas, penghawa dingin, jalan raya
        X=np.fft.rfft(rng.standard_normal(n));f=np.arange(len(X))+1;X*=f**(-random.uniform(.4,1.1));x=np.fft.irfft(X,n).astype('f4')
        if random.random()<.4:h=random.uniform(48,130);t=np.arange(n)/SR;x=x/x.std()+sum(np.sin(2*np.pi*h*k*t)*random.random() for k in range(1,6)).astype('f4')
    else:x=potong(F,n)+(potong(F,n) if random.random()<.5 else 0)
    return (x/(np.sqrt((x**2).mean())+1e-6)).astype('f4')
def gema(y):
    n=int(SR*random.uniform(.08,.5) if random.random()<.6 else SR*(random.uniform(.5,1.4) if random.random()<.6 else random.uniform(1.4,3.2)));h=rng.standard_normal(n)*np.exp(-np.arange(n)/n*6.9);h[0]=random.uniform(1.5,14);return sg.fftconvolve(y,h/np.abs(h).max())[:len(y)].astype('f4')
def warna(y): # pic dan forman: orang berbadan besar hingga kanak-kanak, lelaki dan wanita
    r=random.choice([1,1,random.uniform(.84,1.2)]);return y if r==1 else sg.resample_poly(y,100,int(100*r)).astype('f4')
def panjang(y,c=None): # lanjutkan satu vokal 1.5 hingga 5 kali, seperti "Allaaahu akbar" yang dipanjangkan, dan alunkan nadanya sedikit
    r=random.random()
    if r<(.35 if c==1 else .55):return y
    if r<.62:return librosa.effects.time_stretch(y,rate=random.uniform(.5,.85)).astype('f4')
    n=len(y);e=np.array([np.sqrt((y[i:i+480]**2).mean()) for i in range(0,n-480,160)]);a,b=(.15,.6) if c==1 else (.1,.95);i0,i1=int(a*len(e)),max(int(b*len(e)),int(a*len(e))+1);p=(i0+int(np.argmax(e[i0:i1])))*160+240 # puncak tenaga: tengah vokal
    w=int(random.uniform(.05,.11)*SR);s0,s1=max(0,p-w),min(n,p+w);
    if s1-s0<1400:return y
    m=librosa.effects.time_stretch(y[s0:s1],rate=1/random.uniform(1.8,7 if c==1 else 4),n_fft=1024,hop_length=128).astype('f4')
    if random.random()<.5:k=random.uniform(-2.5,2.5);m=librosa.effects.pitch_shift(m,sr=SR,n_steps=k,n_fft=1024).astype('f4')
    f=80;q=np.linspace(0,1,f,dtype='f4');m=m.copy();m[:f]*=q;m[-f:]*=q[::-1];A=y[:s0+f].copy();A[-f:]*=q[::-1];B=y[s1-f:].copy();B[:f]*=q;z=np.zeros(s0+len(m)+len(B)-f,'f4');z[:len(A)]+=A;z[s0:s0+len(m)]+=m;z[-len(B):]+=B;return z
def siap(y,kuat):
    if random.random()<.55:y=gema(y)
    if random.random()<.35:b,a=sg.butter(2,[random.uniform(80,300)/8000,random.uniform(2600,7000)/8000],'band');y=sg.lfilter(b,a,y).astype('f4')
    p=np.sqrt((y[abs(y)>.02]**2).mean()) if (abs(y)>.02).any() else .1;snr=random.uniform(2,35) if random.random()<.6 else random.uniform(-5,8);y=y+bising(len(y))*p*10**(-snr/20)
    y=y/(abs(y).max()+1e-6)*10**(random.uniform(-38,-1)/20);return y+rng.standard_normal(len(y)).astype('f4')*random.choice([0,3e-5,2e-4])
X=[];Y=[];S=[]
def tambah(y,c,jenis):X.append(mel(siap(y[-L:],1)));Y.append(c);S.append(jenis)
def latar(n): # apa yang mendahului ucapan
    j=random.random();return np.zeros(n,'f4') if j<.45 else potong(Q,n) if j<.65 else potong(F,n) if j<.8 else np.concatenate([np.zeros(n,'f4'),warna(klip(random.choice(PK['lain'])))])[-n:]
for i in range(NB):
    c=random.choices(range(5),[0,1.25,1,1,1])[0]
    if random.random()<.52: # positif: ucapan tamat 0 hingga 0.6 s lalu
        y=panjang(warna(klip(random.choice(PK[K[c]]))),c);e=random.randrange(0,int(.6*SR));z=np.concatenate([latar(L),np.zeros(random.randrange(0,3000),'f4'),y,np.zeros(e,'f4')]);tambah(z,c,K[c])
    else:
        j=random.random()
        if j<.30:tambah(np.concatenate([latar(L),panjang(warna(klip(random.choice(PK['lain'])))),np.zeros(random.randrange(0,12000),'f4')]),0,'bacaan')
        elif j<.50:tambah(potong(Q,L),0,'quran')
        elif j<.64:tambah(potong(F,L),0,'perbualan')
        elif j<.67:tambah(np.zeros(L,'f4')+rng.standard_normal(L).astype('f4')*.003,0,'senyap')
        elif j<.70:tambah(sebenar(L)*.1,0,'kipas')
        elif j<.86: # baru separuh disebut
            y=warna(klip(random.choice(PK[K[c]])));y=y[:int(len(y)*random.uniform(.2,.5))];tambah(np.concatenate([latar(L),y]),0,'separuh')
        else: # sudah lama berlalu (1.1 s atau lebih)
            y=warna(klip(random.choice(PK[K[c]])));tambah(np.concatenate([np.zeros(L,'f4'),y,(np.zeros if random.random()<.6 else lambda n,_:potong(Q,n))(random.randrange(int(1.1*SR),int(2.2*SR)),'f4')]),0,'lepas')
    if i%1000==0:print(i,flush=True)
m=min(len(x) for x in X);E=np.concatenate([benam(np.stack([x[:m] for x in X[i:i+32]])) for i in range(0,len(X),32)]).astype('f2')
np.savez(f'set/{mod}{bh}.npz',X=E,Y=np.array(Y),S=np.array(S));print('siap',E.shape)
