"""Tekstur prosedur: kulit (warna, kasar, normal), kain dan tenunan. Semua dilukis kod, tiada aset luar."""
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter,distance_transform_edt
import scipy.sparse as sp
def licin_muka(V,F,kepala,s0,p):
    """Muka kosong yang bersih: licinkan bahagian hadapan tanpa ubah bentuk dagu dan dahi."""
    V=V.copy();h=np.where(kepala)[0];n=len(V);f=F[kepala[F].all(1)]
    # kimpal vertex bertindih
    _,i,inv=np.unique(np.round(V[h]*1e5).astype(int),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();P=V[h][i];mp=np.zeros(n,int);mp[h]=inv;q=mp[f]
    e=np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,0]]]);G=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(P),)*2);G=((G+G.T)>0).astype(float);G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
    c=s0['Head'];y0,y1=P[:,1].min(),P[:,1].max();t=(P[:,1]-y0)/(y1-y0);z=(P[:,2]-c[2]+.01)/.05;x=np.abs(P[:,0])/.075
    w=np.clip(z,0,1)*np.clip((t-.10)/.14,0,1)*(np.clip((.86-t)/.10,0,1) if not p else 1)*np.clip((.92-x)/.2,0,1);w=w[:,None]
    Q=P.copy();a=P-np.array([0,(y0+y1)/2,c[2]-.01]);a/=np.linalg.norm(a,axis=1,keepdims=True)
    # sampul luar: licin, tetapi tidak pernah masuk ke dalam bentuk asal (supaya tudung tidak menutup muka)
    for r in range(9):
        for k in range(45):Q=Q+w*(.6*(G@Q-Q))
        d=((P-Q)*a).sum(1);d=np.clip(d,0,None)*w[:,0]
        for k in range(10):d=np.maximum(d,G@d)*w[:,0]
        if r<8:Q=Q+a*d[:,None]
    if p:
        # bukaan telekung: bujur bersih, dahi kekal terbuka (syarat sujud)
        yc=y0+(y1-y0)*.50;e=np.sqrt((Q[:,0]/.059)**2+((Q[:,1]-yc)/.095)**2);u=np.clip((1.14-e)/.22,0,1)*(Q[:,2]>c[2]-.01);u=u*u*(3-2*u)
        Q=Q+np.array([0,.0,1])*(.0145*u)[:,None]
        for k in range(6):Q=Q+w*(.5*(G@Q-Q))
    V[h]=Q[inv];return V
def raster(F,uv,N):
    """indeks segi tiga + barisentrik setiap piksel"""
    T=-np.ones((N,N),int);B=np.zeros((N,N,3),np.float32);q=uv*N-.5
    for k,(a,b,c) in enumerate(q):
        x0,y0=np.floor(np.min([a,b,c],0)).astype(int)-1;x1,y1=np.ceil(np.max([a,b,c],0)).astype(int)+1
        x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,N-1),min(y1,N-1)
        if x1<x0 or y1<y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1));d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9:continue
        u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;w=1-u-v;m=(u>=-.02)&(v>=-.02)&(w>=-.02)
        T[Y[m],X[m]]=k;B[Y[m],X[m]]=np.stack([u[m],v[m],w[m]],-1)
    return T,B
def bising(P,skala,biji=0):
    """hingar licin 3D (jumlah sinus rawak)"""
    r=np.random.default_rng(biji);s=0
    for k in range(14):
        d=r.normal(size=3);d/=np.linalg.norm(d);s=s+np.sin(P@d*2*np.pi/(skala*r.uniform(.6,1.7))+r.uniform(0,6.3))
    return s/14**.5
