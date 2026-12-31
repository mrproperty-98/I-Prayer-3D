"""Bina GLB avatar (rangka humanoid, kain bergerak, tekstur) daripada fail avatar I Prayer.
Guna: python3 bina_glb.py <avatar.json> <l|p> <keluar.glb>"""
import sys,os,io,subprocess,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sumber import *;from klip import KLIP;import tekstur
from embreex import rtcore_scene as rs;from embreex.mesh_construction import TriangleMesh
fail,jan,keluar=sys.argv[1:4];p=jan=='p'
from betul import betulkan
m,o=baca(fail);C,A,mu,M=betulkan(m,o,p);T=m['tulang'];nF=m['fr'];S=m['sendi']
# asas kain dikira semula hanya untuk bingkai yang dipakai: 56 komponen sudah cukup (ralat purata < 1.5 mm)
pakai=sorted({i for _,b in KLIP for i in bingkai(m,b)});K=56
_m=C[pakai].mean(0);_Q,_R=np.linalg.qr(A.T);_U,_s,_V=np.linalg.svd((C[pakai]-_m)@_R.T,full_matrices=False)
mu=(mu+_m@A).astype(np.float32);C,A=((C-_m)@_R.T@_V[:K].T).astype(np.float32),(_V[:K]@_Q.T).astype(np.float32)
kf=o['kf'].reshape(-1,3).astype(int);nk=m['nk'];nA=m['nAtas']
kain=lambda i:(C[i]@A+mu).reshape(-1,3)
# ---------- rangka ----------
s0={NAMA[t]:np.array(S[t],float) for t in T};W={}
for i,t in enumerate(T):
    J=M[:,i].copy();J[:,:3,3]=np.einsum('fij,j->fi',J[:,:3,:3],s0[NAMA[t]])+J[:,:3,3];W[NAMA[t]]=J
def putar(a,b):  # putaran terkecil a->b
    a=a/np.linalg.norm(a,axis=-1,keepdims=True);b=b/np.linalg.norm(b,axis=-1,keepdims=True);v=np.cross(a,b);c=(a*b).sum(-1)[...,None,None]
    X=np.zeros(v.shape[:-1]+(3,3));X[...,0,1]=-v[...,2];X[...,0,2]=v[...,1];X[...,1,0]=v[...,2];X[...,1,2]=-v[...,0];X[...,2,0]=-v[...,1];X[...,2,1]=v[...,0]
    return np.eye(3)+X+X@X/np.maximum(1+c,1e-6)
from scipy.optimize import least_squares
for S_ in('Left','Right'):
    sx=1 if S_=='Left' else -1
    U=W['UpperChest'];e=np.einsum('fji,fj->fi',U[:,:3,:3],W[S_+'LowerArm'][:,:3,3]-U[:,:3,3])
    g=s0['Neck']-s0['UpperChest']+np.array([sx*.17,-.03,0]);L0=.29
    r=least_squares(lambda x:np.r_[np.linalg.norm(e-x[:3],axis=1)-x[3],(x[:3]-g)*8,(x[3]-L0)*8],np.r_[g,L0]);sh=r.x[:3]
    s0[S_+'UpperArm']=s0['UpperChest']+sh;J=U.copy();J[:,:3,3]=np.einsum('fij,j->fi',U[:,:3,:3],sh)+U[:,:3,3]
    Rl=W[S_+'LowerArm'][:,:3,:3];d0=s0[S_+'LowerArm']-s0[S_+'UpperArm'];d=W[S_+'LowerArm'][:,:3,3]-J[:,:3,3]
    J[:,:3,:3]=putar(Rl@d0,d)@Rl;W[S_+'UpperArm']=J
    # paha: pusat pinggul yang tepat, menghala ke lutut
    H=W['Hips'];hp=np.einsum('fij,j->fi',H[:,:3,:3],s0[S_+'UpperLeg']-s0['Hips'])+H[:,:3,3];J=W[S_+'UpperLeg'].copy();rosak=np.linalg.norm(J[:,:3,3]-hp,axis=1)>.015
    d=W[S_+'LowerLeg'][:,:3,3]-hp;Ru=J[:,:3,:3];q=putar(Ru@(s0[S_+'LowerLeg']-s0[S_+'UpperLeg']),d)@Ru;J[rosak,:3,:3]=q[rosak];J[rosak,:3,3]=hp[rosak];W[S_+'UpperLeg']=J
