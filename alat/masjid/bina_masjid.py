"""Bina dewan solat dan bakar cahaya siang/malam dengan Blender Cycles.
Guna: python3 bina_masjid.py <folder tekstur> <folder keluar> [saiz=2048] [sampel=96]
Paksi: Y atas, kiblat +Z (sama dengan avatar)."""
import sys,os,math,numpy as np,bpy
TD,OUT=sys.argv[1],sys.argv[2];SZ=int(sys.argv[3]) if len(sys.argv)>3 else 2048;SP=int(sys.argv[4]) if len(sys.argv)>4 else 96
os.makedirs(OUT,exist_ok=True)
A=13.;HW=3.7;RG=9.2;Y1=5.5;NL=20  # separuh dewan, tinggi dinding, jejari gelang, aras bumbung, bilangan lipatan
cos,sin,pi=math.cos,math.sin,math.pi
G={}  # bahan -> (v,f,uv)
def q(b,p,uv):
    V,F,U=G.setdefault(b,([],[],[]));n=len(V);V+= [tuple(map(float,x)) for x in p];F.append(tuple(range(n,n+len(p))));U+=uv
def petak(b,a,u,v,s=(1,1),o=(0,0)):
    """segi empat: penjuru a, sisi u dan v (vektor); uv ikut meter / s"""
    a,u,v=map(np.array,(a,u,v));lu,lv=np.linalg.norm(u)/s[0],np.linalg.norm(v)/s[1];x,y=o[0]/s[0],o[1]/s[1]
    q(b,[a,a+u,a+u+v,a+v],[(x,y),(x+lu,y),(x+lu,y+lv),(x,y+lv)])
def kotak(b,c,z,s=(1,1),tanpa=''):
    x,y,k=[i/2 for i in z];c=np.array(c,float);P=lambda i,j,l:c+np.array([i*x,j*y,l*k])
    M=dict(d=((-1,-1,1),(2*x,0,0),(0,2*y,0)),b=((1,-1,-1),(-2*x,0,0),(0,2*y,0)),r=((1,-1,1),(0,0,-2*k),(0,2*y,0)),l=((-1,-1,-1),(0,0,2*k),(0,2*y,0)),t=((-1,1,1),(2*x,0,0),(0,0,-2*k)),w=((-1,-1,-1),(2*x,0,0),(0,0,2*k)))
    for n,(a,u,v) in M.items():
        if n not in tanpa:petak(b,P(*a),u,v,s)
def putaran(b,pr,c=(0,0,0),n=32,s=(1,1),a0=0,a1=2*pi,luar=1,ru=None):
    """putar profil [(r,y)...] sekeliling Y"""
    L=0
    for (r0,y0),(r1,y1) in zip(pr,pr[1:]):
        d=math.hypot(r1-r0,y1-y0);ref=ru or max(r0,r1)
        for i in range(n):
            t0,t1=a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n;f=lambda r,y,t:(c[0]+r*sin(t),c[1]+y,c[2]+r*cos(t))
            p=[f(r0,y0,t0),f(r0,y0,t1),f(r1,y1,t1),f(r1,y1,t0)];w=[(t0*ref/s[0],L/s[1]),(t1*ref/s[0],L/s[1]),(t1*ref/s[0],(L+d)/s[1]),(t0*ref/s[0],(L+d)/s[1])]
            if luar<0:p,w=p[::-1],w[::-1]
            q(b,p,w)
        L+=d
LAMPU=[]  # (jenis,pos,kuasa,warna,saiz)
# ---------- lantai ----------
KP=1.7;n=13
for i in range(n):
    for j in range(n):
        d=2*A/n;x,z=-A+i*d,-A+j*d
        # v: jalur saf di hadapan tempat sujud (z = 1.28)
        uv=lambda X,Z:(X/KP,(Z-1.36)/KP+.5);p=[(x,0,z+d),(x+d,0,z+d),(x+d,0,z),(x,0,z)];q('karpet',p,[uv(a[0],a[2]) for a in p])