def songkok(v):
    """Songkok baldu yang licin: dinding, bibir atas dan jahitan, ikut saiz dan condong songkok asal."""
    a=v.min(0);b=v.max(0);cz,rz,rx=(a[2]+b[2])/2,(b[2]-a[2])/2,(b[0]-a[0])/2;n=88;th=np.arange(n)/n*2*np.pi;e=2/2.35
    ox=np.sign(np.cos(th))*np.abs(np.cos(th))**e*rx;oz=np.sign(np.sin(th))*np.abs(np.sin(th))**e*rz
    H=.0875;pf=[(.955,.006),(.985,.0005),(1.002,.0012),(1.004,.006),(1.002,.03),(.995,.06),(.988,H-.006),(.982,H-.0018),(.972,H),(.955,H-.0004),(.93,H-.0026),(.915,H-.0024),(.6,H-.0012),(.25,H-.0010)]
    P=[];F=[]
    for r,h in pf:
        z=oz*r;P.append(np.c_[ox*r,1.*a[1]+.001+.115*(z+rz)+h,cz+z])
    P=np.concatenate(P+[np.array([[0,a[1]+.001+.115*rz+H-.001,cz]])]);m=len(pf)
    for i in range(m-1):
        for k in range(n):p_,q_=i*n+k,i*n+(k+1)%n;F+=[[p_,p_+n,q_],[q_,p_+n,q_+n]]
    for k in range(n):F.append([(m-1)*n+k,m*n,(m-1)*n+(k+1)%n])
    return P,np.array(F)