W['Akar']=np.tile(np.eye(4),(nF,1,1));s0['Akar']=np.zeros(3)
URUT=['Akar']
while len(URUT)<len(W):URUT+=[n for n in W if n not in URUT and INDUK.get(n) in URUT]
IX={n:i for i,n in enumerate(URUT)}
def kuat(R):
    from scipy.spatial.transform import Rotation as Ro
    q=Ro.from_matrix(R).as_quat();
    for i in range(1,len(q)):
        if (q[i]*q[i-1]).sum()<0:q[i]=-q[i]
    return q.astype(np.float32)
LOK={}
for n in URUT[1:]:
    P=W[INDUK[n]];Rp=P[:,:3,:3];LOK[n]=(np.einsum('fji,fjk->fik',Rp,W[n][:,:3,:3]),np.einsum('fji,fj->fi',Rp,W[n][:,:3,3]-P[:,:3,3]))
# ---------- badan yang kelihatan + kepala ----------
bv=o['bv'].reshape(-1,3);bf=o['bf'].reshape(-1,3).astype(int);bi=o['bi'].reshape(-1,4);bw=o['bw'].reshape(-1,4)/255.;bk=o['bk']
sorok={T.index(t) for t in('pel','sp1','sp2','ul.L','ul.R')};berat=np.zeros(len(bv))
for k in range(4):berat+=bw[:,k]*np.isin(bi[:,k],list(sorok))
bf=bf[(berat[bf]<.5).any(1)]
# kulit badan yang sentiasa di bawah baju tidak perlu dilukis
dalam=(bv[:,1]>s0['LeftLowerLeg'][1]+.02)&(bv[:,1]<s0['Neck'][1]-.07)&(np.abs(bv[:,0])<.21);bf=bf[~dalam[bf].any(1)]
bahagian=[('badan',bv,bf,bi,bw,bk.astype(int))]
kp=T.index('kepala');lain=[]
for n in m['kep']:
    v=o['hv_'+n].reshape(-1,3);f=o['hf_'+n].reshape(-1,3).astype(int);j=np.zeros((len(v),4),int);j[:,0]=kp;w=np.zeros((len(v),4));w[:,0]=1
    if n=='songkok':v,f=tekstur.songkok(v);j=np.zeros((len(v),4),int);j[:,0]=kp;w=np.zeros((len(v),4));w[:,0]=1
    if n in('kepala','telinga'):bahagian.append((n,v,f,j,w,np.zeros(len(v),int)))
    else:lain.append((n,v,f,j,w))
