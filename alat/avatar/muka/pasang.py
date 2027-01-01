import json,base64,sys
from arca import *
from scipy.spatial import cKDTree
def lama(m):
    d=json.load(open(f'{m}.json'));N=[j[0] for j in d['joints']];ib=np.array(d['ibm']).reshape(-1,4,4).transpose(0,2,1);W={j[0]:np.array(j[1]) for j in d['joints']};o={}
    g=lambda k,s:np.frombuffer(base64.b64decode(d[k][s][2]),'f4').reshape(-1,d[k][s][0]).astype(float)
    for k in d:
        if k in('joints','ibm'):continue
        o[k]=dict(P=g(k,'POSITION'),F=g(k,'idx').reshape(-1,3).astype(int))
        if 'JOINTS_0' in d[k]:o[k].update(J=g(k,'JOINTS_0').astype(int),W=g(k,'WEIGHTS_0'),ibm=np.array(d[k]['ibm']).reshape(-1,4,4).transpose(0,2,1));h=o[k]['ibm'][N.index('Head')];o[k]['s']=h[0,0];o[k]['o']=h[:3,3]+W['Head'];o[k]['R']=o[k]['P']*o[k]['s']+o[k]['o']
    return o,N,ib,W

def umeyama(A,B):
    a,b=A.mean(0),B.mean(0);U,s,Vt=np.linalg.svd((B-b).T@(A-a));d=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]);R=U@d@Vt;k=(s*np.diag(d)).sum()/((A-a)**2).sum();return k,R,b-k*R@a