# ---------- dinding + tingkap sebenar ----------
def dinding(k):
    """k: 0 kiblat(+z) 1 kanan 2 belakang 3 kiri. koordinat tempatan: u sepanjang dinding, y, d ke luar"""
    c,s_=cos(k*pi/2),sin(k*pi/2);P=lambda u,y,d:np.array([u*c+(A+d)*s_,y,(A+d)*c-u*s_])
    def pt(b,u0,u1,y0,y1,d=0,s=(1,1)):
        if u1-u0<1e-4 or y1-y0<1e-4:return
        q(b,[P(u1,y0,d),P(u0,y0,d),P(u0,y1,d),P(u1,y1,d)],[(-u1/s[0],y0/s[1]),(-u0/s[0],y0/s[1]),(-u0/s[0],y1/s[1]),(-u1/s[0],y1/s[1])])
    W=2*A/7;tk=.42
    for i in range(7):
        u0=-A+i*W;u1=u0+W;ada=not(k==0 and i in(2,3,4));a,b=u0+.62,u1-.62;y0,y1=.32,2.95
        def lap(x0,x1,v0,v1):
            for(l0,l1,bh,sk) in((0,.28,'marmar',(1.2,1.2)),(.28,1.0,'dado',(.62,.62)),(1.0,1.06,'emas',(1,1)),(1.06,HW,'dinding',(1.5,1.5))):pt(bh,x0,x1,max(v0,l0),min(v1,l1),0,sk) if min(v1,l1)>max(v0,l0) else None
        if not ada:lap(u0,u1,3.40 if i==3 else 0,HW);continue  # bahagian tengah dibuka untuk relung mihrab
        lap(u0,a,0,HW);lap(b,u1,0,HW);lap(a,b,0,y0);lap(a,b,y1,HW)
        # tebing tingkap
        for(p0,p1) in(((a,y0),(b,y0)),((b,y0),(b,y1)),((b,y1),(a,y1)),((a,y1),(a,y0))):q('marmar',[P(*p0,0),P(*p0,tk),P(*p1,tk),P(*p1,0)],[(0,0),(tk,0),(tk,1),(0,1)])
        for m in range(5):
            u=a+(b-a)*m/4;w=.028
            for(e0,e1,d0,d1) in((u-w,u+w,.2,.2),):
                q('bingkai',[P(e1,y0,d0),P(e0,y0,d0),P(e0,y1,d0),P(e1,y1,d0)],[(0,0)]*4);q('bingkai',[P(e0,y0,d0),P(e0,y0,d0+.07),P(e0,y1,d0+.07),P(e0,y1,d0)],[(0,0)]*4);q('bingkai',[P(e1,y0,d0+.07),P(e1,y0,d0),P(e1,y1,d0),P(e1,y1,d0+.07)],[(0,0)]*4)
        for y in(y0+.03,2.28,y1-.03):q('bingkai',[P(b,y-.028,.2),P(a,y-.028,.2),P(a,y+.028,.2),P(b,y+.028,.2)],[(0,0)]*4);q('bingkai',[P(b,y+.028,.2),P(a,y+.028,.2),P(a,y+.028,.27),P(b,y+.028,.27)],[(0,0)]*4)
        # kekisi bintang di panel atas
        for m in range(4):
            cx=a+(b-a)*(m+.5)/4;cy=2.6;r=.27
            for t in range(8):
                for st in(3,):
                    t0,t1=t*pi/4,(t+st)*pi/4;p0,p1=np.array([cx+r*cos(t0),cy+r*sin(t0)]),np.array([cx+r*cos(t1),cy+r*sin(t1)]);dv=p1-p0;nn=np.array([-dv[1],dv[0]])/np.linalg.norm(dv)*.009
                    q('emas',[P(*(p0-nn),.21),P(*(p0+nn),.21),P(*(p1+nn),.21),P(*(p1-nn),.21)],[(0,0)]*4)
    # lis atas
    for(y0,y1,d,bh,s) in((HW-.52,HW-.20,-.03,'tiang',(.42,.42)),(HW-.20,HW-.16,-.05,'emas',(1,1)),(HW-.56,HW-.52,-.05,'emas',(1,1))):
        for i in range(7):pt(bh,-A+i*W,-A+(i+1)*W,y0,y1,d,s)
for k in range(4):dinding(k)
# ---------- mihrab ----------
z=A;rm=.86;hm=2.15
def lengkung(t,r,h):  # lengkung tapal kuda tirus: t 0..1 dari kanan ke kiri
    if t<.25:return(r,h*t/.25)
    if t>.75:return(-r,h*(1-t)/.25)
    a=(t-.25)/.5*pi;return(r*cos(a)*(1+.10*sin(a)),h+r*1.16*sin(a)**.92)