V=np.concatenate([b[1] for b in bahagian]);of=np.cumsum([0]+[len(b[1]) for b in bahagian]);F=np.concatenate([b[2]+k for b,k in zip(bahagian,of)])
BI=np.concatenate([b[3] for b in bahagian]);BW=np.concatenate([b[4] for b in bahagian]);BK=np.concatenate([b[5] for b in bahagian])
kepala=np.arange(len(V))>=of[1]
if '--licin' in sys.argv or True:V=tekstur.licin_muka(V,F,kepala,s0,p)
if p:
    # manset: gelang luar sedikit pada lengan, dan sambungan sampai ke bahu supaya hujung lengan tidak kelihatan
    for S_ in('Left','Right'):
        Nt=normal(V,F)
        H=s0[S_+'Hand'];d=s0[S_+'LowerArm']-H;d=d/np.linalg.norm(d);r=V-H;t=r@d;q=(t>.016)&(np.linalg.norm(r-t[:,None]*d,axis=1)<.09)&~kepala
        V[q]+=Nt[q]*.0035
        E1=s0[S_+'LowerArm'];U1=s0[S_+'UpperArm'];pusat=[H+d*.035,H+(E1-H)*.4,H+(E1-H)*.8,E1,E1+(U1-E1)*.16];jj=[0,0,0,.5,.8];rad=[.029,.034,.038,.041,.040];n0_=len(V);nv=[];ni=[];nw=[]
        lw,up_=T.index('la.'+S_[0]),-1
        for c_,j_,r_ in zip(pusat,jj,rad):
            a_=np.cross(d,[0,1,0]);a_/=np.linalg.norm(a_);b_=np.cross(d,a_)
            for k in range(14):
                th=k/14*2*np.pi;nv.append(c_+a_*r_*np.cos(th)+b_*r_*np.sin(th));ni.append([T.index('lb.'+S_[0]) if j_==0 else lw,-1-(S_=='Right'),0,0]);nw.append([1-j_,j_,0,0])
        g=[]
        for i in range(4):
            for k in range(14):
                a0_=n0_+i*14+k;a1_=n0_+i*14+(k+1)%14;g+=[[a0_,a1_,a0_+14],[a1_,a1_+14,a0_+14]]
        V=np.r_[V,nv];F=np.r_[F,g];BI=np.r_[BI,ni];BW=np.r_[BW,nw];BK=np.r_[BK,np.full(len(nv),2)];kepala=np.r_[kepala,np.zeros(len(nv),bool)]
# kepala terlalu padat untuk telefon: kurangkan, bentuk kekal
import fast_simplification as fs
hk=kepala.copy();hk[of[2] if len(of)>3 else len(hk):]=False;hk[of[-1]:]=False;ih=np.where(hk)[0];fh=hk[F].all(1);mp=np.zeros(len(V),int);mp[ih]=np.arange(len(ih))
hv,hf=fs.simplify(V[ih].astype(np.float32),mp[F[fh]].astype(np.int32),target_reduction=.66)
ks=~hk;mp2=np.cumsum(ks)-1;Fl=mp2[F[~fh]];n0_=ks.sum();r_=ih[0]
V=np.r_[V[ks],hv];F=np.r_[Fl,hf+n0_];BI=np.r_[BI[ks],np.repeat(BI[r_:r_+1],len(hv),0)];BW=np.r_[BW[ks],np.repeat(BW[r_:r_+1],len(hv),0)];BK=np.r_[BK[ks],np.zeros(len(hv),int)];kepala=np.r_[kepala[ks],np.ones(len(hv),bool)]
if p:  # leher dan belakang kepala wanita sentiasa di bawah telekung
    lh=(V[:,1]>s0['Neck'][1]-.12)&(V[:,2]<s0['Head'][2]-.005);lh|=(~kepala)&(V[:,1]>s0['Neck'][1]-.12)&(np.abs(V[:,0])<.2);F=F[~lh[F].all(1)]
Nb=normal(V,F)
tgn=np.isin(BI[:,0],[i for i,t in enumerate(T) if t.startswith('tgn') or (t[0]=='j' and t[1].isdigit())])
td=tempfile.mkdtemp();sk=np.where(tgn[F].all(1),2.6,np.where(kepala[F].all(1),.75,1.))
X0=kain(24)
np.savez(td+'/a.npz',v_kulit=V,f_kulit=F,s_kulit=sk,sudut_kulit=66,v_kain=X0,f_kain=kf,sudut_kain=50)
subprocess.run([sys.executable,os.path.dirname(os.path.abspath(__file__))+'/uv.py',td+'/a.npz',td+'/b.npz'],check=True,stdout=subprocess.DEVNULL);u=np.load(td+'/b.npz')
def kimpal(f,uv,*per):  # pecah vertex di sempadan UV
    kunci=np.c_[f.reshape(-1,1),np.round(uv.reshape(-1,uv.shape[-1])*16384).astype(int)];_,i,b=np.unique(kunci,axis=0,return_index=True,return_inverse=True)
    return f.reshape(-1)[i],uv.reshape(-1,uv.shape[-1])[i],b.reshape(-1,3)
