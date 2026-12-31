"""Tekstur masjid: semuanya corak geometri yang dilukis kod (tiada tulisan, tiada aset luar)."""
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
S=3;R=np.random.default_rng(11)
def kanvas(w,h,c):im=Image.new('RGB',(w*S,h*S),c);return im,ImageDraw.Draw(im)
def siap(im,w,h,bising=0,kasar=1.2):
    a=np.asarray(im.resize((w,h),Image.LANCZOS)).astype(float)
    if bising:
        n=gaussian_filter(R.normal(size=(h,w)),kasar,mode='wrap');n/=n.std();a*=(1+n[...,None]*bising)
    return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def bintang(g,x,y,r,c,garis=None,w=0,n=8,k=.765):
    p=[(x+np.cos(i*np.pi/n)*(r if i%2==0 else r*k),y+np.sin(i*np.pi/n)*(r if i%2==0 else r*k)) for i in range(2*n)]
    g.polygon(p,fill=c)
    if garis:g.line(p+[p[0],p[1]],fill=garis,width=w,joint='curve')
def girih(g,x0,y0,l,t,n,w,c):
    f=l/n;cy=y0+t/2
    for s in range(-1,n+1):
        d=x0+s*f;h=d+f/2;b=f*.28;k=t*.27
        for p in([(d,y0),(d+f,y0+t)],[(d+f,y0),(d,y0+t)],[(h-b,cy),(h-b/2,cy-k),(h+b/2,cy-k),(h+b,cy),(h+b/2,cy+k),(h-b/2,cy+k),(h-b,cy)],[(d-b,y0),(d-b/2,y0+k),(d+b/2,y0+k),(d+b,y0)],[(d-b,y0+t),(d-b/2,y0+t-k),(d+b/2,y0+t-k),(d+b,y0+t)]):g.line(p,fill=c,width=w,joint='curve')
    g.line([(x0,cy),(x0+l,cy)],fill=c,width=w)
