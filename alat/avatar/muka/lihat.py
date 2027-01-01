import numpy as np
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
from PIL import Image
def normal(v,f):
    n=np.zeros_like(v,dtype=float);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3):np.add.at(n,f[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def render(V,F,az,el=0,pusat=None,lebar=None,px=420,warna=(222,205,188)):
    V=np.asarray(V,float);N=normal(V,F);a,e=np.radians(az),np.radians(el);d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);r=np.cross([0,1,0],d);r/=np.linalg.norm(r);u=np.cross(d,r)
    pusat=V.mean(0) if pusat is None else np.array(pusat);lebar=lebar or np.ptp(V,0).max()*1.1
    g=(np.arange(px)+.5)/px-.5;X,Y=np.meshgrid(g,-g);O=(pusat+d*5*lebar+X[...,None]*lebar*r+Y[...,None]*lebar*u).reshape(-1,3).astype('f4');D=np.tile(-d,(len(O),1)).astype('f4')
    sc=rs.EmbreeScene();TriangleMesh(sc,V.astype('f4')[F]);q=sc.run(O,D,output=1);p=q['primID'];k=p>=0;im=np.full((px*px,3),60.)
    uu,vv=q['u'][k],q['v'][k];f=F[p[k]];n=N[f[:,0]]*(1-uu-vv)[:,None]+N[f[:,1]]*uu[:,None]+N[f[:,2]]*vv[:,None];n/=np.linalg.norm(n,axis=1,keepdims=True);n*=np.sign(n@d)[:,None]
    L=.6*r*-1+.6*u+.7*d;L/=np.linalg.norm(L);P=O[k]+D[k]*q['tfar'][k][:,None];sh=sc.run((P+n*.004*lebar).astype('f4'),np.tile(L,(k.sum(),1)).astype('f4'),query='OCCLUDED')
    s=.28+.25*(n@u*.5+.5)+.75*np.maximum(n@L,0)*(np.asarray(sh)<0);im[k]=np.clip(np.array(warna)*np.minimum(s,1.15)[:,None],0,255)
    return Image.fromarray(im.reshape(px,px,3).astype('u1'))
def jajar(l,f):
    W=Image.new('RGB',(sum(i.width for i in l),l[0].height));x=0
    for i in l:W.paste(i,(x,0));x+=i.width
    W.save(f)