bu,buv,bF=kimpal(F,u['kulit'])
warna,kasar,nor=tekstur.kulit(V,Nb,F,u['kulit'],BK,s0,p,kepala,o['hv_rambut'].reshape(-1,3) if 'rambut' in m['kep'] else None)
# ---------- kain ----------
uvk=u['kain'];a=X0[kf];A3=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1).sum();q=uvk;A2=np.abs((q[:,1,0]-q[:,0,0])*(q[:,2,1]-q[:,0,1])-(q[:,1,1]-q[:,0,1])*(q[:,2,0]-q[:,0,0])).sum();uvk=uvk*np.sqrt(A3/A2)/.12  # 1 unit = 12 cm kain
uv0=o['uv'].reshape(-1,2).astype(np.float32)[kf]
bawah=np.arange(len(kf))>=nA
if p:uv0=uv0*np.array([1/.25,1/.36])
kuv=np.concatenate([uv0,uvk],-1);ku,kUV,kF=kimpal(kf,kuv)
# asas normal: penyelesaian kuasa dua terkecil dengan pekali yang sama
pil=np.array(pakai[::2]);Cs=C.std(0);hid=Cs>1e-9
def suai(Y):
    rata=Y.mean(0);Z=np.where(hid,C[pil]/np.where(hid,Cs,1),0);cm=Z.mean(0);Zc=Z-cm;G=Zc.T@Zc+np.eye(K)*2.;Bn=np.linalg.solve(G,Zc.T@(Y-rata));return (rata-cm@Bn).astype(np.float32),(Bn/np.where(hid,Cs,1)[:,None]*hid[:,None]).astype(np.float32),Zc@Bn+rata
NN=np.stack([normal(kain(i),kf) for i in pil]);n0,nB,_=suai(NN.reshape(len(pil),-1))
# bayang lipatan (AO) setiap bingkai
rng=np.random.default_rng(3);h=np.arange(56);z=1-(h+.5)/56;r=np.sqrt(z);ph=h*2.399963;Dk=np.c_[r*np.cos(ph),np.sqrt(1-r*r),r*np.sin(ph)]
bvh=np.c_[V,np.ones(len(V))]
def T4(S_,i):
    J=W[S_+'UpperArm'][i].copy();J[:3,3]-=J[:3,:3]@s0[S_+'UpperArm'];return J
def pose(i):
    q=np.zeros((len(V),3))
    Mi=np.concatenate([M[i],[T4('Right',i),T4('Left',i)]])
    for k in range(4):q+=BW[:,k,None]*np.einsum('nij,nj->ni',Mi[BI[:,k]],bvh)[:,:3]
    return q
def ao(scene,P,N,maks,lantai):
    up=np.where(np.abs(N[:,1:2])<.9,[[0,1,0]],[[1,0,0]]);t=np.cross(up,N);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(N,t)
    d=(Dk[None,:,0,None]*t[:,None]+Dk[None,:,1,None]*N[:,None]+Dk[None,:,2,None]*b[:,None]).reshape(-1,3).astype(np.float32);q=np.repeat(P+N*.004,len(Dk),0).astype(np.float32)
    x=scene.run(q,d,query='DISTANCE')
    if lantai:
        with np.errstate(divide='ignore',invalid='ignore'):l=np.where(d[:,1]<-1e-4,np.maximum(q[:,1],0)/-d[:,1],9)
        x=np.minimum(x,np.where(l<maks,l,maks))
    x=np.clip(np.where(x<0,maks,x)/maks,0,1);return np.sqrt(x).reshape(-1,len(Dk)).mean(1)
