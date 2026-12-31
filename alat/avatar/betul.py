"""Pembetulan gerakan yang diluluskan pemilik (31 Dis 2026). Rakaman asal tidak diubah; pembetulan ditambah semasa bina GLB.
1. Rukuk (lelaki, wanita): tapak tangan rapat memegang lutut, jari turun di atas lutut.
2. Berdiri (wanita): kaki dirapatkan.
3. Duduk, tahiyat dan salam: tangan ke depan di penjuru lutut, hujung jari tidak melebihi lutut.
4. Duduk: sarung menutup tumit dan jari kaki, tidak ditembusi.
5. Sujud (lelaki): tapak tangan sejajar bahu, jauh sedikit dari muka."""
import numpy as np
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro,Slerp
from scipy.optimize import least_squares
from sumber import buka
lembut=lambda x:(lambda t:t*t*t*(t*(t*6-15)+10))(np.clip(x,0,1))
def putar(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/max(1+c,1e-6)
def campur(A,B,w):
    return Slerp([0,1],Ro.from_matrix(np.stack([A,B])))(w).as_matrix()
class Gerak:
    def __init__(s,m,o,M):s.m,s.M,s.T=m,M.copy(),m['tulang'];s.S={t:np.array(m['sendi'][t],float) for t in s.T};s.i={t:k for k,t in enumerate(s.T)}
    def R(s,f,t):return s.M[f,s.i[t],:3,:3]
    def p(s,f,t):return s.R(f,t)@s.S[t]+s.M[f,s.i[t],:3,3]
    def letak(s,f,t,R,p):s.M[f,s.i[t],:3,:3]=R;s.M[f,s.i[t],:3,3]=p-R@s.S[t]
def betulkan(m,o,p):
    """pulangkan C,A,mu,M yang telah dibetulkan (asas tambahan untuk kain)"""
    C,A,mu,M=buka(m,o);F=m['fr'];nk=m['nk'];kf=o['kf'].reshape(-1,3).astype(int);nA=m['nAtas'];atas=np.zeros(nk,bool);atas[np.unique(kf[:nA])]=1
    g=Gerak(m,o,M);D=np.zeros((F,nk,3),np.float32);kain=lambda f:(C[f]@A+mu).reshape(-1,3)
    bv=np.c_[o['bv'].reshape(-1,3),np.ones(m['nb'])];bi=o['bi'].reshape(-1,4);bw=o['bw'].reshape(-1,4)/255.
    kulit=lambda f:sum(bw[:,k,None]*np.einsum('nij,nj->ni',g.M[f][bi[:,k]],bv)[:,:3] for k in range(4))
    seg=m['seg'];ubah=set()
    # ---------- 2. kaki wanita ----------
    if p:
        wf=np.zeros(F);d=seg['diri'];wf[d['m']:d['m']+d['n']]=1
        s=seg['sujud'];a,b=s['h']['sisi'][1],s['h']['simpuh'][0]-4;fr=np.arange(s['m'],b);wf[fr]=1-lembut((fr-a)/(b-a))
        s=seg['bangun'];a,b=s['h']['qiam'][1],s['h']['tolak'][0];fr=np.arange(s['m'],b);wf[fr]=1-lembut((fr-a)/(b-a))
        s=seg['bangunA'];a,b=s['h']['sisi'][1],s['h']['simpuh'][0]-4;fr=np.arange(s['m'],b);wf[fr]=1-lembut((fr-a)/(b-a))
        for f in np.where(wf>1e-4)[0]:
            ubah.add(f);pj=g.p(f,'pel')[1]
            for t,sx in(('L',1),('R',-1)):
                h,l,k=g.p(f,'ul.'+t),g.p(f,'ll.'+t),g.p(f,'kaki.'+t);an=wf[f]*(.050*sx-k[0]) if sx*k[0]>.05 else 0
                k2=k+[an,0,0];l2=l+[an*np.clip((h[1]-l[1])/max(h[1]-k[1],.05),0,1),0,0]
                Rl,Ru=g.R(f,'ll.'+t).copy(),g.R(f,'ul.'+t).copy();q=g.p(f,'jarik.'+t)
                g.letak(f,'ul.'+t,putar(l-h,l2-h)@Ru,h);g.letak(f,'ll.'+t,putar(k-l,k2-l2)@Rl,l2);g.letak(f,'kaki.'+t,g.R(f,'kaki.'+t).copy(),k2);g.letak(f,'jarik.'+t,g.R(f,'jarik.'+t).copy(),q+[an,0,0])
            X=kain(f);u=lembut((pj-.04-X[:,1])/(pj-.09));D[f,:,0]-=X[:,0]*u*.20*wf[f]
    def lengan_ke(f,t,sx,w,dw,Rt,bahu,tangan):
        # alih pergelangan sebanyak dw*w; siku diselesaikan (IK), lengan baju ikut
        ubah.add(f);lengan=('la.'+t,'lb.'+t,'tgn.'+t);b=bahu(f);E,Wp=g.p(f,'la.'+t),g.p(f,'tgn.'+t);W2=Wp+dw*w;a1,a2=np.linalg.norm(E-b),np.linalg.norm(Wp-E);v=W2-b;L=np.linalg.norm(v);b2=b
        if L>(a1+a2)*.995:b2=b+v/L*(L-(a1+a2)*.995);v=W2-b2;L=np.linalg.norm(v)  # bahu turut menghulur sedikit
        u=v/L;c=(a1*a1+L*L-a2*a2)/(2*a1*L);n=(E-b);n-=n@u*u;n=n/np.linalg.norm(n) if np.linalg.norm(n)>1e-3 else np.array([sx,0,0.]);E2=b2+u*a1*c+n*a1*np.sqrt(max(0,1-c*c))
        Q=putar(Wp-E,W2-E2);pl=g.p(f,'lb.'+t);Ra,Rb,Rh=g.R(f,'la.'+t).copy(),g.R(f,'lb.'+t).copy(),g.R(f,'tgn.'+t).copy();R2=campur(Rh,Rt,w) if Rt is not None else Rh
        g.letak(f,'la.'+t,Q@Ra,E2);ax=(W2-E2)/np.linalg.norm(W2-E2);dv=Ro.from_matrix(R2@Rh.T@Q.T).as_quat();tw=2*np.arctan2(dv[:3]@ax,dv[3]);tw=(tw+np.pi)%(2*np.pi)-np.pi
        g.letak(f,'lb.'+t,Ro.from_rotvec(ax*tw*.5).as_matrix()@Q@Rb,E2+Q@(pl-E));tangan(f,w,W2,R2)
        # lengan baju ikut lengan
        X=kain(f)+D[f];best=np.full(nk,9.);dp=np.zeros((nk,3))
        for(q0,q1,d0,d1) in((b,E,b2-b,E2-E),(E,Wp+(Wp-E)*.25,E2-E,(W2-Wp)+((W2-E2)-(Wp-E))*.25)):
            e_=q1-q0;tt=np.clip((X-q0)@e_/(e_@e_),0,1);ds=np.linalg.norm(X-q0-tt[:,None]*e_,axis=1);z_=ds<best;best[z_]=ds[z_];dp[z_]=(d0+tt[:,None]*(d1-d0))[z_]
        dp*=LB[t][:,None]
        for _ in range(4):dp=.5*dp+.5*(B@dp)
        dp[~atas]=0;D[f]+=dp
    def cari_bahu(t,sx):  # titik tetap pada sp3 yang paling sepadan dengan jarak siku
        e=np.array([g.R(f,'sp3').T@(g.p(f,'la.'+t)-g.p(f,'sp3')) for f in range(0,F,6)]);ga=g.S['leher']-g.S['sp3']+np.array([sx*.17,-.03,0]);x=least_squares(lambda x:np.r_[np.linalg.norm(e-x[:3],axis=1)-x[3],(x[:3]-ga)*8,(x[3]-.29)*8],np.r_[ga,.29]).x[:3]
        return lambda f:g.R(f,'sp3')@x+g.p(f,'sp3')
    BAHU={t:cari_bahu(t,sx) for t,sx in(('L',1),('R',-1))}
    import scipy.sparse as sp
    e=np.concatenate([kf[:,[0,1]],kf[:,[1,2]],kf[:,[2,0]]]);B=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(nk,nk));B=((B+B.T)>0).astype(float);B=sp.diags(1/np.maximum(np.asarray(B.sum(1)).ravel(),1))@B
    LB={}
    pf=[k for k in range(0,F,9)]
    for t in'LR':
        jr=[]
        for f in pf:
            X=kain(f);b,E,Wp=BAHU[t](f),g.p(f,'la.'+t),g.p(f,'tgn.'+t);d=np.full(nk,9.)
            for q0,q1 in((b,E),(E,Wp+(Wp-E)*.2)):e_=q1-q0;tt=np.clip((X-q0)@e_/(e_@e_),0,1);d=np.minimum(d,np.linalg.norm(X-q0-tt[:,None]*e_,axis=1))
            jr.append(d)
        jr=np.percentile(np.array(jr),97,axis=0);LB[t]=atas*(1-lembut((jr-(.15 if p else .11))/(.09 if p else .05)))
        for _ in range(5):LB[t]=.5*LB[t]+.5*(B@LB[t])
        LB[t]*=atas
    if not p:  # pinggang sarung diselit ke dalam baju supaya tiada celah semasa duduk
        X=kain(24);yb=X[~atas,1].max();wp=(~atas)*lembut((X[:,1]-(yb-.075))/.05)
        for f in range(F):ubah.add(f);D[f]+=(g.p(f,'pel')-kain(f))*(wp*.24)[:,None]
    # ---------- 1. rukuk ----------
    H=seg['diri']['h'];r0,r1=H['rukuk'];f0,f1=r0-32,r1+30;fr=np.arange(f0,f1+1);wr=np.where(fr<r0,lembut((fr-f0)/(r0-f0)),np.where(fr>r1,1-lembut((fr-r1)/(f1-r1)),1.));fm=(r0+r1)//2
    X0=kain(fm)+D[fm];V=kulit(fm);tekan=np.zeros(nk);jari=[f'j{a}{k}' for a in'12345' for k in'123']
    G=np.zeros((0,));lapor=[]
    for t,sx in(('L',1),('R',-1)):
        bahu=BAHU[t]
        # paksi tangan rehat: arah jari, arah tapak
        s=g.S;fd=s['j31.'+t]-s['tgn.'+t];fd/=np.linalg.norm(fd);pn=np.cross(fd,s['j21.'+t]-s['j51.'+t]);pn/=np.linalg.norm(pn);cv=s['j33.'+t]-s['j31.'+t];pn=pn if pn@cv>0 else -pn
        ft=np.array([-sx*.06,-1,.20]);ft/=np.linalg.norm(ft);nt=np.array([-sx*.10,0,-1.]);nt-=nt@ft*ft;nt/=np.linalg.norm(nt)
        Rt=np.stack([ft,nt,np.cross(ft,nt)],1)@np.stack([fd,pn,np.cross(fd,pn)],1).T
        kn=g.p(fm,'ll.'+t);pw0=g.p(fm,'tgn.'+t);LJ={}
        def tangan(f,w,pw,Rh_):   # susun tangan + jari
            Rl={};P0={j:g.p(f,j+'.'+t) for j in jari};R0={j:g.R(f,j+'.'+t).copy() for j in jari};Rh0=g.R(f,'tgn.'+t).copy();ph0=g.p(f,'tgn.'+t);g.letak(f,'tgn.'+t,Rh_,pw)
            for a in'12345':
                Rp0,pp0,Rp,pp=Rh0,ph0,Rh_,pw
                for k in'123':
                    j=f'j{a}{k}';L=Rp0.T@R0[j];off=Rp0.T@(P0[j]-pp0);lurus=campur(np.eye(3),L,{'1':.75}.get(a,(.30 if k=='1' else .42)));L2=campur(L,lurus,w);Rn=Rp@L2;pn_=Rp@off+pp;g.letak(f,j+'.'+t,Rn,pn_);Rp0,pp0,Rp,pp=R0[j],P0[j],Rn,pn_
        # cari kedudukan: pusat tapak pada tempurung lutut, kemudian rapat sehingga menyentuh
        simpan=g.M[fm].copy();tg=np.isin(bi[:,0],[g.i['tgn.'+t]]+[g.i[j+'.'+t] for j in jari]);kk=np.isin(bi[:,0],[g.i['ll.'+t],g.i['ul.'+t]])
        jt=np.linalg.norm(s['j31.'+t]-s['tgn.'+t]);pw=np.array([kn[0]+sx*.006,kn[1]+.012,.06])-ft*jt*.62;tangan(fm,1,pw,Rt);Vh=kulit(fm)[tg];K=V[kk];K=K[K[:,2]>kn[2]-.01];tr=cKDTree(K[:,:2]);dd,ii=tr.query(Vh[:,:2],k=4);ok=dd[:,0]<.013;depan=K[ii,2].max(1)
        z=(depan[ok]+.007-Vh[ok,2]).max();pw=pw+[0,0,z];g.M[fm]=simpan;tangan(fm,1,pw,Rt);Vh=kulit(fm)[tg];g.M[fm]=simpan
        dw=pw-pw0
        dd,ii=tr.query(Vh[:,:2],k=4);ok=dd[:,0]<.013;ruang=(Vh[ok,2]-K[ii[ok],2].max(1));tp=np.isin(bi[tg][ok][:,0],[g.i['tgn.'+t]]);lapor.append((t,dw.round(3).tolist(),'ruang tapak ke kaki mm',(np.percentile(ruang[tp],[0,10,30])*1e3).round(0).tolist() if tp.any() else None))
        # kain di bawah tapak tangan ditekan ke belakang
        trh=cKDTree(Vh[:,:2]);dd,ii=trh.query(X0[:,:2],k=5);blk=Vh[ii,2].min(1);had=np.where((dd[:,0]<.017)&~atas,X0[:,2]-(blk-.003),0);had[X0[:,2]<kn[2]-.02]=0;tekan=np.maximum(tekan,np.clip(had,0,.09))
        for f,w in zip(fr,wr):
            if w>1e-4:lengan_ke(f,t,sx,w,dw,Rt,bahu,tangan)
    # ---------- 3. tangan semasa duduk ----------
    rendah=np.where((LB['L']<.15)&(LB['R']<.15))[0];TK=[];HU=lambda s,h,k:seg[s]['h'][h][k]
    def berat(s,naik,turun):  # berat 0..1 bagi satu segmen
        a,n=seg[s]['m'],seg[s]['n'];q=np.arange(a,a+n);w=np.ones(n)
        if naik:w*=lembut((q-naik[0])/(naik[1]-naik[0]))
        if turun:w*=1-lembut((q-turun[0])/(turun[1]-turun[0]))
        return q,w
    KUM=[  # (segmen dan berat), (tanda tahan untuk dikira)
     ([berat('sujud',(HU('sujud','duduk',0)-26,HU('sujud','duduk',0)-2),(HU('sujud','duduk',1)+1,HU('sujud','duduk',1)+22))],[('sujud','duduk')]),
     ([berat('awal',(HU('awal','tahiyatA',0)-30,HU('awal','tahiyatA',0)-2),None),berat('bangunA',(HU('bangunA','tahiyatA',0)-26,HU('bangunA','tahiyatA',0)),None)],[('awal','tahiyatA'),('awal','telunjukA'),('awal','tahiyatA2')]),
     ([berat('turunB',None,(HU('turunB','tahiyat',1)+1,HU('turunB','tahiyat',1)+30)),berat('akhir',None,(HU('akhir','tahiyat4',1),HU('akhir','doa',0)-4))],[('akhir','tahiyat'),('akhir','telunjuk'),('akhir','salamKa'),('akhir','salamKi')]),
    ]
    for bb,th in KUM:
        for t,sx in(('L',1),('R',-1)):
            ix=[g.i['tgn.'+t]]+[g.i[j+'.'+t] for j in jari];tg=np.isin(bi[:,0],ix);maju,sisi,naik=[],[],[];ctx=[]
            for s_,h in th:
                f=(HU(s_,h,0)+HU(s_,h,1))//2;X=kain(f);Vh=kulit(f)[tg];kn,hp=g.p(f,'ll.'+t),g.p(f,'ul.'+t);d=kn-hp;d[1]=0;d/=np.linalg.norm(d);e=np.array([d[2],0,-d[0]]);Q=X[rendah]-kn
                dk=(np.abs(Q@e)<.05)&(Q[:,1]>-.02);hujung=max((Q[dk]@d).max(),.045);maju.append(hujung-.010-((Vh-kn)@d).max());sisi.append(-.6*((g.p(f,'j31.'+t)-kn)@e));ctx.append((f,X,Vh,d,e))
            mj=max(min(maju),.012);ss=np.mean(sisi)
            for f,X,Vh,d,e in ctx:  # tinggi tangan ikut permukaan paha
                L=X[rendah];tr=cKDTree(L[:,[0,2]]);tinggi=lambda P:np.array([L[i,1].max() for i in tr.query(P[:,[0,2]],k=5)[1]]);P=Vh+d*mj+e*ss;naik.append(-np.percentile(P[:,1]-tinggi(P),14))
            dw=[ctx[0][3]*mj+ctx[0][4]*ss+np.array([0,float(np.median(naik)),0])][0];lapor.append((th[0][1],t,'maju cm',round(mj*100,1),'sisi',round(ss*100,1),'naik',round(float(np.median(naik))*100,1)))
            # kain di bawah tangan ditekan supaya tidak menutup jari
            f,X,Vh,d,e=ctx[0];P=Vh+dw;tr=cKDTree(P[:,[0,2]]);dd,ii=tr.query(X[:,[0,2]],k=6);hd=X[:,1]-(P[ii,1].min(1)-.004);q_=np.where((dd[:,0]<.016)&(hd>0)&(hd<.035)&(X[:,1]>.04)&(((X-(g.p(f,'tgn.'+t)+dw))@d)>.015)&(LB['L']<.3)&(LB['R']<.3),hd,0);TK.append((q_,bb))
            def tangan0(f,w,pw,Rh_,t=t):
                d_=pw-g.p(f,'tgn.'+t);R0=g.R(f,'tgn.'+t).copy();g.letak(f,'tgn.'+t,R0,pw)
                for j in jari:q=g.p(f,j+'.'+t);g.letak(f,j+'.'+t,g.R(f,j+'.'+t).copy(),q+d_)
            for q,w in bb:
                for f,k in zip(q,w):
                    if k>1e-4:lengan_ke(f,t,sx,k,dw,None,BAHU[t],tangan0)
    # ---------- 5. tangan sujud lelaki ----------
    # tapak tangan ke belakang hingga sejajar bahu dan jauh sedikit dari muka, jari lurus ke arah kiblat; siku kekal mengepak
    if not p:
        for s_,h in(('sujud','sujud'),('sujud','sujud2'),('bangun','sujud'),('awal','sujud'),('turunB','sujud')):
            a,n=seg[s_]['m'],seg[s_]['n'];h0,h1=seg[s_]['h'][h]
            for t,sx in(('L',1),('R',-1)):
                rendah_=lambda f:g.p(f,'tgn.'+t)[1]<.075
                c0,c1=h0,h1  # tempoh tapak tangan menyentuh lantai
                while c0>a and rendah_(c0-1):c0-=1
                while c1<a+n-1 and rendah_(c1+1):c1+=1
                fm_=(h0+h1)//2;pw0=g.p(fm_,'tgn.'+t);fd=g.p(fm_,'j33.'+t)-g.p(fm_,'j31.'+t);sd=np.arctan2(fd[0],fd[2]);dw=np.array([sx*.305,pw0[1],g.p(fm_,'sp3')[2]+.082])-pw0;Qy=Ro.from_rotvec([0,sx*.03-sd,0]).as_matrix()
                lapor.append((s_,h,t,'sentuh',c0,h0,h1,c1,'alih cm',(dw*100).round(1).tolist(),'pusing',round(float(np.degrees(sx*.03-sd)))))
                def tangan5(f,w,pw,Rh_,t=t):
                    o_=g.p(f,'tgn.'+t);Q=Rh_@g.R(f,'tgn.'+t).T;J_=[(j,g.R(f,j+'.'+t).copy(),g.p(f,j+'.'+t)) for j in jari];g.letak(f,'tgn.'+t,Rh_,pw)
                    for j,R_,q in J_:g.letak(f,j+'.'+t,Q@R_,pw+Q@(q-o_))
                for f in range(max(a,c0-22),min(a+n,c1+23)):
                    w=1. if c0<=f<=c1 else float(lembut((f-(c0-22))/22)) if f<c0 else float(1-lembut((f-c1)/22))
                    if w>1e-4:lengan_ke(f,t,sx,w,dw,Qy@g.R(f,'tgn.'+t),BAHU[t],tangan5)
    q=tekan.copy()
    for _ in range(14):q=np.maximum(tekan,.5*q+.5*(B@q))
    q[atas]=0
    for f,w in zip(fr,wr):D[f,:,2]-=q*w**2.2
    for q0_,bb in TK:
        q=q0_.copy()
        for _ in range(5):q=np.maximum(q0_,.5*q+.5*(B@q))
        for fs_,ws_ in bb:
            for f,w in zip(fs_,ws_):
                if w>1e-3:D[f,:,1]-=q*w**2.2
    # ---------- 4. kain menutup kaki semasa duduk ----------
    # kulit kaki yang menembusi kain (bukan yang keluar dari kelepet) dilitupi: kain ditolak keluar mengikut arah permukaannya
    def nrm(X):
        n_=np.cross(X[kf[:,1]]-X[kf[:,0]],X[kf[:,2]]-X[kf[:,0]]);N=np.zeros_like(X)
        for k in range(3):np.add.at(N,kf[:,k],n_)
        return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    kaki=np.isin(bi[:,0],[g.i[x+'.'+t] for x in('kaki','jarik','ll') for t in'LR']);kiri=np.isin(bi[:,0],[g.i['kaki.L'],g.i['jarik.L']])
    from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
    def jarak(X,a_,d_):  # jarak ke kain sepanjang sinar (1e9 jika tiada)
        sc=rs.EmbreeScene();TriangleMesh(sc,X[kf].astype(np.float32));r=sc.run(a_.astype(np.float32),d_.astype(np.float32),output=1);return np.where(r['primID']>=0,r['tfar'],1e9)
    for no,(bb,th) in enumerate(KUM):
        f=(HU(*th[0],0)+HU(*th[0],1))//2;X0_=kain(f)+D[f];S=kulit(f);S=S[kaki&(~kiri if no==2 else True)];S=S[S[:,1]>.035];U_=np.zeros((nk,3));awal_=None
        for _ in range(12):
            X=X0_+U_;N=nrm(X);H=N*[1,.35,1];H/=np.maximum(np.linalg.norm(H,axis=1,keepdims=True),1e-9)
            luar=(jarak(X,X+H*.004,H)>.35)&(X[:,1]>.02)&(np.linalg.norm(N*[1,0,1],axis=1)>.35);L_=np.where(luar)[0]  # lapisan kain paling luar
            tr=cKDTree(X[L_]);dd,ii=tr.query(S,k=6);c_=L_[np.minimum(ii,len(L_)-1)];r=S[:,None]-X[c_];k_=np.einsum('nkj,nkj->nk',r,H[c_]);tepi=np.linalg.norm(r-k_[...,None]*H[c_],axis=2)
            bebas=(jarak(X,S+H[c_[:,0]]*.002,H[c_[:,0]])>.35)  # kulit yang betul-betul kelihatan dari luar
            dl=np.where((tepi<.025)&(k_>-.004)&(k_<.075)&bebas[:,None],k_+.016,0)
            if awal_ is None:awal_=((dl>.016).any(1).sum(),dl.max())
            if dl.max()<.0125:break
            t_=np.zeros(nk);np.maximum.at(t_,c_.ravel(),dl.ravel());h_=t_.copy()
            for _2 in range(7):h_=np.maximum(t_,.45*h_+.55*(B@h_))
            U_+=H*(np.minimum(h_,.03)*(~atas|(t_>0)|(h_>.004)))[:,None]
        U_[:,1]=np.maximum(U_[:,1],.003-X0_[:,1]);n_=np.linalg.norm(U_,axis=1);U_*=np.minimum(1,.095/np.maximum(n_,1e-9))[:,None]
        lapor.append((th[0][1],'kaki tembus kain: titik',int(awal_[0]),'maks cm',round(float(awal_[1])*100,1),'-> titik',int((dl>.016).any(1).sum()),'maks cm',round(float(dl.max())*100,1),'alih kain cm',round(float(n_.max())*100,1),'vertex',int((n_>.003).sum())))
        for fs_,ws_ in bb:
            for f,w in zip(fs_,ws_):
                if w>1e-3:D[f]+=U_*w**1.6
    # jadikan komponen tambahan kain
    ub=np.array(sorted(ubah));Y=D[ub].reshape(len(ub),-1);U,sv,Vt=np.linalg.svd(Y@Y.T);n=1
    while n<30 and np.sqrt(sv[n:].sum()/(len(ub)*nk))>.0003:n+=1
    c=U[:,:n]*1.;bs=(c.T@Y);sk=np.linalg.norm(c.T@Y,axis=1,keepdims=True)*0+np.abs(bs).max(1,keepdims=True);bs=bs/sk;c=c*sk.T
    ral=np.linalg.norm((c@bs-Y).reshape(-1,3),axis=1);print('pembetulan: komponen',n,'ralat mm purata',(ral.mean()*1e3).round(2),'maks',(ral.max()*1e3).round(1),'\n '+'\n '.join(map(str,lapor)))
    Ce=np.zeros((F,n),np.float32);Ce[ub]=c;return np.c_[C,Ce].astype(np.float32),np.r_[A,bs.astype(np.float32)],mu,g.M
