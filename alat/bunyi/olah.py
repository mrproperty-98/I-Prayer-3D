"""Olah rakaman asal (lihat BACA.md) menjadi bunyi suasana lobi dalam aset/suasana dan data/suasana.json.
Guna: python3 alat/bunyi/olah.py <folder rakaman asal> [haram|tenang]   ('haram': dengung jemaah dan burung jauh sahaja; 'tenang': lagu utama sahaja; perlu ffmpeg, numpy, scipy)"""
import json,os,subprocess,sys
import numpy as np
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from scipy.signal import butter,fftconvolve,sosfiltfilt
H=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))));A=sys.argv[1];K=H+'/aset/suasana/';S=32000;rng=np.random.default_rng(7)
def gaussian_filter1d(x,s,axis=0,mode='nearest'):# tiga purata bergerak: hampir sama dengan Gaussian, tetapi pantas untuk tetingkap panjang
    for _ in range(3):x=uniform_filter1d(x,max(1,int(s*2)|1),axis=axis,mode=mode)
    return x
dB=lambda g:10**(g/20)
def baca(n,ch,j='mp3'):return np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f'{A}/{n}.{j}','-ac',str(ch),'-ar',str(S),'-f','f32le','-'],capture_output=True,check=True).stdout,'f4').reshape(-1,ch).astype('f8').copy()
def tulis(n,x,kbps):
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(S),'-ac',str(x.shape[1]),'-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a',f'{kbps}k',K+n+'.mp3'],input=x.astype('f4').tobytes(),check=True);print(n,f'{len(x)/S:.1f}s',os.path.getsize(K+n+'.mp3')//1024,'KB','puncak',round(20*np.log10(abs(x).max()),1),'dB')
tapis=lambda x,f,j,o=2:sosfiltfilt(butter(o,f,j,fs=S,output='sos'),x,axis=0)
rms=lambda x,s:np.sqrt(gaussian_filter1d((x**2).mean(1),s*S,mode='nearest')+1e-12)
def pudar(x,a,b):
    n=len(x);w=np.ones(n);i=int(a*S);j=int(b*S);w[:i]=np.sin(np.linspace(0,np.pi/2,i))**2;w[n-j:]*=np.cos(np.linspace(0,np.pi/2,j))**2;return x*w[:,None]
def had(x,p):# pengehad lembut: sampul dilihat ke hadapan supaya tiada bunyi pecah
    e=abs(x).max(1);g=np.minimum(1,dB(p)/np.maximum(e,1e-9));return x*gaussian_filter1d(minimum_filter1d(g,int(.012*S)),.003*S)[:,None]

def gelung(n,x,kbps,c=3*S):# gelung tanpa sambungan. Fail mengandungi sedikit lebihan di kedua-dua hujung supaya kelewatan mp3 tidak kedengaran
    L=len(x)-c;w=np.linspace(0,1,c)[:,None];y=x[:L].copy();y[:c]=x[:c]*np.sqrt(w)+x[L:]*np.sqrt(1-w);y*=dB(-20)/np.sqrt((y**2).mean());y=had(y,-3);p=int(.25*S);tulis(n,np.concatenate([y[-p:],y,y[:p]]),kbps);return [.12,round(.12+L/S,5)]
def bersih(x,lantai=-8):# kurangkan desis latar: pagar spektrum ringkas
    f=1024;h=256;w=np.hanning(f);n=(len(x)-f)//h;F=np.array([np.fft.rfft(x[i*h:i*h+f,0]*w) for i in range(n)]);m=abs(F);b=np.percentile(m,20,axis=0)*2.2;g=np.clip((m-b)/(m+1e-12),dB(lantai-14),1);g=gaussian_filter1d(gaussian_filter1d(g,1.2,axis=0),1,axis=1);y=np.zeros(len(x));z=np.zeros(len(x))
    for i in range(n):y[i*h:i*h+f]+=np.fft.irfft(F[i]*g[i])*w;z[i*h:i*h+f]+=w*w
    return (y/np.maximum(z,1e-3))[:,None]
def susun(n,P,kbps):
    o=[np.zeros((S//10,1))];d=[];t=S//10
    for jenis,y in P:d.append([jenis,round(t/S,3),round(len(y)/S,3)]);o+=[y,np.zeros((int(.12*S),1))];t+=len(y)+int(.12*S)
    tulis(n,np.concatenate(o),kbps);return d
def potong(x,a,b,i=.04,o=.12,aras=-19,puncak=-4):
    y=pudar(x[int(a*S):int(b*S)].copy(),i,o);e=rms(y,.03);y*=dB(aras)/np.sqrt((y[e>e.max()*.25]**2).mean());return had(y,puncak)
def haram():# dengung jemaah: aras diratakan supaya tiada suara menonjol. Burung jauh: bahagian sekawan sahaja, siulan dekat dalam rakaman asal tidak digunakan
    x=baca('jemaah',2);x=tapis(tapis(x,110,'high'),3600,'low');e=20*np.log10(rms(x,.6));x*=dB((np.median(e)-e)*.7)[:,None];j=gelung('jemaah',x,64)
    k=bersih(tapis(baca('jauh',1),2200,'high'),-4);return {'jemaah':j,'jauh':susun('jauh',[('kawan',potong(k,a,b,.25,.45,-24,-8)) for a,b in((5.3,7.15),(7.05,9.9),(9.8,12.9),(12.9,16.6),(16.8,18.95),(19.75,21.05))],56)}
def tenang():# lagu utama (Quiet Resolution, dibekalkan pemilik): warna asal dikekalkan. Hanya kenaikan perlahan diseimbangkan, hujung dipudarkan, dan kekuatan disamakan dengan lagu kedua
    x=baca('tenang',2,'m4a');x=tapis(x,35,'high');e=20*np.log10(rms(x,2.2));x*=dB(gaussian_filter1d(np.clip((np.median(e)-e)*.45,-3,3),1.2*S))[:,None]
    x=pudar(x,2.2,5);x*=dB(-17)/np.sqrt((x[4*S:-8*S]**2).mean());tulis('tenang',had(x,-2),96)
if 'tenang' in sys.argv[2:]:tenang();sys.exit()
if 'haram' in sys.argv[2:]:
    J=H+'/data/suasana.json';D=json.load(open(J));D.update(haram());json.dump(D,open(J,'w'),separators=(',',':'));sys.exit()

tenang()
# ---- lagu kedua: ratakan kemasukan seruling (rakaman asal naik 8 dB dengan mendadak), lembutkan nada tinggi, tambah gema
x=baca('muzik',2)[int(3*S):int(93.5*S)];x=tapis(x,45,'high');x=x*.72+tapis(x,2600,'low')*.28
e=20*np.log10(rms(x,.9));t=np.median(e);g=np.clip((t-e)*.86,-11,7);x*=dB(gaussian_filter1d(g,.35*S))[:,None]
n=int(3.2*S);ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/S/.72)[:,None];ir=tapis(ir,2400,'low');ir/=np.sqrt((ir**2).sum(0));b=np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1);x=x*.66+b*.50
e=20*np.log10(rms(x,1.6));x*=dB(gaussian_filter1d(np.clip((np.median(e)-e)*.6,-6,6),.8*S))[:,None]
x=pudar(x,7,9);x*=dB(-17)/np.sqrt((x[10*S:-12*S]**2).mean());x=had(x,-2);tulis('muzik',x,80)
q=20*np.log10(rms(x,.25)[::S//4]);print('  beza kekuatan terbesar dalam 0.5 s:',round(np.abs(q[2:]-q[:-2])[32:-44].max(),1),'dB; julat',round(np.ptp(q[32:-44]),1),'dB')

# ---- angin
x=baca('angin',1);x=tapis(x,70,'high');x=tapis(x,3200,'low');e=20*np.log10(rms(x,.8));x*=dB((np.median(e)-e)*.55)[:,None]
angin=gelung('angin',x,48)

# ---- bunyi sekali: setiap potongan dibersihkan, disamakan kekuatan, dan disusun dalam satu fail dengan jarak senyap
k=bersih(tapis(baca('kicau',1),1400,'high'));m=bersih(tapis(baca('merpati',1),[180,2200],'bandpass'))
burung=susun('burung',[('siul',potong(k,a,b)) for a,b in((5.95,7.2),(9.45,10.7),(16.4,17.6))]+[('kicau',potong(k,a,b,aras=-22)) for a,b in((.02,.85),(2.85,3.65),(4.25,5.35),(7.3,9.3),(10.8,12.9),(13.1,14.6),(18.3,19.35),(20.35,21.2))]+[('dekut',potong(m,a,b,.08,.15,-21)) for a,b in((.25,1.1),(1.5,2.5),(2.9,3.95),(5.2,6.1),(6.6,8.1))],64)
# langkah: cari setiap tapak kaki, simpan satu demi satu supaya rentak berjalan disusun semasa main dan tidak pernah berulang sama
x=tapis(baca('langkah',1),90,'high');x=bersih(x,-4);e=rms(x,.018);q=[]
for i in np.argsort(-e):
    if all(abs(i-j)>.45*S for j in q) and .3*S<i<len(x)-.4*S:q.append(i)
    if len(q)==18:break
langkah=susun('langkah',[('tapak',potong(x,i/S-.11,i/S+.27,.02,.1,-22,-7)) for i in sorted(q)[:16]],64)
x=bersih(tapis(baca('budak',1),[260,5200],'bandpass'),-2);e=20*np.log10(rms(x,.12));x*=dB(np.clip(-34-e,-14,0)*.75)[:,None]# jeritan gembira dilembutkan, tiada yang menonjol
budak=susun('budak',[('main',potong(x,a,b,.35,.6,-22,-7)) for a,b in((3.0,6.4),(5.6,9.2),(9.6,13.4),(16.7,20.4),(25.8,29.5))],56)
json.dump({'angin':angin,'burung':burung,'langkah':langkah,'budak':budak,**haram()},open(H+'/data/suasana.json','w'),separators=(',',':'))