import scipy.sparse as sp
E_=np.concatenate([kf[:,[0,1]],kf[:,[1,2]],kf[:,[2,0]]]);G=sp.coo_matrix((np.ones(len(E_)),(E_[:,0],E_[:,1])),(nk,nk));G=((G+G.T)>0).astype(float);G=sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
gx,gz=np.meshgrid(np.linspace(-1,1,44),np.linspace(-.75,1.55,50));LP=np.c_[gx.ravel(),np.zeros(gx.size),gz.ravel()].astype(np.float32);LN=np.tile([0,1.,0],(len(LP),1))
AK=[];AL=[]
for c,i in enumerate(pil):
    X=kain(i);Bp=pose(i);sc=rs.EmbreeScene();sv=np.concatenate([X,Bp]).astype(np.float32);TriangleMesh(sc,sv[np.concatenate([kf,F+nk])])
    a=ao(sc,X,NN[c],.32,1);a=.46+.54*(.5*a+.5*(G@a));AK.append(a);AL.append(ao(sc,LP,LN,.55,0))
a0,aB,ap=suai(np.array(AK));print('AO kain',np.array(AK).min().round(2),np.array(AK).mean().round(2),'ralat',np.abs(ap-AK).mean().round(3))
l0,lB,lp=suai(np.array(AL));print('AO lantai',np.array(AL).min().round(2),'ralat',np.abs(lp-AL).mean().round(3))
nr=np.linalg.norm(n0.reshape(-1,3),axis=1)
# ---------- tulis GLB ----------
buf=bytearray();BV=[];AC=[];ND=[];MS=[];MT=[];TX=[];IM=[];AN=[]
def bv_(b,t=None):
    while len(buf)%4:buf.append(0)
    BV.append(dict(buffer=0,byteOffset=len(buf),byteLength=len(b),**({'target':t} if t else {})));buf.extend(b);return len(BV)-1
CT={np.dtype('f4'):5126,np.dtype('u4'):5125,np.dtype('u2'):5123,np.dtype('u1'):5121};JN={1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}
def ac(x,t=None,mm=0,norm=0):
    x=np.ascontiguousarray(x);k=1 if x.ndim==1 else x.shape[1];a=dict(bufferView=bv_(x.tobytes(),t),componentType=CT[x.dtype],count=len(x),type=JN[k])
    if mm:a.update(min=np.atleast_1d(x.min(0)).tolist(),max=np.atleast_1d(x.max(0)).tolist())
    if norm:a['normalized']=True
    AC.append(a);return len(AC)-1
def tex(img,kualiti=None):
    b=io.BytesIO();img.save(b,'PNG');IM.append(dict(bufferView=bv_(b.getvalue()),mimeType='image/png'));TX.append(dict(source=len(IM)-1,sampler=kualiti or 0));return len(TX)-1
f4=lambda x:np.asarray(x,np.float32)
IBM=np.tile(np.eye(4,dtype=np.float32),(len(URUT),1,1))
for n,i in IX.items():IBM[i,3,:3]=-s0[n]
ND.append(dict(name='Avatar',children=[]))
for n in URUT:
    d=dict(name=n,translation=(s0[n]-s0[INDUK[n]] if n in INDUK else s0[n]).tolist());ND.append(d)
for n in URUT[1:]:ND[1+IX[INDUK[n]]].setdefault('children',[]).append(1+IX[n])
ND[0]['children'].append(1)
SK=[dict(joints=[1+i for i in range(len(URUT))],inverseBindMatrices=ac(IBM.reshape(-1,16)),skeleton=1)]
peta=np.array([IX[NAMA[t]] for t in T]+[IX['RightUpperArm'],IX['LeftUpperArm']])  # -1 kiri, -2 kanan
def bahan(nama,**k):MT.append(dict(name=nama,**k));return len(MT)-1
def mesh(nama,at,idx,mat,skin=1):
    prim=dict(attributes=at,indices=ac(idx.astype(np.uint32).reshape(-1),34963),material=mat);MS.append(dict(name=nama,primitives=[prim]));ND.append(dict(name=nama,mesh=len(MS)-1,**({'skin':0} if skin else {})));ND[0]['children'].append(len(ND)-1);return MS[-1]
