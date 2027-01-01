"""Arca muka: kepala anatomi (MakeHuman, CC0) tanpa mata, kening dan mulut. Lubang mata dan mulut ditutup dengan permukaan licin (biharmonik)."""
import numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl
from kepala import *
def bahagi(V,Q,n=1): # Catmull-Clark
    for _ in range(n):
        N=len(V);e=np.sort(np.concatenate([Q[:,[i,(i+1)%4]] for i in range(4)]),1);eu,inv=np.unique(e,axis=0,return_inverse=True);inv=inv.ravel();E=len(eu);f=V[Q].mean(1);nf=len(Q);fi=np.tile(np.arange(nf),4)
        cnt=np.bincount(inv,minlength=E);S=np.zeros((E,3));np.add.at(S,inv,f[fi]);mid=V[eu].mean(1);tepi=cnt==1;ep=np.where(tepi[:,None],mid,(V[eu].sum(1)+S)/4)
        val=np.zeros(N);Fs=np.zeros((N,3));np.add.at(Fs,Q.ravel(),np.repeat(f,4,0));nq=np.bincount(Q.ravel(),minlength=N);Rs=np.zeros((N,3));ne=np.zeros(N)
        for k in(0,1):np.add.at(Rs,eu[:,k],mid);np.add.at(ne,eu[:,k],1)
        n_=np.maximum(nq,1)[:,None];P=(Fs/n_+2*Rs/np.maximum(ne,1)[:,None]+(n_-3)*V)/n_
        b=np.zeros(N,bool);b[eu[tepi].ravel()]=1;Bs=np.zeros((N,3));
        for k in(0,1):np.add.at(Bs,eu[tepi][:,k],V[eu[tepi][:,1-k]])
        P[b]=.75*V[b]+.125*Bs[b];P[nq==0]=V[nq==0]
        ei=inv.reshape(4,nf)+N;fc=np.arange(nf)+N+E
        Q=np.concatenate([np.stack([Q[:,i],ei[i],fc,ei[(i+3)%4]],1) for i in range(4)]);V=np.concatenate([P,ep,f])
    return V,Q
def padat(V,F):
    u=np.unique(F);m=np.full(len(V),-1);m[u]=np.arange(len(u));return V[u],m[F],u
def sempadan(F): # gelung tepi terbuka
    k=F.shape[1];e=np.concatenate([F[:,[i,(i+1)%k]] for i in range(k)]);s=set(map(tuple,e.tolist()));nx={a:b for a,b in s if (b,a) not in s};L=[]
    while nx:
        a,b=nx.popitem();g=[a]
        while b!=a and b in nx:g.append(b);b=nx.pop(b)
        L.append(g)
    return L
def laplace(V,F,kot=False):
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);n=len(V);w=1/np.maximum(np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1),1e-4) if kot else np.ones(len(e))
    A=sp.coo_matrix((w,(e[:,0],e[:,1])),(n,n)).tocsr();A=A.maximum(A.T);return sp.diags(np.asarray(A.sum(1)).ravel())-A
def tri(Q):return np.r_[Q[:,[0,1,2]],Q[:,[0,2,3]]]
def luar(V,F): # vertex yang nampak dari luar
    N=normal(V,F);sc=rs.EmbreeScene();TriangleMesh(sc,V.astype('f4')[F]);ok=np.zeros(len(V),bool)
    for a in np.radians([-70,-40,-15,0,15,40,70]):
        for e in np.radians([-35,-10,10,35]):
            d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],'f4');h=sc.run((V+N*.004+d*.002).astype('f4'),np.tile(d,(len(V),1)).astype('f4'),query='OCCLUDED');ok|=(np.asarray(h)<0)&(N@d>0)
    return ok
def jiran(F,n):
    k=F.shape[1];e=np.concatenate([F[:,[i,(i+1)%k]] for i in range(k)]);A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A=A+A.T;A.data[:]=1;return A
def kawasan(V,A,out,dalam): # isi dari dalam bentuk; berhenti di permukaan luar
    boleh=~(out&~dalam);_,lab=sp.csgraph.connected_components(A[boleh][:,boleh]);ix=np.where(boleh)[0];benih=np.where(out[ix]&dalam[ix])[0];c=np.bincount(lab[benih]).argmax();return ix[lab==c]
def licin(V,A,R,tarik=0): # biharmonik dengan sempadan tetap
    n=len(V);L=sp.diags(np.asarray(A.sum(1)).ravel())-A;Dg=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1));L=Dg@L;B=(L.T@L).tocsr();b=np.zeros(n,bool);b[R]=1
    X=V.copy();K=B[b][:,b]+sp.eye(b.sum())*1e-9;X[b]=sl.spsolve(K.tocsc(),-(B[b][:,~b]@V[~b]));return X