nt=48;ts=[i/nt for i in range(nt+1)]
def jalur_l(b,r0,h0,r1,h1,z0,z1,s=(.5,.5)):
    L=0
    for a,c in zip(ts,ts[1:]):
        p0,p1,p2,p3=lengkung(a,r0,h0),lengkung(a,r1,h1),lengkung(c,r1,h1),lengkung(c,r0,h0);d=math.dist(p1,p2);w=math.dist(p0,p1)+abs(z1-z0)
        q(b,[(*p0,z0),(*p1,z1),(*p2,z1),(*p3,z0)],[(L/s[0],0),(L/s[0],w/s[1]),((L+d)/s[0],w/s[1]),((L+d)/s[0],0)]);L+=d
# panel marmar besar dengan lubang lengkung
W2,H2=2.35,3.45;zz=z-.16
luar=lambda t:(W2,H2*t/.25) if t<.25 else((-W2,H2*(1-t)/.25) if t>.75 else(W2*(1-(t-.25)*4),H2))
for a,c in zip(ts,ts[1:]):
    p0,p1,p2,p3=lengkung(a,rm+.34,hm+.02),luar(a),luar(c),lengkung(c,rm+.34,hm+.02);q('marmar',[(*p3,zz),(*p2,zz),(*p1,zz),(*p0,zz)],[(p[0]/1.6,p[1]/1.6) for p in(p3,p2,p1,p0)])
for a,c in zip(ts,ts[1:]):
    p,r=luar(a),luar(c);q('emas',[(*p,zz-.0),(*p,z),(*r,z),(*r,zz-.0)],[(0,0)]*4)
jalur_l('emas',rm+.34,hm+.02,rm+.30,hm+.02,zz,zz-.05);jalur_l('mihrab',rm+.30,hm+.02,rm+.05,hm,zz-.05,zz-.03,(.5,.5));jalur_l('emas',rm+.05,hm,rm,hm,zz-.03,zz-.06);jalur_l('marmar',rm,hm,rm,hm,zz-.06,z+.12,(1,1))
# relung separuh bulat berusuk + kubah
nu=14
for i in range(nu):
    a0,a1=-pi/2+pi*i/nu,-pi/2+pi*(i+1)/nu;am=(a0+a1)/2;f=lambda a,r,y:(r*sin(a),y,z+.12+r*cos(a)*.95)
    for(y0,y1,b,s) in((0,.9,'marmar',(1,1)),(.9,hm,'mihrab',(.6,.6))):
        for(s0,s1,r0,r1) in((a0,am,rm,rm*.93),(am,a1,rm*.93,rm)):q(b,[f(s0,r0,y0),f(s0,r0,y1),f(s1,r1,y1),f(s1,r1,y0)],[(s0*rm/s[0],y0/s[1]),(s0*rm/s[0],y1/s[1]),(s1*rm/s[0],y1/s[1]),(s1*rm/s[0],y0/s[1])])
    for j in range(8):
        e0,e1=j/8*pi/2,(j+1)/8*pi/2;g=lambda a,e,k:(rm*k*sin(a)*cos(e)**.9,hm+rm*1.16*sin(e),z+.12+rm*k*cos(a)*.95*cos(e)**.9)
        for(s0,s1,r0,r1) in((a0,am,1,.93),(am,a1,.93,1)):q('marmar',[g(s0,e0,r0),g(s0,e1,r0),g(s1,e1,r1),g(s1,e0,r1)],[(s0,e0),(s0,e1),(s1,e1),(s1,e0)])
q('marmar',[(rm*sin(-pi/2+pi*i/20),.012,z+.12+rm*cos(-pi/2+pi*i/20)*.95) for i in range(21)][::1],[(sin(-pi/2+pi*i/20),cos(-pi/2+pi*i/20)) for i in range(21)])
petak('marmar',(-rm-.05,.012,z+.13),(2*rm+.1,0,0),(0,0,-.36))
# panel hias kiri kanan mihrab
for s_ in(-1,1):
    x=s_*3.72;w=.95;petak('emas',(x+w+.05,1.2,z-.02),(-2*w-.1,0,0),(0,2.0-.05,0));petak('mihrab',(x+w,1.25,z-.03),(-2*w,0,0),(0,1.85,0),(.62,.62))
