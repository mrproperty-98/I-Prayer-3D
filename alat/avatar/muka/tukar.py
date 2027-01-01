"""Muka arca baharu untuk GLB sedia ada: padankan kepala arca pada tulang kepala asal, kira pemberat, AO dan normal."""
import fast_simplification as fs
from pasang import *
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def ao(V,N,Fo,Vo,n=72,maks=.09):
    sc=rs.EmbreeScene();TriangleMesh(sc,Vo.astype('f4')[Fo]);h=np.arange(n);z=1-(h+.5)/n;r=np.sqrt(z);p=h*2.399963;D=np.c_[r*np.cos(p),r*np.sin(p),np.sqrt(1-z)]
    up=np.where(np.abs(N[:,1:2])<.9,[[0,1,0]],[[1,0,0]]);t=np.cross(up,N);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(N,t);d=(D[None,:,0,None]*t[:,None]+D[None,:,1,None]*b[:,None]+D[None,:,2,None]*N[:,None]).reshape(-1,3)
    q=np.repeat(V+N*.0012,n,0);x=np.asarray(sc.run(q.astype('f4'),d.astype('f4'),query='DISTANCE'));x=np.clip(np.where(x<0,maks,x)/maks,0,1);return np.sqrt(x).reshape(-1,n).mean(1)