def karpet():
    N=1024;im,g=kanvas(N,N,'#4c5764');n=184;i=(N-n)//2
    for f in range(4):
        for c in(70,292,N-292,N-70):
            x,y=(N/8+f*N/4)*S,c*S
            for q in range(6):
                a=q*np.pi/3;g.ellipse([x+np.cos(a)*15*S-6*S,y+np.sin(a)*15*S-6*S,x+np.cos(a)*15*S+6*S,y+np.sin(a)*15*S+6*S],fill='#aab0b4')
            g.ellipse([x-7*S,y-7*S,x+7*S,y+7*S],fill='#c9a253')
    for f in range(4):
        for c in(181,N-181):bintang(g,(f*N/4)*S,c*S,9*S,'#5f6b78')
    g.rectangle([0,(i-10)*S,N*S,(i+n+10)*S],fill='#1d3340');g.rectangle([0,i*S,N*S,(i+n)*S],fill='#24525f');g.rectangle([0,(i+4)*S,N*S,(i+8)*S],fill='#b98d3f');g.rectangle([0,(i+n-8)*S,N*S,(i+n-4)*S],fill='#b98d3f')
    girih(g,0,(i+16)*S,N*S,(n-32)*S,6,6*S,'#c79a49')
    for k in range(6):bintang(g,((k+.5)*N/6)*S,(N/2)*S,22*S,'#d8c69a')
    a=np.asarray(im.resize((N,N),Image.LANCZOS)).astype(float)
    # bulu karpet: gumpalan benang + arah vakum
    z=gaussian_filter(R.normal(size=(N,N)),(1.5,.8),mode='wrap');z/=z.std();z2=gaussian_filter(R.normal(size=(N,N)),(26,40),mode='wrap');z2/=z2.std();z3=gaussian_filter(R.normal(size=(N,N)),5,mode='wrap');z3/=z3.std()
    a*=(1+.10*z+.035*z2+.03*z3)[...,None];return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def dinding():
    im,g=kanvas(512,512,'#d9ccb2')
    for k,c in enumerate(['#d7c9ad','#dccfb6','#d4c6aa','#dacdb3']):g.rectangle([(k%2)*256*S,(k//2)*256*S,((k%2)*256+256)*S,((k//2)*256+256)*S],fill=c)
    for v in(0,256,512):g.line([(v*S,0),(v*S,512*S)],fill='#a8987a',width=3*S);g.line([(0,v*S),(512*S,v*S)],fill='#a8987a',width=3*S)
    return siap(im,512,512,.018,(3,14))
def jubin(a,b,c,d):
    im,g=kanvas(512,512,a);n=4;u=512/n*S
    for i in range(n):
        for j in range(n):
            x,y=(i+.5)*u,(j+.5)*u;bintang(g,x,y,u*.47,b,d,2*S);bintang(g,x,y,u*.27,c);bintang(g,x,y,u*.12,a)
            g.polygon([(x-u*.5,y-u*.62),(x-u*.38,y-u*.5),(x-u*.5,y-u*.38),(x-u*.62,y-u*.5)],fill=c)
    return siap(im,512,512,.03,.8)
def relief():
    im,g=kanvas(512,512,'#cfc9bd');n=4;u=512/n*S
    for w,c in((13*S,'#a8a193'),(8*S,'#efeae0')):
        for i in range(-1,n+1):
            for j in range(-1,n+1):
                x,y=i*u,j*u;p=[(x+u*.5+np.cos(k*np.pi/4+np.pi/8)*u*.42,y+u*.5+np.sin(k*np.pi/4+np.pi/8)*u*.42) for k in range(9)];g.line(p,fill=c,width=w,joint='curve')
                q=[(x+np.cos(k*np.pi/2)*u*.22,y+np.sin(k*np.pi/2)*u*.22) for k in range(5)];g.line(q,fill=c,width=w,joint='curve')
    return siap(im,512,512,.012,1)
def jalur():
    im,g=kanvas(1024,256,'#3a1712');u=128*S
    for i in range(-1,9):
        for j in range(3):
            x,y=(i+.5*(j%2))*u,j*128*S
            for r,c in((.47,'#8e5a2c'),(.41,'#2a0f0d'),(.29,'#c99a4e'),(.20,'#4a2f6b'),(.09,'#e7cf96')):g.polygon([(x,y-u*r),(x+u*r,y),(x,y+u*r),(x-u*r,y)],fill=c)
    for y in(0,256):g.line([(0,y*S),(1024*S,y*S)],fill='#c99a4e',width=14*S)
    return siap(im,1024,256,.02,1)
def kaca():
    im,g=kanvas(512,512,'#0d3f9c');h=512*S
    for t,c in((1,'#1453b8'),(.82,'#1f86d6'),(.64,'#0b3a94'),(.46,'#38b6e8'),(.28,'#d6f4ff')):
        m=(1-t)/2;g.polygon([(h*.5,h*(m*1.25)),(h*(1-m),h*(1-m*.72)),(h*m,h*(1-m*.72))],fill=c)
    for i in range(1,12):
        x=h*i/12;g.line([(x,0),(h*.5+(x-h*.5)*1.6,h)],fill='#0a2a66',width=3*S)
    for j in range(1,9):g.line([(0,h*j/9),(h,h*j/9)],fill='#0a2a66',width=3*S)
    bintang(g,h*.5,h*.66,h*.115,'#fff3cf','#0a2a66',3*S)
    return siap(im,512,512,.03,2)
def kayu():
    a=np.zeros((512,512,3));y,x=np.mgrid[0:512,0:512]/512;n=gaussian_filter(R.normal(size=(512,512)),(40,1.6),mode='wrap');n/=n.std();r=gaussian_filter(R.normal(size=(512,512)),(70,16),mode='wrap');r/=r.std();v=np.sin(x*2*np.pi*9+r*1.6)*.5+n*.45
    a[:]=(112,66,36);a*=(1+.13*v)[...,None];return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def marmar():
    n=sum(gaussian_filter(R.normal(size=(512,512)),s,mode='wrap')*s*w for s,w in((4,.5),(12,.8),(34,1)));n/=n.std();v=np.exp(-(np.abs(n)/.10));w=gaussian_filter(R.normal(size=(512,512)),22,mode='wrap');w/=w.std()
    a=np.array([236,231,222.])*(1-.16*v-.018*w)[...,None];return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def mihrab():
    im,g=kanvas(512,512,'#123a72');n=5;u=512/n*S
    for i in range(n):
        for j in range(n):
            x,y=(i+.5)*u,(j+.5)*u;bintang(g,x,y,u*.49,'#1d5aa0','#e0b45c',3*S);bintang(g,x,y,u*.30,'#e9e2cf','#0f2f60',2*S);bintang(g,x,y,u*.15,'#d2a046')
    return siap(im,512,512,.02,1)
def bumbung():
    im,g=kanvas(256,256,'#e9e6de')
    for v in(0,256):g.line([(0,v*S),(256*S,v*S)],fill='#cfcabd',width=3*S)
    return siap(im,256,256,.008,2)
if __name__=='__main__':
    D=sys.argv[1];os.makedirs(D,exist_ok=True)
    T=dict(karpet=karpet(),dinding=dinding(),dado=jubin('#77818f','#97a1ae','#5c6675','#d9d6cb'),tiang=jubin('#142347','#e4dccb','#1d3f7a','#c39a4a'),relief=relief(),jalur=jalur(),kaca=kaca(),kayu=kayu(),marmar=marmar(),mihrab=mihrab(),bumbung=bumbung())
    for k,v in T.items():v.save(f'{D}/{k}.png')
    w=Image.new('RGB',(4*300,3*300))
    for i,(k,v) in enumerate(T.items()):w.paste(v.resize((296,296)),((i%4)*300,(i//4)*300))
    w.save(D+'/_semua.png')