# mimbar kayu
mx=-4.9;sw=.95  # kanan mihrab dari pandangan jemaah
for i in range(6):h=.21*(i+1);kotak('kayu',(mx,h/2,z-3.05+i*.36),(sw-.12,h,.36),(.8,.8),'w')
kotak('kayu',(mx,.63,z-.55),(sw-.12,1.26,.72),(.8,.8),'w')
for s_ in(-1,1):
    x=mx+s_*sw/2;P=[(0,z-3.25),(.95,z-3.25),(2.25,z-.95),(2.25,z-.17),(0,z-.17)]
    for o in(-.035,.035):
        pp=[(x+o,a,b) for a,b in P];q('kayu',pp if o*1<0 else pp[::-1],[(b/.8,a/.8) for a,b in(P if o<0 else P[::-1])])
    for(a,b) in zip(P[1:],P[2:]):q('emas',[(x-.05,a[0]+.02,a[1]),(x-.05,b[0]+.02,b[1]),(x+.05,b[0]+.02,b[1]),(x+.05,a[0]+.02,a[1])],[(0,0)]*4)
    for zp in(z-.92,z-.2):kotak('kayu',(x,1.72,zp),(.07,1.5,.07),(.8,.8))
    kotak('emas',(x,.62,z-3.27),(.11,1.24,.11));putaran('emas',[(.0,1.40),(.075,1.33),(.075,1.27),(.03,1.24)][::-1],(x,0,z-3.27),12)
kotak('kayu',(mx,2.52,z-.56),(sw+.22,.12,.95),(.8,.8));putaran('emas',[(.52,2.58),(.50,2.78),(.36,3.0),(.12,3.15),(.02,3.32)],(mx,0,z-.56),16)
# ---------- siling rata + gelang ----------
ns=NL*4
for i in range(ns):
    a0,a1=2*pi*i/ns,2*pi*(i+1)/ns;sq=lambda a:(lambda m:(A*sin(a)/m,A*cos(a)/m))(max(abs(sin(a)),abs(cos(a))));o0,o1=sq(a0),sq(a1);c0,c1=(RG*sin(a0),RG*cos(a0)),(RG*sin(a1),RG*cos(a1))
    # titik penjuru dewan
    pts=[(c0[0],HW,c0[1]),(c1[0],HW,c1[1]),(o1[0],HW,o1[1])]
    k0,k1=math.floor((a0+pi/4)/(pi/2)),math.floor((a1-1e-6+pi/4)/(pi/2))
    if k0!=k1:pts.append((A*(1 if o0[0]+o1[0]>0 else -1),HW,A*(1 if o0[1]+o1[1]>0 else -1)))
    pts.append((o0[0],HW,o0[1]));q('bumbung',pts,[(p[0]/1.3,p[2]/1.3) for p in pts])
putaran('bumbung',[(RG,HW),(RG-.10,HW+.02),(RG-.12,HW+.34)],n=ns,s=(1.2,1.2),luar=-1);putaran('emas',[(RG-.12,HW+.34),(RG-.17,HW+.36),(RG-.17,HW+.42),(RG-.10,HW+.44)],n=ns,luar=-1)
putaran('jalur',[(RG-.10,HW+.44),(RG-.10,HW+1.22)],n=ns,s=(3.12,.78),luar=-1,ru=RG*1.0)
putaran('emas',[(RG-.10,HW+1.22),(RG-.18,HW+1.24),(RG-.18,HW+1.30),(RG-.06,HW+1.32)],n=ns,luar=-1)
putaran('langit',[(RG-.04,HW+1.32),(RG-.04,Y1-.05)],n=ns,s=(1,1),luar=-1)
for i in range(ns):
    a=2*pi*i/ns;w=.035/RG
    f=lambda a,r,y:(r*sin(a),y,r*cos(a));q('bingkai',[f(a+w/1,RG-.07,HW+1.32),f(a-w/1,RG-.07,HW+1.32),f(a-w/1,RG-.07,Y1-.05),f(a+w/1,RG-.07,Y1-.05)],[(0,0)]*4)
