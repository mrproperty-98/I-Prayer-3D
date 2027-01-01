import numpy as np,gzip,re
from lihat import *
V=[];G={};g=None;Fq=[]
for l in open('b.obj'):
    if l.startswith('v '):V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '):g=l.split()[1]
    elif l.startswith('f '):Fq.append((g,[int(x.split('/')[0])-1 for x in l.split()[1:]]))
V0=np.array(V);body=np.array([f for g,f in Fq if g=='body'])
def sasar(n):
    d=np.zeros_like(V0)
    for l in gzip.open(n+'.target.gz','rt'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();d[int(a[0])]=[float(x) for x in a[1:4]]
    return d
def bentuk(**k):
    v=V0.copy()
    for n,w in k.items():v+=w*sasar(n.replace('_','-'))
    return v