def sendi(b,w):return dict(JOINTS_0=ac(peta[b].astype(np.uint16),34962),WEIGHTS_0=ac(f4(w/w.sum(1,keepdims=True)),34962))
mk=bahan('Kulit',pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex(warna)),metallicRoughnessTexture=dict(index=tex(kasar)),metallicFactor=0,roughnessFactor=1),normalTexture=dict(index=tex(nor),scale=1))
mesh('Kulit',dict(POSITION=ac(f4(V[bu]),34962,1),NORMAL=ac(f4(Nb[bu]),34962),TEXCOORD_0=ac(f4(np.c_[buv[:,0],1-buv[:,1]]),34962),**sendi(BI[bu],BW[bu])),bF,mk)
for n,v,f,j,w in lain:
    mt=bahan('Songkok' if n=='songkok' else 'Rambut',doubleSided=True,pbrMetallicRoughness=dict(baseColorFactor=[.011,.010,.012,1] if n=='songkok' else [.018,.013,.010,1],metallicFactor=0,roughnessFactor=.9 if n=='songkok' else .55),**(dict(extensions=dict(KHR_materials_sheen=dict(sheenColorFactor=[.085,.08,.11],sheenRoughnessFactor=.42))) if n=='songkok' else {}))
    mesh(n.capitalize(),dict(POSITION=ac(f4(v),34962,1),NORMAL=ac(f4(normal(v,f)),34962),**sendi(j,w)),f,mt)