putaran('emas',[(RG-.06,Y1-.05),(RG-.16,Y1-.03),(RG-.16,Y1+.03),(RG,Y1+.05)],n=ns,luar=-1)
# ---------- bumbung lipat payung ----------
seg=14;H=3.7;hg=1.45
def rg(s):return RG*(1-s)+.55*s
def yl(s):return Y1+H*(1-(1-s)**1.9)
for k in range(NL):
    a0=2*pi*k/NL;am=a0+pi/NL;a1=a0+2*pi/NL
    L=[(rg(i/seg)*sin(a0),yl(i/seg),rg(i/seg)*cos(a0)) for i in range(seg+1)];L1=[(rg(i/seg)*sin(a1),yl(i/seg),rg(i/seg)*cos(a1)) for i in range(seg+1)]
    M=[(rg(i/seg)*sin(am),yl(i/seg)+hg*(1-i/seg)**1.1,rg(i/seg)*cos(am)) for i in range(seg+1)]
    for i in range(seg):
        u0,u1=i*.7,(i+1)*.7
        q('bumbung',[L[i],M[i],M[i+1],L[i+1]],[(0,u0),(1,u0),(1,u1),(0,u1)]);q('bumbung',[M[i],L1[i],L1[i+1],M[i+1]],[(0,u0),(1,u0),(1,u1),(0,u1)])
    ap=np.array(M[0]);ap[1]-=.10;q('kaca',[(L1[0][0],Y1+.05,L1[0][2]),(L[0][0],Y1+.05,L[0][2]),tuple(ap)],[(1,.09),(0,.09),(.5,.94)])
    # bingkai emas kaca + rusuk lembah
    for e0,e1 in((L[0],M[0]),(M[0],L1[0])):
        e0,e1=np.array(e0),np.array(e1);d=e1-e0;c=np.array([-(e0+e1)[0],0,-(e0+e1)[2]]);c/=np.linalg.norm(c);w=np.cross(d,c);w/=np.linalg.norm(w);q('emas',[e0+c*.03-w*.03,e1+c*.03-w*.03,e1+c*.03+w*.05,e0+c*.03+w*.05],[(0,0)]*4)
putaran('emas',[(.62,yl(1)-.12),(.5,yl(1)-.2),(.2,yl(1)-.26),(0.001,yl(1)-.24)],n=24,luar=-1)
# ---------- tiang ----------
NT=12
for k in range(NT):
    a=2*pi*(k+.5)/NT;c=((RG+.42)*sin(a),0,(RG+.42)*cos(a));r=.36
    putaran('marmar',[(r+.16,0),(r+.16,.12),(r+.08,.17),(r+.05,.30)],c,24,(1,1));putaran('tiang',[(r,.30),(r,1.62)],c,24,(.66,.66),ru=.42);putaran('emas',[(r,1.62),(r+.05,1.64),(r+.05,1.71),(r-.01,1.73)],c,24)
    putaran('relief',[(r-.02,1.73),(r-.02,2.98)],c,24,(.62,.62),ru=.395);putaran('emas',[(r-.02,2.98),(r+.03,3.0),(r+.03,3.06),(r-.01,3.08)],c,24);putaran('bumbung',[(r-.01,3.08),(r+.04,3.25),(r+.18,3.45),(r+.42,3.6),(r+.72,HW)],c,24)
    # lampu dinding pada tiang (menghala pusat)
    d=np.array([-sin(a),0,-cos(a)]);p=np.array(c)+d*(r+.12);putaran('emas',[(.03,1.98),(.055,2.02),(.03,2.06)],(p[0],0,p[2]),10);putaran('lampu',[(.035,2.06),(.075,2.13),(.085,2.24),(.06,2.34),(.02,2.38)],(p[0],0,p[2]),12);LAMPU.append(('titik',p+d*.12+[0,2.22,0],9,(1,.70,.40),.06))
# ---------- candelier + tanglung ----------
yc=4.15;rc=2.35
putaran('emas',[(rc-.05,yc),(rc+.05,yc),(rc+.07,yc+.09),(rc-.07,yc+.09),(rc-.05,yc)],n=64);putaran('emas',[(1.25,yc+.5),(1.33,yc+.5),(1.34,yc+.57),(1.24,yc+.57),(1.25,yc+.5)],n=48)
for(R_,Y_,n_) in((rc,yc+.09,28),(1.29,yc+.57,16)):
    for i in range(n_):
        a=2*pi*i/n_;c=(R_*sin(a),Y_,R_*cos(a));putaran('emas',[(.035,0),(.045,.05),(.02,.06)],c,8);putaran('lampu',[(.028,.055),(.052,.10),(.045,.16),(.012,.205)],c,8)
