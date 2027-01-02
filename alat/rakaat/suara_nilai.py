import sys
from suara_ciri import *;import torch,json,glob,re,os
from suara_latih import Jaring,K
def jaring(f='m.pt'):
    d,mu,sd=torch.load(f,weights_only=False);n=Jaring(mu,sd);n.load_state_dict(d);return n.eval()
def benamFail(f):
    c='cache/'+os.path.basename(f)+'.npy';os.makedirs('cache',exist_ok=True)
    if os.path.exists(c):return np.load(c)
    M=mel(muat(f));E=[]
    for i in range(0,len(M)-76,8*400):E.append(benam(M[None,i:i+8*399+76])[0])
    E=np.concatenate(E);np.save(c,E);return E
def skor(n,E):
    X=np.concatenate([np.repeat(E[:1],31,0),E]);W=np.lib.stride_tricks.sliding_window_view(X,32,0).transpose(0,2,1)[1::2].copy() # setiap 160 ms
    with torch.no_grad():return np.concatenate([torch.softmax(n(torch.tensor(W[i:i+512])),1).numpy() for i in range(0,len(W),512)])
def peristiwa(P,amb=.7,rehat=7,nmin=2): # sama seperti putus() dalam pekerja-suara.js
    amb=amb if isinstance(amb,dict) else {k:amb for k in K};O=[];R={};pk=None;m2=P.copy();m2[1:]=(P[1:]+P[:-1])/2
    for i,m in enumerate(m2):
        for k in R:R[k]-=R[k]>0
        b=1+int(m[1:].argmax());u=K[b]
        if m[b]>=amb[u] and not R.get(u):
            if pk is None or m[b]>pk[1]:pk=[u,float(m[b]),pk[2]+1 if pk and pk[0]==u else 1]
            else:pk[2]+=1
            if pk[2]>=nmin:O.append((round((i*2+2)*.08+.76,2),pk[0],round(pk[1],2)));R[pk[0]]=rehat;pk=None
        else:pk=None
    return O
if __name__=='__main__':
    n=jaring()
    for f in sys.argv[1:]:
        E=benamFail(f);print('==',f,round(len(E)*.08),'s');print(' '.join(f'{t:.0f}:{u}({y})' for t,u,y in peristiwa(skor(n,E))))