tk=tekstur.kain(p);te=tex(tekstur.tenunan())
nt=dict(index=te,texCoord=1,scale=.55)
mka=bahan('KainAtas',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=tex(tk[0],1)),metallicFactor=0,roughnessFactor=.88),normalTexture=nt)
mkb=bahan('KainBawah',doubleSided=True,pbrMetallicRoughness=dict(**(dict(baseColorTexture=dict(index=len(TX)-1)) if p else dict(baseColorFactor=[.83,.825,.90,1])),metallicFactor=0,roughnessFactor=.88),normalTexture=nt)
anjak=np.zeros(nk);anjak[np.unique(kf[:nA])]=.004;anjak*=np.clip((s0['Neck'][1]-.12-X0[:,1])/.1,0,1)
wmax=np.abs(C[pakai]).max(0);wmax[wmax<1e-9]=1
P0=mu.reshape(-1,3)+n0.reshape(-1,3)*anjak[:,None];AT=A.reshape(K,-1,3)+nB.reshape(K,-1,3)*anjak[None,:,None]
dg=lambda a:np.repeat(a[:,None],3,1)
warna0=np.c_[dg(np.clip(a0,0,None))]
kl0=dict(POSITION=ac(f4(P0[ku]),34962,1),NORMAL=ac(f4(n0.reshape(-1,3)[ku]),34962),TEXCOORD_0=ac(f4(np.c_[kUV[:,0],1-kUV[:,1]]),34962),TEXCOORD_1=ac(f4(kUV[:,2:]),34962),COLOR_0=ac(f4(warna0[ku]),34962))
# bulatkan anjakan halus (0.4 mm / 0.9 darjah) supaya fail kecil; komponen utama kekal tepat
bul=lambda x,k,l:x if k<12 else np.round(x/l)*l
sas=[dict(POSITION=ac(f4(bul(AT[k]*wmax[k],k,.0004)[ku]),34962,1),NORMAL=ac(f4(bul(nB[k].reshape(-1,3)*wmax[k],k,2/127)[ku]),34962),COLOR_0=ac(f4(dg(bul(aB[k]*wmax[k],k,4/255))[ku]),34962)) for k in range(K)]
pr=[dict(attributes=kl0,targets=sas,material=mt,indices=ac(kF[g].astype(np.uint32).reshape(-1),34963)) for g,mt in((~bawah,mka),(bawah,mkb))]
w0=(C[24]/wmax).astype(float).tolist();MS.append(dict(name='Pakaian',primitives=pr,weights=w0,extras=dict(puncak=[round(float(np.linalg.norm(AT[k],axis=1).max()*wmax[k]),5) for k in range(K)])));ND.append(dict(name='Pakaian',mesh=len(MS)-1));ND[0]['children'].append(len(ND)-1);nKain=len(ND)-1
# bayang sentuhan pada lantai
q=np.arange(50*44).reshape(50,44);Lf=np.concatenate([np.stack([q[:-1,:-1],q[1:,:-1],q[:-1,1:]],-1).reshape(-1,3),np.stack([q[1:,:-1],q[1:,1:],q[:-1,1:]],-1).reshape(-1,3)])
tepi=np.minimum(1,np.minimum((1-np.abs(gx))/.12,np.minimum((gz+.75)/.12,(1.55-gz)/.12))).ravel()
al=lambda a:np.c_[np.zeros((len(a),3)),a]
ml=bahan('BayangLantai',alphaMode='BLEND',pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=1),extensions=dict(KHR_materials_unlit={}))
LPt=LP+[0,.004,0]
MS.append(dict(name='BayangLantai',weights=w0,primitives=[dict(attributes=dict(POSITION=ac(f4(LPt),34962,1),COLOR_0=ac(f4(al(np.clip((1-l0)*tepi*.78,0,None))),34962)),indices=ac(Lf.astype(np.uint32).reshape(-1),34963),material=ml,targets=[dict(POSITION=ac(f4(LP*0),34962,1),COLOR_0=ac(f4(al(-lB[k]*wmax[k]*tepi*.78)),34962)) for k in range(K)])]))
ND.append(dict(name='BayangLantai',mesh=len(MS)-1));ND[0]['children'].append(len(ND)-1);nLt=len(ND)-1
# klip
for nama,bb in KLIP:
    fr=np.array(bingkai(m,bb));nn=len(fr);_h=np.arange(2*nn-1)/2;_i=np.minimum(_h.astype(int),nn-1);_t=(_h-_i)[:,None];cl=lambda k:np.clip(_i+k,0,nn-1)
    def halus(x):x=x[fr].reshape(nn,-1);a,b,c,d=x[cl(-1)],x[_i],x[cl(1)],x[cl(2)];return .5*(2*b+(c-a)*_t+(2*a-5*b+4*c-d)*_t**2+(3*b-a-3*c+d)*_t**3)
    t=ac(f4(_h/m['fps']),None,1);sm=[];ch=[]
    def tr(node,path,x):sm.append(dict(input=t,output=ac(x),interpolation='LINEAR'));ch.append(dict(sampler=len(sm)-1,target=dict(node=node,path=path)))
    for n in URUT[1:]:
        R,L=LOK[n];q_=halus(kuat(R));tr(1+IX[n],'rotation',f4(q_/np.linalg.norm(q_,axis=1,keepdims=True)));
        if np.ptp(L[fr],0).max()>.0015:tr(1+IX[n],'translation',f4(halus(L)))
        else:tr(1+IX[n],'translation',f4(L[fr].mean(0))[None].repeat(len(_h),0))
    wt=ac(f4(halus(C/wmax)).reshape(-1));
    for nd in(nKain,nLt):sm.append(dict(input=t,output=wt,interpolation='LINEAR'));ch.append(dict(sampler=len(sm)-1,target=dict(node=nd,path='weights')))
    AN.append(dict(name=nama,samplers=sm,channels=ch))
js=dict(asset=dict(version='2.0',generator='iPrayer 3D / bina_glb.py'),extensionsUsed=['KHR_materials_unlit']+([] if p else ['KHR_materials_sheen']),scene=0,scenes=[dict(nodes=[0])],nodes=ND,meshes=MS,materials=MT,textures=TX,images=IM,samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497),dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=33071)],skins=SK,animations=AN,accessors=AC,bufferViews=BV)
while len(buf)%4:buf.append(0)
js['buffers']=[dict(byteLength=len(buf))];J=json.dumps(js,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
with open(keluar,'wb') as g:g.write(struct.pack('<III',0x46546C67,2,28+len(J)+len(buf))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(buf),0x004E4942));g.write(buf)
print(keluar,round(os.path.getsize(keluar)/1e6,1),'MB; vertex kulit',len(bu),'kain',len(ku),'segi tiga',len(bF)+len(kF))
