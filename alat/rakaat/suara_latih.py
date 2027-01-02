import numpy as np,glob,torch,torch.nn as nn,sys;torch.manual_seed(0);torch.set_num_threads(2)
K=['lain','takbir','samia','rabbana','salam']
def muat(p):
    D=[np.load(f) for q in p.split(',') for f in sorted(glob.glob(q))];return np.concatenate([d['X'] for d in D]).astype('f4'),np.concatenate([d['Y'] for d in D]),np.concatenate([d['S'] for d in D])
if __name__=='__main__':
    X,Y,S=muat('set/latih*.npz');V,VY,VS=muat('set/sah*.npz');print(X.shape,V.shape,np.bincount(Y))
    mu,sd=X.mean((0,1)),X.std((0,1))+1e-3
class Jaring(nn.Module):
    def __init__(s,mu,sd,T=32,h=56):
        super().__init__();s.register_buffer('mu',torch.tensor(mu));s.register_buffer('sd',torch.tensor(sd));s.c1=nn.Conv1d(96,h,5,2);s.c2=nn.Conv1d(h,h,5,2);n=((T-5)//2+1-5)//2+1;s.d1=nn.Linear(n*h,40);s.d2=nn.Linear(40,5);s.p=nn.Dropout(.3)
    def forward(s,x):
        x=((x-s.mu)/s.sd).transpose(1,2);x=s.p(torch.relu(s.c1(x)));x=s.p(torch.relu(s.c2(x))).transpose(1,2).flatten(1);return s.d2(s.p(torch.relu(s.d1(x))))
def latih(X,Y,V,VY,VS,mu,sd,ep=16,w0=1.6):
    n=Jaring(mu,sd);o=torch.optim.AdamW(n.parameters(),1.5e-3,weight_decay=.02);sc=torch.optim.lr_scheduler.OneCycleLR(o,4e-3,total_steps=ep*(len(X)//128+1));L=nn.CrossEntropyLoss(torch.tensor([w0,1,1,1,1.]),label_smoothing=.04);X=torch.tensor(X);Y=torch.tensor(Y)
    for e in range(ep):
        n.train();P=torch.randperm(len(X))
        for i in range(0,len(X),128):
            b=P[i:i+128];x=X[b]+torch.randn(len(b),1,96)*.0;l=L(n(x),Y[b]);o.zero_grad();l.backward();o.step();sc.step()
    n.eval()
    with torch.no_grad():p=torch.softmax(n(torch.tensor(V)),1).numpy()
    q=p.argmax(1);print('sah tepat',(q==VY).mean());
    for k in sorted(set(VS)):m=VS==k;a=K.index(k) if k in K else 0;print(f'  {k:10}',m.sum(),'betul %.3f'%(q[m]==a).mean(),'positif palsu>0.7 %.3f'%((p[m][:,1:].max(1)>.7).mean() if a==0 else 0))
    return n
if __name__=='__main__':torch.save((latih(X,Y,V,VY,VS,mu,sd).state_dict(),mu,sd),'m.pt')
