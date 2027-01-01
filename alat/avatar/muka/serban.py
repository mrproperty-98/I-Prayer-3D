"""Serban: lilitan diarca secara berangka pada kepala, dengan ekor di belakang. Terikat pada tulang kepala; ekor mengikut leher dan dada atas."""
import numpy as np
from lihat import normal
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def serban(H,nu=84,nv=40):
    """H = kedudukan tulang kepala. pulangkan V,N,F,J(0 kepala,1 leher,2 dada),W"""
    c=np.array([0,H[1]+.060,H[2]-.010]);u=np.linspace(0,2*np.pi,nu,endpoint=False);v=np.linspace(0,1,nv);U,Vv=np.meshgrid(u,v)
    # bentuk asas: rim di dahi lebih tinggi di depan, membesar di tengah, kubah di atas
    el=-.10+Vv*(np.pi/2+.10);rx,rz=.0905,.1125;q=np.cos(el)**.62;lebih=1+.075*np.sin(np.clip(Vv/.62,0,1)*np.pi)**.8*(Vv<.62)
    # lilitan: jalur serong yang bersilang, condong berlainan di depan dan belakang
    fasa=Vv*5.6+.42*np.sin(U+.5)+.16*np.sin(2*U);jal=np.abs((fasa%1)-.5)*2;timbul=(1-jal**3.2)*.0085*S(.70,.55,Vv)*S(0,.06,Vv+.03)
    lipat=.0011*np.sin(fasa*6.28*3+U*2)*S(.72,.5,Vv);R=q*lebih
    X=np.sin(U)*(rx*R+timbul+lipat);Z=np.cos(U)*(rz*R+timbul+lipat);Y=np.sin(np.maximum(el,-.1))*.100+Vv*.006-.018*np.cos(U)*-1*(1-Vv)**2+.0
    V=np.stack([X,Y,Z],-1).reshape(-1,3)+c;i=np.arange(nu*(nv-1)).reshape(nv-1,nu);a,b=i,np.roll(i,-1,1);d,e=i+nu,np.roll(i,-1,1)+nu
    F=np.r_[np.stack([a,b,e],-1).reshape(-1,3),np.stack([a,e,d],-1).reshape(-1,3)];J=np.zeros(len(V),int);W=np.c_[np.ones(len(V)),np.zeros((len(V),2))]
    # ekor: helai kain lembut di belakang
    m,n=26,9;t=np.linspace(0,1,m);s=np.linspace(-1,1,n);T,Q=np.meshgrid(t,s,indexing='ij');L=.335;y=H[1]+.080-T*L;w=.021+.016*S(0,.5,T)
    zb=H[2]-.118-.022*S(0,.16,T)-.030*S(.16,.55,T)-.012*T;rip=.0052*np.sin(Q*5.2+T*3)*S(.02,.3,T)+.006*np.sin(T*9+.6)*(1-np.abs(Q)*.5)*S(.1,.4,T)
    E=np.stack([Q*w+.006*np.sin(T*5),y-.012*Q*T,zb-rip-.004*(1-Q**2)],-1).reshape(-1,3);k=np.arange((m-1)*n).reshape(m-1,n)[:,:-1];f=np.r_[np.stack([k,k+n,k+1],-1).reshape(-1,3),np.stack([k+1,k+n,k+n+1],-1).reshape(-1,3)]
    h=S(.24,.02,T).ravel();d_=S(.25,.62,T).ravel();We=np.c_[h,(1-h)*(1-d_),(1-h)*d_]
    N=np.r_[normal(V,F),normal(E,f)];Nv=N[:len(V)];
    if (Nv*(V-c)).sum()<0:F=F[:,::-1];N[:len(V)]*=-1
    if N[len(V):,2].mean()>0:f=f[:,::-1];N[len(V):]*=-1
    ao=np.r_[((.50+.5*(1-jal**4))*S(.75,.5,Vv)+(1-S(.75,.5,Vv))).ravel(),np.ones(len(E))]
    return np.r_[V,E],N,np.r_[F,f+len(V)],ao,np.r_[W,We]