def kulit(V,Nm,F,uv,BK,s0,p,kepala,rambut=None,N=1536):
    T,B=raster(F,uv,N);ada=T>=0;t=T[ada];b=B[ada][:,:,None];f=F[t]
    P=(V[f]*b).sum(1);n=(Nm[f]*b).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;kpl=kepala[f].all(1);stk=(BK[f]==2).any(1)|(p&(BK[f]>0).any(1))
    lin=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
    asas=lin('#ddb79c') if p else lin('#c69c80')
    kol=np.tile(asas,(len(P),1));ks=np.full(len(P),.56);tg=np.zeros(len(P))
    mk=np.where(kpl,.35,1.)  # muka lebih rata supaya tidak nampak berjalur
    kol*=(1+mk*(.022*bising(P,.05,1)+.018*bising(P,.017,2)))[:,None];kol*=1+(mk*bising(P,.028,3))[:,None]*np.array([.012,-.012,-.018])
    tg+=.05e-3*bising(P,.0022,4)*(~kpl)+.02e-3*bising(P,.0016,5)*(~kpl)
    if kpl.any():  # liang halus dan rona pipi, dahi sedikit cerah
        r_=np.random.default_rng(8).normal(size=(N,N));r_=gaussian_filter(r_,1.1);r_/=r_.std();tg+=np.where(kpl,.010e-3*r_[ada],0);yh=P[:,1]-s0['Head'][1];kol*=1+(kpl*(.035*np.exp(-((yh-.095)/.03)**2)-.05*np.exp(-((yh+.075)/.035)**2)))[:,None]
    merah=np.zeros(len(P));gelap=np.zeros(len(P));cerah=np.zeros(len(P))
    kpl_=kepala
    for S,sx in(('Left',1),('Right',-1)):
        H=s0[S+'Hand'];M1=s0[S+'MiddleProximal'];fd=M1-H;fd/=np.linalg.norm(fd);lat=s0[S+'IndexProximal']-s0[S+'LittleProximal'];pn=np.cross(fd,lat);pn/=np.linalg.norm(pn)
        # tapak tangan: jari rehat sedikit bengkok ke arah tapak
        cv=s0[S+'MiddleDistal']-s0[S+'MiddleProximal'];
        if pn@cv<0:pn=-pn
        dekat=(np.linalg.norm(P-(H+fd*.07),axis=1)<.17)&~kpl;tapak=np.clip(n@pn*1.6,0,1)*dekat
        kol+=tapak[:,None]*np.array([.040,.022,.020]);merah+=tapak*.25
        for J in('Thumb','Index','Middle','Ring','Little'):
            nm=('Metacarpal','Proximal','Distal') if J=='Thumb' else('Proximal','Intermediate','Distal');Q=[s0[S+J+k] for k in nm]
            d=Q[2]-Q[1];L=np.linalg.norm(d);d/=L
            r=P-Q[2];a=r@d;jr=np.linalg.norm(r-a[:,None]*d,axis=1);dl=(jr<.0135)&(a>-.004)&(a<.045)&dekat
            if not dl.any():continue
            hj=a[dl].max()
            # arah atas jari (kuku): normal ke arah bertentangan tapak; ibu jari ikut bentuk
            if J=='Thumb':up=np.cross(np.cross(d,-pn*.55+lat/np.linalg.norm(lat)*.62),d)
            else:up=-pn-(-pn@d)*d
            up/=np.linalg.norm(up);sd=np.cross(d,up);lb=np.abs((r@sd))[dl].max()
            ta=(a-hj*.70)/(hj*.27);ts=(r@sd)/(lb*.70);rr=(np.abs(ta)**2.6+np.abs(ts)**2.6)**(1/2.6);kk=np.where(dl&((n@up)>.25),rr,9);m=np.clip((1.02-kk)/.07,0,1)
            kuku=np.array([.93,.74,.68]) if not p else np.array([.95,.78,.73]);kol=kol*(1-m[:,None]*.82)+kuku*m[:,None]*.82;ks=ks*(1-m)+.27*m
            hj_=np.clip((ta-.82)/.1,0,1)*m;kol=kol*(1-hj_[:,None]*.6)+np.array([.97,.92,.88])*hj_[:,None]*.6
            tepi=np.exp(-((kk-1.03)/.07)**2);gelap+=tepi*.20;tg+=m*.22e-3-tepi*.14e-3
            hu=np.clip(1-np.abs(a-hj*.9)/.012,0,1)*dl*(1-m);merah+=hu*.35
            for k,q in enumerate(Q[(1 if J!='Thumb' else 1):]):
                ax=d if k else (Q[2]-Q[1])/np.linalg.norm(Q[2]-Q[1]);rq=P-q;h=rq@ax;rad=np.linalg.norm(rq-h[:,None]*ax,axis=1);z=(rad<.0145)&(np.abs(h)<.012)&dekat
                atas=np.clip(n@up*1.8,0,1);bwh=np.clip(-(n@up)*1.8,0,1);wob=.0004*bising(P,.006,7)
                g=sum(np.exp(-((h+o+wob)/.00055)**2)*w for o,w in((-.0026,.6),(-.0009,1),(.0011,.9),(.003,.5)))*atas+sum(np.exp(-((h+o+wob*.6)/.0005)**2)*w for o,w in((-.0007,1),(.0008,.7)))*bwh
                g=g*z;gelap+=g*.13;tg-=g*.16e-3;merah+=np.exp(-(h/.007)**2)*atas*z*.45
            if J!='Thumb':
                rq=P-Q[0];merah+=np.exp(-(np.linalg.norm(rq,axis=1)/.013)**2)*np.clip(-(n@pn),0,1)*dekat*.45
        # garis tapak tangan
        o=H+fd*.05;x=(P-o)@(lat/np.linalg.norm(lat));y=(P-o)@fd
        for c in(y-(.032+x*.25+x*x*4),y-(.016-x*.35+x*x*3),x-(.012+.35*np.maximum(y+.03,0)-8*(y+.02)**2)):
            g=np.exp(-(c/.0007)**2)*np.clip((n@pn-.45)*3,0,1)*dekat*(np.abs(x)<.04)*(y<.05)*(y>-.045);gelap+=g*.13;tg-=g*.18e-3
        # buku lali & tumit lebih kemerahan
        for q,rj in((s0[S+'Foot'],.05),(s0[S+'Toes']+np.array([0,0,.05]),.05)):merah+=np.exp(-(np.linalg.norm(P-q,axis=1)/rj)**2)*.3
    kol+=np.clip(merah,0,1)[:,None]*np.array([.020,-.036,-.034]);kol*=(1-np.clip(gelap,0,.5))[:,None]*np.array([1,.97,.95])
    if p:
        for S in('Left','Right'):
            H=s0[S+'Hand'];d=s0[S+'LowerArm']-H;d/=np.linalg.norm(d);stk=stk|(((P-H)@d>.018)&(np.linalg.norm((P-H)-((P-H)@d)[:,None]*d,axis=1)<.09)&~kpl)
    if rambut is not None:  # garis rambut pudar, bukan potongan bergerigi
        from scipy.spatial import cKDTree
        d_=cKDTree(rambut).query(P)[0];j_=.0022*bising(P*np.array([1,.25,1]),.0035,9);m_=np.clip((.0125-d_+j_)/.0085,0,1)*kpl;m_=m_*m_*(3-2*m_);kol=kol*(1-m_[:,None])+np.array([.125,.105,.09])*m_[:,None];ks=ks*(1-m_)+.62*m_
    if p:  # anak telekung: bujur bersih mengelilingi muka, dahi kekal terbuka
        yk=V[kepala][:,1];yc=(yk.min()+yk.max())/2+.001;e_=np.sqrt((P[:,0]/.0535)**2+((P[:,1]-yc)/.0885)**2);e_=np.where(P[:,2]<s0['Head'][2]-.0,9,e_);lp=kpl&(e_>1);tb=np.exp(-((e_-1.0)/.022)**2)*kpl;merah*=1;kol*=(1-.22*np.exp(-((e_-.985)/.05)**2)*(kpl&(e_<=1)))[:,None]
        stk=stk|lp;tg+=np.where(lp,.35e-3*np.exp(-((e_-1.05)/.035)**2),0)
    if stk.any():
        s=np.array([.905,.90,.945]);kol[stk]=s;ks[stk]=.9;tg[stk]+=.12e-3*np.sin(P[stk,1]*2*np.pi/.0022)*np.where(kpl[stk],.3,1)
    W=np.zeros((N,N,3));W[ada]=np.clip(kol,0,1);R=np.full((N,N),.56);R[ada]=ks;H=np.zeros((N,N));H[ada]=tg
    # isi luar pulau supaya tiada garis pada mipmap
    ix=distance_transform_edt(~ada,return_distances=False,return_indices=True);W=W[ix[0],ix[1]];R=R[ix[0],ix[1]];H=H[ix[0],ix[1]]
    # saiz piksel sebenar bagi setiap segi tiga -> cerun
    a=V[F];A3=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1);u=uv*N;A2=np.abs((u[:,1,0]-u[:,0,0])*(u[:,2,1]-u[:,0,1])-(u[:,1,1]-u[:,0,1])*(u[:,2,0]-u[:,0,0]));px=np.sqrt(A3/np.maximum(A2,1e-9));PX=np.full((N,N),np.median(px));PX[ada]=px[t];PX=np.clip(PX,np.percentile(px,2),np.percentile(px,98))
    gy,gx=np.gradient(H);gx/=PX;gy/=PX;lp=distance_transform_edt(ada)<1.6;gx[lp]=0;gy[lp]=0
    nz=1/np.sqrt(1+gx**2+gy**2);NM=np.stack([-gx*nz,-gy*nz,nz],-1)*.5+.5
    fl=lambda x:np.flipud(x)  # V glTF dari atas
    im=lambda x:Image.fromarray((np.clip(fl(x),0,1)*255+.5).astype(np.uint8))
    MR=np.stack([np.ones_like(R),R,np.zeros_like(R)],-1)
    return im(W),im(MR).resize((512,512),Image.LANCZOS),im(NM)
