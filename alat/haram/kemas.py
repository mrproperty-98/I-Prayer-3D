"""Tukar kad cahaya (npz) kepada WebP untuk aplikasi, dan kira cahaya lantai mataf.
Guna: python3 kemas.py <folder kad> <aset/haram>
L disimpan sebagai sqrt(L/4): R langit, G matahari, B lampu malam (src/teras/haram.js menyahkodnya)."""
import sys,os,math,numpy as np
from PIL import Image,ImageFilter
from scipy import ndimage as nd
K,O=sys.argv[1:3];os.makedirs(O,exist_ok=True)
srgb=lambda q:np.where(q<=.0031308,q*12.92,1.055*np.maximum(q,1e-8)**(1/2.4)-.055)
g8=lambda q:(np.clip(q,0,1)*255+.5).astype('uint8')
def isi(q,m):
    """rebakkan warna tepi ke kawasan lutsinar supaya tiada garis gelap"""
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);return q[tuple(i)]
for n in('pintu','hajar','belakang','hijr','serambi','bangunan','menara'):
    f=f'{K}/{n}.npz'
    if not os.path.exists(f):print('tiada',n);continue
    d=np.load(f);A,a,L=[d[k].astype('f4') for k in('A','alfa','L')];pejal=n in('pintu','hajar','belakang','hijr');A=A/np.maximum(a,.05)[...,None]
    if not pejal:m=a>.9;A,L=isi(A,m),isi(L,m)
    rgb=g8(srgb(A));q=90 if pejal else 82
    (Image.fromarray(rgb) if pejal else Image.fromarray(np.dstack([rgb,g8(a)]))).save(f'{O}/{n}.webp',quality=q,method=6,alpha_quality=80)
    Image.fromarray(g8(np.sqrt(np.clip(L/4,0,1)))).save(f'{O}/{n}_c.webp',quality=84,method=6)
# ---------- lantai: langit terbuka, bayang matahari, limpahan lampu ----------
# koordinat dunia aplikasi berpusat di Kaabah: x kiri, z menjauhi avatar; Kaabah dipusing PUTAR darjah
from tetap import PUTAR,MATAHARI,GELANG,SUDUT_K
N,LB=1024,128.;xs=(np.arange(N)+.5)/N*LB-LB/2;X,Z=np.meshgrid(xs,xs);X,Z=X.astype('f4'),Z.astype('f4');H=13.1
t=math.radians(PUTAR);ct,st=math.cos(t),math.sin(t)
# paksi setempat Kaabah: u = sepanjang muka pintu, w = normal keluar dari belakang
def setempat(x,z):return x*ct-z*st,x*st+z*ct
def kena_kotak(x,z,d,cx,cz,hx,hz,h):
    """adakah sinar dari lantai (x,z) arah d terhalang kotak setempat?"""
    u,w=setempat(x,z);du,dw=setempat(d[0],d[2]);u=u-cx;w=w-cz
    def slab(p,v,k):
        if abs(v)<1e-5:return np.where(np.abs(p)<k,-1e9,1e9),np.where(np.abs(p)<k,1e9,-1e9)
        a,b=(-k-p)/v,(k-p)/v;return np.minimum(a,b),np.maximum(a,b)
    a0,a1=slab(u,du,hx);b0,b1=slab(w,dw,hz);t0=np.maximum(np.maximum(a0,b0),0);t1=np.minimum(np.minimum(a1,b1),h/max(d[1],1e-4));return t1>t0
# Hijr Ismail: tembok separuh bulat di sebelah kiri muka pintu (u negatif)
HI=[(-5.0-1.6-6.2*math.cos(a),-6.2*math.sin(a)*.92) for a in np.linspace(-1.35,1.35,15)]
def kena(d):
    k=kena_kotak(X,Z,d,0,0,5.95,5.05,H)
    s=(slice(N//2-170,N//2+170),)*2;x,z=X[s],Z[s];q=k[s]
    for cx,cz in HI:q=q|kena_kotak(x,z,d,cx,cz,.75,.62,1.31)
    k=k.copy();k[s]=q;r=np.hypot(X,Z)
    # dinding serambi 7 m di sekeliling
    b=X*d[0]+Z*d[2];h2=d[0]**2+d[2]**2;t=(-b+np.sqrt(np.maximum(b*b-h2*(r*r-GELANG**2),0)))/max(h2,1e-6);return k|(t*d[1]<7.2)
rng=np.random.default_rng(3);langit=np.zeros((N,N),'f4');n=96
for i in range(n):
    u=(i+.5)/n;a=i*2.399963;r=math.sqrt(u);d=(r*math.cos(a),math.sqrt(1-u),r*math.sin(a));langit+=~kena(d)
langit/=n
def matahari(el,az):
    s=np.zeros((N,N),'f4');k=20
    for i in range(k):
        e=math.radians(el+rng.normal()*.55);q=math.atan2(az[0],az[1])+math.radians(rng.normal()*.8);s+=~kena((math.sin(q)*math.cos(e),math.sin(e),math.cos(q)*math.cos(e)))
    return s/k
M=[matahari(*MATAHARI[m]) for m in('pagi','tengah','petang')]
R=np.hypot(X,Z);malam=.50+.42*np.exp(-((R-GELANG)/9)**2)+.22*np.exp(-((R-22)/16)**2);malam*=.35+.65*langit
halus=lambda q,s=1.1:nd.gaussian_filter(q,s)
Image.fromarray(g8(np.dstack([halus(langit,1.6),halus(M[1],.7),halus(malam,2)]))).save(f'{O}/lantai_c.webp',quality=84,method=6)
Image.fromarray(g8(np.dstack([halus(M[0],.7),halus(M[2],.9),halus(langit,1.6)]))).save(f'{O}/lantai_m.webp',quality=84,method=6)
# ---------- jubin marmar putih (berulang) ----------
r=np.random.default_rng(7);S=512
def bising(sk,s=S):
    q=np.zeros((s,s))
    for o in range(5):
        k=sk*2**o;g=r.random((k,k));g=np.pad(g,2,mode='wrap');q+=nd.zoom(g,s/k,order=3)[int(2*s/k):int(2*s/k)+s,int(2*s/k):int(2*s/k)+s]*.55**o
    return (q-q.mean())/q.std()
u=bising(3);urat=np.exp(-np.abs(u)*5.5);j=np.zeros((S,S));T=np.array([.885,.875,.85])[None,None]*np.ones((S,S,1));nj=4;w=S//nj
for a in range(nj):
    for b in range(nj):T[a*w:(a+1)*w,b*w:(b+1)*w]*=1+r.normal()*.022;ur=np.roll(urat,(int(r.integers(S)),int(r.integers(S))),(0,1))[a*w:(a+1)*w,b*w:(b+1)*w];T[a*w:(a+1)*w,b*w:(b+1)*w]*=1-.045*ur[...,None]*(r.random()<.8)
for i in range(nj):
    for k,v in((0,.74),(1,.80),(-1,.92),(2,.95)):T[(i*w+k)%S]*=v;T[:,(i*w+k)%S]*=v
Image.fromarray(g8(T)).save(f'{O}/marmar.webp',quality=80,method=6)
print({f:os.path.getsize(f'{O}/{f}')//1024 for f in sorted(os.listdir(O))})
