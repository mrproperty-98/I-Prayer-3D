# Latih pengelas jenis bacaan (hingar, cakap, qiam, zikir, tahiyat) daripada set/jenis_*.npz → m_jenis.pt
import numpy as np,glob,torch,torch.nn as nn;from suara_latih import Jaring
J=['hingar','cakap','qiam','zikir','tahiyat'];torch.manual_seed(0);torch.set_num_threads(4)
def muat(p):D=[np.load(f) for f in sorted(glob.glob(p))];return np.concatenate([d['X'] for d in D]).astype('f4'),np.concatenate([d['Y'] for d in D])
X,Y=muat('set/jenis_latih*.npz');V,W=muat('set/jenis_sah*.npz');mu,sd=X.mean((0,1)),X.std((0,1))+1e-3;print(X.shape,V.shape)
n=Jaring(mu,sd);ep=14;o=torch.optim.AdamW(n.parameters(),1.5e-3,weight_decay=.04);N=len(X)//128+1;sc=torch.optim.lr_scheduler.OneCycleLR(o,3e-3,total_steps=ep*N);L=nn.CrossEntropyLoss(label_smoothing=.06);X=torch.tensor(X);Y=torch.tensor(Y)
for e in range(ep):
    n.train();P=torch.randperm(len(X))
    for i in range(0,len(X),128):b=P[i:i+128];l=L(n(X[b]),Y[b]);o.zero_grad();l.backward();o.step();sc.step()
n.eval()
with torch.no_grad():p=torch.softmax(n(torch.tensor(V)),1).numpy()
q=p.argmax(1);print('sah tepat %.3f'%(q==W).mean());M=np.zeros((5,5),int);np.add.at(M,(W,q),1);print('baris = sebenar',J);print(M);torch.save((n.state_dict(),mu,sd),'m_jenis.pt')