def tali(p0,p1,r=.008,b='emas'):
    p0,p1=np.array(p0,float),np.array(p1,float);d=p1-p0;u=np.cross(d,[1,0,.3]);u/=np.linalg.norm(u);v=np.cross(d,u);v/=np.linalg.norm(v)
    for i in range(3):
        a,c=2*pi*i/3,2*pi*(i+1)/3;f=lambda t:(u*cos(t)+v*sin(t))*r;q(b,[p0+f(a),p0+f(c),p1+f(c),p1+f(a)],[(0,0)]*4)
for i in range(8):a=2*pi*i/8;tali((rc*sin(a),yc+.09,rc*cos(a)),(1.29*sin(a),yc+.5,1.29*cos(a)));tali((1.29*sin(a),yc+.57,1.29*cos(a)),(0,yl(1)-.2,0))
for i in range(8):a=2*pi*(i+.5)/8;LAMPU.append(('titik',np.array([rc*.95*sin(a),yc+.22,rc*.95*cos(a)]),26,(1,.76,.48),.12))
for k in range(NT):
    a=2*pi*k/NT
    if k in(0,):continue
    c=((RG+.45)*sin(a),0,(RG+.45)*cos(a));tali((c[0],2.95,c[2]),(c[0],HW,c[2]),.006);putaran('emas',[(.0,2.97),(.07,2.93),(.11,2.84)],c,8);putaran('lampu',[(.095,2.84),(.12,2.72),(.115,2.56),(.075,2.46)],c,8);putaran('emas',[(.08,2.46),(.05,2.41),(.012,2.34)],c,8);LAMPU.append(('titik',np.array([c[0],2.3,c[2]]),13,(1,.72,.42),.1))
for k in range(28):a=2*pi*(k+.5)/28;LAMPU.append(('siling',np.array([11.0*sin(a),HW-.12,11.0*cos(a)]),12,(1,.80,.58),.07))
# rak al-Quran rendah di dinding belakang
for x in(-7.4,-3.7,3.7,7.4):
    kotak('kayu',(x,.45,-A+.24),(1.7,.9,.36),(.8,.8),'wb')
    for i in range(22):
        w=.045+.02*((i*7)%3)/2;kotak(['jilid1','jilid2','jilid3'][(i*5)%3],(x-.74+i*.0685,.9+.105,-A+.24),(w,.21+.02*((i*3)%3)/2,.16),tanpa='wb')
# ---------- blender ----------
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;Z=lambda p:(p[0],-p[2],p[1])
WR=dict(emas=(.62,.40,.14),bingkai=(.028,.028,.032),lampu=(1,.86,.62),langit=(.25,.5,.85),jilid1=(.03,.16,.10),jilid2=(.20,.03,.04),jilid3=(.03,.07,.22))
objs=[]
for b,(v,f,uv) in G.items():
    me=bpy.data.meshes.new(b);me.from_pydata([Z(p) for p in v],[],f);l=me.uv_layers.new(name='UVMap');l.data.foreach_set('uv',np.array(uv,np.float32).ravel());me.update()
    m=bpy.data.materials.new(b);m.use_nodes=True;nd=m.node_tree.nodes;bs=nd['Principled BSDF'];bs.inputs['Roughness'].default_value=.9
    fp=f'{TD}/{b}.png'
    if os.path.exists(fp):t=nd.new('ShaderNodeTexImage');t.image=bpy.data.images.load(fp);m.node_tree.links.new(t.outputs[0],bs.inputs['Base Color'])
    else:bs.inputs['Base Color'].default_value=(*WR[b],1)
    me.materials.append(m);o=bpy.data.objects.new(b,me);sc.collection.objects.link(o);objs.append(o)
for o in objs:o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();ob=objs[0];me=ob.data
lm=me.uv_layers.new(name='LM');me.uv_layers.active=lm
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0004)
bpy.ops.uv.smart_project(angle_limit=70*pi/180,island_margin=.0012,area_weight=0);bpy.ops.object.mode_set(mode='OBJECT')
# beri lantai & dinding lebih banyak ruang; bumbung tinggi kurang
uv=np.zeros(len(me.loops)*2,np.float32);me.uv_layers['LM'].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);nm=[m.name for m in me.materials];sk=dict(karpet=1.5,bumbung=.75,emas=.8,bingkai=.35,lampu=.3,langit=.2,kaca=.3)
for p in me.polygons:
    s=sk.get(nm[p.material_index],1.)
    if s!=1:
        for i in p.loop_indices:uv[i]*=s