def tenunan(N=512):
    """normal: tenunan kapas 0.9 mm + kedut halus; ubin 12 cm"""
    y,x=np.mgrid[0:N,0:N]/N;k=64;a=x*k;b=y*k;ia,ib=np.floor(a),np.floor(b);par=(ia+ib)%2;fa,fb=(a%1)-.5,(b%1)-.5
    r=np.random.default_rng(5);tb=r.normal(1,.16,(k,k));v=tb[ib.astype(int)%k,ia.astype(int)%k]
    h=np.where(par<1,np.cos(fa*np.pi)*(.75+.25*np.cos(fb*np.pi)),np.cos(fb*np.pi)*(.75+.25*np.cos(fa*np.pi)))*v*.9
    z=r.normal(size=(N,N));ked=gaussian_filter(z,(9,22),mode='wrap');ked/=ked.std();ke2=gaussian_filter(r.normal(size=(N,N)),(26,12),mode='wrap');ke2/=ke2.std();H=h+ked*.35+ke2*.6
    gx=(np.roll(H,-1,1)-np.roll(H,1,1))/2;gy=(np.roll(H,-1,0)-np.roll(H,1,0))/2;s=.75;nz=1/np.sqrt(1+(gx*s)**2+(gy*s)**2)
    return Image.fromarray(((np.stack([-gx*s*nz,-gy*s*nz,nz],-1)*.5+.5)*255).astype(np.uint8))
