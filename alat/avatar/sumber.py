"""Baca fail avatar I Prayer (PCA kain + matriks tulang) dan kira data yang GLB perlukan."""
import json,base64,struct,numpy as np
T={'<f4':np.float32,'<i2':np.int16,'<u2':np.uint16,'|i1':np.int8,'|u1':np.uint8}
def baca(f):
    b=base64.b64decode(json.load(open(f))['d']);n=struct.unpack('<I',b[:4])[0];m=json.loads(b[4:4+n]);d=4+n
    return m,{k:np.frombuffer(b,T[t],c,d+p).copy() for k,t,p,c in m['a']}
def buka(m,o):
    F,K,L=m['fr'],m['K'],m['KB']
    A=np.concatenate([o['kb']/32767.,o['kb8']/127.]).reshape(K,-1).astype(np.float32)
    B=np.concatenate([o['bb']/32767.,o['bb8']/127.]).reshape(L,-1)
    C=(o['kc'].reshape(F,K)/32767.*o['ks']).astype(np.float32)
    R=((o['bc'].reshape(F,L)/32767.*o['bs'])@B+o['bmu']).reshape(F,-1,9)
    a=R[...,3:6];a=a/np.linalg.norm(a,axis=-1,keepdims=True);b=R[...,6:9];b=b-(a*b).sum(-1,keepdims=True)*a;b/=np.linalg.norm(b,axis=-1,keepdims=True)
    M=np.zeros((F,R.shape[1],4,4));M[...,:3,0]=a;M[...,:3,1]=b;M[...,:3,2]=np.cross(a,b);M[...,:3,3]=R[...,:3];M[...,3,3]=1
    return C,A,o['kmu'].astype(np.float32),M
def normal(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3):
        for i in range(3):n[:,i]+=np.bincount(f[:,k],c[:,i],len(v))
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def tanda(m,seg,n):
    return m['seg'][seg]['h'][n[:-1]][int(n[-1])]
def bingkai(m,babak):
    r=[]
    for s,a,b in babak:
        i,j=tanda(m,s,a),tanda(m,s,b);q=list(range(i,j+1) if j>=i else range(i,j-1,-1));r+=q[1:] if r else q
    return r
# nama tulang asal -> nama humanoid (gaya VRM/Unity), dan induknya
NAMA={'pel':'Hips','sp1':'Spine','sp2':'Chest','sp3':'UpperChest','leher':'Neck','kepala':'Head'}
INDUK={'Hips':'Akar','Spine':'Hips','Chest':'Spine','UpperChest':'Chest','Neck':'UpperChest','Head':'Neck'}
JARI={'1':('Thumb',('Metacarpal','Proximal','Distal')),'2':('Index',0),'3':('Middle',0),'4':('Ring',0),'5':('Little',0)}
for s,S in(('L','Left'),('R','Right')):
    NAMA.update({f'la.{s}':S+'LowerArm',f'lb.{s}':S+'ForearmTwist',f'tgn.{s}':S+'Hand',f'ul.{s}':S+'UpperLeg',f'll.{s}':S+'LowerLeg',f'kaki.{s}':S+'Foot',f'jarik.{s}':S+'Toes'})
    INDUK.update({S+'UpperArm':'UpperChest',S+'LowerArm':S+'UpperArm',S+'ForearmTwist':S+'LowerArm',S+'Hand':S+'ForearmTwist',S+'UpperLeg':'Hips',S+'LowerLeg':S+'UpperLeg',S+'Foot':S+'LowerLeg',S+'Toes':S+'Foot'})
    for a,(J,q) in JARI.items():
        q=q or('Proximal','Intermediate','Distal');p=S+'Hand'
        for k in range(3):n=S+J+q[k];NAMA[f'j{a}{k+1}.{s}']=n;INDUK[n]=p;p=n