def muka(X,mata,mulut,lep=1,lebih=2.9):
    yt=X[body.ravel(),1].max();q=X[:,1]>yt-lebih;Q=body[q[body].all(1)];v,Q,_=padat(X,Q);v,Q=bahagi(v,Q,lep);F=tri(Q);A=jiran(Q,len(v));out=luar(v,F);x,y=v[:,0],v[:,1]
    for s in(1,-1):
        cx,cy,rx,ry,c=mata;dx=(x*s-cx);dy=y-cy-c*dx;v=licin(v,A,kawasan(v,A,out,(dx/rx)**2+(dy/ry)**2<1))
    cx,cy,rx,ry=mulut;m=((np.abs(x)/rx)**2.4+np.abs((y-cy)/ry)**2.4<1);v=licin(v,A,kawasan(v,A,out,m));return v,Q,A
from scipy.interpolate import RBFInterpolator
def tampal(V,A,out,dalam,contoh): # letak vertex kawasan pada satah (harmonik), kemudian z daripada plat nipis melalui permukaan sekeliling
    R=kawasan(V,A,out,dalam);b=np.zeros(len(V),bool);b[R]=1;D=np.asarray(A.sum(1)).ravel();L=(sp.diags(D)-A).tocsr();K=L[b][:,b].tocsc();X=V.copy();lu=sl.splu(K)
    for k in(0,1):X[b,k]=lu.solve(-(L[b][:,~b]@V[~b,k]))
    s=np.where(out&contoh&~b)[0];s=s[np.random.default_rng(1).permutation(len(s))[:900]];X[b,2]=RBFInterpolator(V[s,:2],V[s,2],kernel='thin_plate_spline',smoothing=1e-4)(X[b,:2]);return X,R
def muka(X,mata,mulut,lep=1,lebih=2.9):
    yt=X[body.ravel(),1].max();q=X[:,1]>yt-lebih;Q=body[q[body].all(1)];v,Q,_=padat(X,Q);muka.Q0=Q;v,Q=bahagi(v,Q,lep);F=tri(Q);A=jiran(Q,len(v));out=luar(v,F);N=normal(v,F);x,y,z=v.T.copy();RR=[]
    mk=lambda cx,cy,rx,ry,c,s:(np.abs((x*s-cx)/rx)**2.6+np.abs((y-cy-c*(x*s-cx))/ry)**2.6)
    for s in(1,-1):
        cx,cy,rx,ry,c=mata;r=mk(cx,cy,rx,ry,c,s);R0=kawasan(v,A,out,r<1);h=np.zeros(len(v));h[R0]=1
        for _ in range(2):h=np.maximum(h,A@h>0) # jangan ambil contoh terlalu dekat dengan kelopak
        v,R=tampal(v,A,out,r<1,(r<9)&(N[:,2]>.35)&(x*s>.10)&(x*s<cx+rx*1.45)&(h==0));RR.append(R)
    cx,cy,rx,ry=mulut;r=mk(cx,cy,rx,ry,0,1);v,R=tampal(v,A,out,r<1,(r<9)&(N[:,2]>.35)&(np.abs(x)<rx*1.4)&(y<cy+ry+np.where(np.abs(x)<.3,.025,.25))&(y>cy-ry*1.9));RR.append(R)
    P=sp.diags(1/np.asarray(A.sum(1)).ravel())@A;w=np.zeros(len(v));w[np.concatenate(RR)]=1
    for _ in range(5):w=np.maximum(w,P@w)
    w=(P@(P@w))*(v[:,2]>.2);w[(np.abs(v[:,0])<.26)&(v[:,1]>mulut[1]+mulut[3]+.01)&(v[:,1]<mata[1]-.12)]*=.15
    for _ in range(14):v=v+(P@v-v)*(.5*w)[:,None]
    g=np.exp(-(v[:,0]/.20)**4-((v[:,1]-mata[1]-.10)/.20)**4)*(v[:,2]>.3)
    for _ in range(45):v=v+(P@v-v)*(.55*g)[:,None]
    # lubang hidung: tutup dengan lekuk cetek sahaja, supaya kekal bentuk cuping tetapi tidak nampak seperti mulut
    hy,hb=mata[1]-.18,mulut[1]+mulut[3]*.55;N=normal(v,F);sc=rs.EmbreeScene();TriangleMesh(sc,v.astype('f4')[F]);nampak=np.zeros(len(v))
    D=[(a,e) for a in(-50,-25,0,25,50) for e in(-80,-60,-40,-20,0)]
    for a,e in D:
        a,e=np.radians(a),np.radians(e);d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);nampak+=(np.asarray(sc.run((v+N*.003).astype('f4'),np.tile(d,(len(v),1)).astype('f4'),query='OCCLUDED'))<0)&(N@d>0)
    dk=(np.abs(v[:,0])<.24)&(v[:,1]<hy)&(v[:,1]>hb)&(v[:,2]>.55);R=dk&(nampak<9);
    R=R.astype(float)
    for _ in range(3):R=np.maximum(R,(A@R>1.5)*1.)
    R=np.where((R>0)&dk)[0];print('lubang hidung',len(R));v=licin(v,A,R)
    g=dk*(v[:,1]<hy-.10)*1.;g[(np.abs(v[:,0])<.25)&(v[:,1]<mulut[1]+mulut[3]+.03)&(v[:,1]>mulut[1])&(v[:,2]>.5)]=1
    for _ in range(4):g=P@g
    for _ in range(25):v=v+(P@v-v)*(.5*g)[:,None]
    return v,Q,A