me.uv_layers['LM'].data.foreach_set('uv',uv.ravel());bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.0012,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
print('segi tiga',sum(len(p.vertices)-2 for p in me.polygons),'bahan',len(nm))
# ---------- eksport geometri ----------
bpy.ops.wm.save_as_mainfile(filepath=OUT+'/masjid.blend')
bpy.ops.export_scene.gltf(filepath=OUT+'/masjid_mentah.glb',export_format='GLB',use_selection=False,export_apply=True,export_normals=True,export_lights=False)
# ---------- bakar cahaya ----------
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=SP;sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=5;sc.cycles.sample_clamp_indirect=6;sc.cycles.caustics_reflective=False
im=bpy.data.images.new('lm',SZ,SZ,float_buffer=True,alpha=False)
for m in me.materials:n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;m.node_tree.nodes.active=n
sc.render.bake.use_pass_direct=True;sc.render.bake.use_pass_indirect=True;sc.render.bake.use_pass_color=False;sc.render.bake.margin=6
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background']
def pancar(n,c,k):
    b=bpy.data.materials[n].node_tree.nodes['Principled BSDF'];b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=k
    t=[x for x in bpy.data.materials[n].node_tree.nodes if x.type=='TEX_IMAGE' and x.image.name!='lm'];
    if t:bpy.data.materials[n].node_tree.links.new(t[0].outputs[0],b.inputs['Emission Color'])
def lampu(j,p,e,c,z,arah=None):
    L=bpy.data.lights.new('l',{'titik':'POINT','kawasan':'AREA','matahari':'SUN'}[j]);L.energy=e;L.color=c
    if j=='titik':L.shadow_soft_size=z
    elif j=='kawasan':L.size=z
    else:L.angle=.02
    o=bpy.data.objects.new('l',L);o.location=Z(p);sc.collection.objects.link(o)
    if arah is not None:
        from mathutils import Vector;o.rotation_euler=Vector(Z(arah)).to_track_quat('-Z','Y').to_euler()
    return o
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
for mode in('siang','malam'):
    for o in [o for o in sc.objects if o.type=='LIGHT']:bpy.data.objects.remove(o)
    if mode=='siang':
        bg.inputs[0].default_value=(.74,.86,1,1);bg.inputs[1].default_value=3.6;pancar('langit',(1,1,1),0);pancar('kaca',(1,1,1),.8);pancar('lampu',(1,.8,.5),1.)
        pancar('langit',(.72,.86,1),1.1);lampu('matahari',(0,20,0),13,(1,.86,.66),0,(-.80,-.62,.42))
        # kubah: cahaya lembut masuk dari lipatan
        lampu('titik',(0,2.3,A-.1),11,(1,.86,.66),.12)
        # lubang cahaya di puncak kubah
        lampu('kawasan',(0,8.0,0),400,(1,.97,.92),4.5,(0,-1,0))
        for j,p,e,c,z_ in LAMPU:
            if j=='siling':lampu('titik',p,20,(1,.90,.76),z_)
    else:
        bg.inputs[0].default_value=(.10,.16,.38,1);bg.inputs[1].default_value=.16;pancar('langit',(.05,.09,.25),.5);pancar('kaca',(1,1,1),1.6);pancar('lampu',(1,.74,.44),7.)
        for j,p,e,c,z_ in LAMPU:lampu('titik',p,e*(1.6 if j=='titik' else 1),c,z_)
        # cahaya sorok pada gelang menyinari lipatan bumbung
        for k in range(NL):a=2*pi*k/NL;lampu('titik',((RG-.55)*sin(a),Y1+.2,(RG-.7)*cos(a)),60,(1,.74,.48),.12)
        lampu('titik',(0,2.3,A-.35),14,(1,.74,.46),.12)
    ob.select_set(True);bpy.context.view_layer.objects.active=ob
    bpy.ops.object.bake(type='DIFFUSE');a=np.empty(SZ*SZ*4,np.float32);im.pixels.foreach_get(a);np.save(f'{OUT}/{mode}.npy',a.reshape(SZ,SZ,4)[::-1,:,:3].astype(np.float16));print('siap bakar',mode,flush=True)