def buat(m,seg):
    w=m=='wanita'
    X=bentuk(asian_female_young=.6,caucasian_female_young=.4,universal_female_young_averagemuscle_averageweight=1) if w else bentuk(asian_male_young=.5,caucasian_male_young=.5,universal_male_young_averagemuscle_averageweight=1)
    e=X[np.unique([f for g,f in Fq if g=='helper-l-eye'])].mean(0);g=X[np.unique([f for g,f in Fq if g=='helper-upper-teeth'])]
    v,Q,A=muka(X,(e[0]+.045,e[1]+.02,.275,.185,.03),(0,g[:,1].min()-.005+(.01 if w else 0),.44,.20 if w else .225));F=tri(Q)
    o,N,ib,W=lama(m);K=o['Kulit0'];hk=(K['J'][:,0]==N.index('Head'))&(K['W'][:,0]>.99);L=K['R'][hk];H=W['Head'];yt=v[:,1].max()
    # padanan: skala+anjakan (tiada putaran melainkan condong depan) pada tengkorak dan telinga, bukan pada muka
    Nv=normal(v,F);tk=(v[:,1]>yt-1.35)|((np.abs(v[:,0])>.8)&(v[:,1]>yt-1.9));
    if w:tk=(v[:,1]>yt-1.05)&(Nv[:,2]>.1)
    src=v[tk];k=(L[:,1].max()-L[:,1].min())/2.35;T=lambda p:p*k+t;R=np.eye(3);t=np.array([0,L[:,1].max()-yt*k,L[:,2].max()-k*v[v[:,1]>yt-1.,2].max()])
    tr=cKDTree(L);P=src*k+t
    for i in range(60):
        dd,j=tr.query(P);ok=dd<np.quantile(dd,.85);kk,RR,tt=umeyama(src[ok],L[j[ok]]);
        ax=np.arctan2(RR[2,1],RR[1,1]);RR=np.array([[1,0,0],[0,np.cos(ax),-np.sin(ax)],[0,np.sin(ax),np.cos(ax)]]);tt=L[j[ok]].mean(0)-kk*RR@src[ok].mean(0);tt[0]=0;P=kk*src@RR.T+tt
    print(m,'skala',round(kk,4),'condong',round(np.degrees(ax),1),'jarak median mm',round(float(np.median(dd))*1000,2))
    V=kk*v@RR.T+tt
    # tengkorak ikut kepala asal supaya rambut, songkok dan telekung kekal muat; muka bebas
    y=V[:,1];z=V[:,2];
    use=(y>W['Neck'][1]-.045)&((np.abs(V[:,0])<.088)|(y>H[1]))
    if w:use=(z>H[2]+.012)&(y>H[1]-.06)&(np.abs(V[:,0])<.066)
    Fd=F;n0=muka.Q0.max()+1
    if not w: # leher tidak melebihi leher asal, supaya muat dalam kolar
        import trimesh
        nk=(K['W'][:,0]<.995)|(K['J'][:,0]!=N.index('Head'));nk&=np.isin(K['J'][:,0],[N.index('Head'),N.index('Neck'),N.index('UpperChest')])&(np.abs(K['R'][:,0])<.07);sc=rs.EmbreeScene();TriangleMesh(sc,K['R'].astype('f4')[K['F'][nk[K['F']].all(1)]])
        y=V[:,1];cz=np.interp(y,[W['Neck'][1],W['Head'][1]],[W['Neck'][2],W['Head'][2]-.015]);dx=np.c_[V[:,0],0*y,V[:,2]-cz];rr=np.linalg.norm(dx,axis=1);dx/=rr[:,None]
        r0=np.asarray(sc.run(np.c_[0*y,y,cz].astype('f4'),dx.astype('f4'),query='DISTANCE'));r0=np.where((r0<0)|(r0>.2),np.nan,r0);low=y<1.45;print('leher',np.isfinite(r0[low]).mean().round(2),np.nanmedian(r0[low]).round(3),np.median(rr[low]).round(3))
        rr2=np.where(np.isfinite(r0),np.minimum(rr,r0),np.minimum(rr,np.nanmedian(r0[low])));b=S(1.455,1.415,y)*(1-S(.075,.095,V[:,2]));rb=rr+(rr2-rr)*b;V=np.c_[dx[:,0]*rb,y,cz+dx[:,2]*rb]
    Nd=normal(V,Fd);Fb=tri(muka.Q0);Fb=Fb[use[Fb].all(1)];a=np.ones(len(V));a[:n0]=ao(V[:n0],Nd[:n0],Fd,V)
    # buang segi tiga yang tersembunyi atau terlalu kecil (sisa rongga mata dan mulut)
    c0=V[Fb];ar=np.linalg.norm(np.cross(c0[:,1]-c0[:,0],c0[:,2]-c0[:,0]),axis=1)/2;print('kecil',(ar<1e-8).sum(),'daripada',len(Fb))
    vs,fs_=V[:n0],Fb;us=np.unique(fs_);mp=np.full(n0,-1);mp[us]=np.arange(len(us));vs,fs_,jn,aa=vs[us],mp[fs_],Nd[us],a[us]
    d=W['Head']-W['Neck'];s=((vs-W['Neck'])@d)/(d@d);jaw=S(.030,.058,vs[:,2]-(W['Neck'][2]+.035)+(vs[:,1]-H[1])*.35)
    h=np.maximum(S(.30,1.0,s),jaw);c=S(.05,-.45,s)*(1-h) if 0 else (1-S(-.45,.05,s))*(1-h);ne=1-h-c;J=np.tile([N.index('Head'),N.index('Neck'),N.index('UpperChest'),0],(len(vs),1));WW=np.c_[h,ne,c,0*h]
    if w:WW=np.c_[np.ones(len(vs)),np.zeros((len(vs),3))]
    buang=np.isin(K['J'][:,0],[N.index('Head'),N.index('Neck'),N.index('UpperChest')]);Fk=K['F'][~buang[K['F']].any(1)]
    print('segi tiga',len(fs_),'vertex',len(vs),'AO',aa.min().round(2),aa.mean().round(2),'kulit tinggal',len(Fk),'/',len(K['F']),vs.min(0).round(3),vs.max(0).round(3))
    serb={}
    b=lambda x,t:base64.b64encode(np.ascontiguousarray(x,t).tobytes()).decode()
    if not w:
        from serban import serban
        sv,sn,sf,sa,sw=serban(H);serb={'serban':dict(P=b(sv,'f4'),N=b(sn,'f4'),C=b(sa,'f4'),J=b(np.tile([N.index('Head'),N.index('Neck'),N.index('UpperChest'),0],(len(sv),1)),'u2'),W=b(np.c_[sw,0*sw[:,0]],'f4'),F=b(sf,'u4'))};print('serban',len(sf))
    json.dump(dict(P=b(vs,'f4'),N=b(jn,'f4'),C=b(aa,'f4'),J=b(J,'u2'),W=b(WW,'f4'),F=b(fs_,'u4'),K=b(Fk,'u4'),**serb,rehat={n:W[n].tolist() for n in N}),open(f'{m}-muka.json','w'))
    return [render(vs,fs_,q,pusat=[0,H[1]+.03,H[2]+.02],lebar=.36,px=400) for q in(0,40,90)]
if __name__=='__main__':jajar(buat('lelaki',9500)+buat('wanita',6000),'baru.png')