def kain(p):
    S=2
    if not p:
        im=Image.new('RGB',(1024*S,1024*S),'#eeedf5');g=ImageDraw.Draw(im);y=lambda v:1024*(1-v);ln=lambda pts,c,w:g.line([(a*S,b*S) for a,b in pts],fill=c,width=w*S,joint='curve');x=512
        def jahit(pts,c='#c9c8da',j=9):  # benang jahitan putus-putus
            for (x0,y0),(x1,y1) in zip(pts[:-1],pts[1:]):
                L=np.hypot(x1-x0,y1-y0);n=max(int(L/j),1)
                for i in range(n):t0,t1=(i+.15)/n,(i+.72)/n;g.line([((x0+(x1-x0)*t0)*S,(y0+(y1-y0)*t0)*S),((x0+(x1-x0)*t1)*S,(y0+(y1-y0)*t1)*S)],fill=c,width=S)
        g.rectangle([(x-20)*S,y(.9)*S,(x+20)*S,y(.52)*S],fill='#f3f2f9');ln([(x+20,y(.9)),(x+20,y(.52))],'#d2d1e0',2);ln([(x-20,y(.52)),(x+20,y(.52))],'#d9d8e6',1);jahit([(x-16,y(.9)),(x-16,y(.527)),(x+16,y(.527)),(x+16,y(.9))]);ln([(x,y(.52)),(x,y(0))],'#e0dfeb',1)
        for v in(.83,.74,.65,.56):
            c=lambda r,dx,dy:[(x+dx-r)*S,(y(v)+dy-r)*S,(x+dx+r)*S,(y(v)+dy+r)*S]
            g.line([((x-1)*S,(y(v)-13)*S),((x-1)*S,(y(v)+13)*S)],fill='#d0cfde',width=2*S);g.ellipse(c(8.5,1,2),fill='#bcbbcd');g.ellipse(c(7.5,0,0),fill='#fdfcff');g.ellipse(c(5,0,0),outline='#dddce8',width=S)
            for a,b in((-1.8,-1.8),(1.8,-1.8),(-1.8,1.8),(1.8,1.8)):g.ellipse(c(.9,a,b),fill='#8f8ea6')
        po=[(640,y(.7)),(790,y(.7)),(790,y(.56)),(715,y(.535)),(640,y(.56)),(640,y(.7))];g.polygon([(a*S,b*S) for a,b in po],fill='#f2f1f8');ln(po[1:6],'#dbdae7',1);jahit([(645,y(.675)),(785,y(.675))]);jahit([(645,y(.695)),(645,y(.5625)),(715,y(.54)),(785,y(.5625)),(785,y(.695))])
        return[im.filter(ImageFilter.GaussianBlur(1)).resize((1024,1024),Image.LANCZOS)]
    W,H=512*S,1024*S;im=Image.new('RGB',(W,H),'#eeedf6');g=ImageDraw.Draw(im);y=lambda m:H*(1-m/.36);g.rectangle([0,y(.062),W,H],fill='#dddbea');q=np.arange(0,W+1,2)
    lk=[(a,y(.062)+7*S*abs(np.sin(a/W*np.pi*8))) for a in q];g.polygon(lk+[(W,0),(0,0)],fill='#eeedf6');g.line(lk,fill='#ffffff',width=5*S)
    # jaring renda halus
    for a in range(0,W,8*S):g.line([(a,y(.055)),(a+4*S,H)],fill='#e6e4f0',width=S)
    for i in range(5):
        cx,cy=(i+.5)*102.4*S,y(.034)
        for a in range(6):
            t=a*np.pi/3;px,py=cx+np.cos(t)*17*S,cy+np.sin(t)*17*S;e=Image.new('L',(60*S,60*S),0);ImageDraw.Draw(e).ellipse([16*S,23*S,44*S,37*S],fill=255);e=e.rotate(-np.degrees(t));im.paste('#ffffff',(int(px-30*S),int(py-30*S)),e)
        g.ellipse([cx-5*S,cy-5*S,cx+5*S,cy+5*S],fill='#cfcce0')
        for s in(1,-1):
            g.arc([cx+(51-s*40-26)*S,cy-26*S,cx+(51-s*40+26)*S,cy+26*S],-60 if s>0 else 120,60 if s>0 else 240,fill='#ffffff',width=4*S)
        for d in(-34,0,34):g.ellipse([cx+(d-5)*S,cy+49*S,cx+(d+5)*S,cy+59*S],fill='#ffffff')
    g.line([(0,H-5*S),(W,H-5*S)],fill='#ffffff',width=9*S)
    return[im.resize((512,1024),Image.LANCZOS)]
