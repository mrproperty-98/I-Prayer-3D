# Tulis aset/rakaat/suara.json dan suara.bin daripada model yang dilatih
import os as _os;REPO=_os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
import sys
import onnx,numpy as np,json,torch;from onnx import numpy_helper as nh
from suara_ciri import TINGKAP,MEL;from suara_latih import K
f=sys.argv[1] if len(sys.argv)>1 else 'm.pt';amb=json.loads(sys.argv[2]) if len(sys.argv)>2 else {k:.7 for k in K[1:]}
J=['hingar','cakap','qiam','zikir','tahiyat'] # m_jenis.pt: lihat bacaan_set.py dan bacaan_latih.py
d,mu,sd=torch.load(f,weights_only=False);m=onnx.load('embedding_model.onnx');W={t.name:nh.to_array(t) for t in m.graph.initializer};KON={}
B=bytearray();I={};lap=[];had=None
def tambah(n,a):
    a=np.ascontiguousarray(a,dtype='<f4');I[n]=[len(B),list(a.shape)];B.extend(a.tobytes())
i=0
for n in m.graph.node:
    A={a.name:(list(a.ints) or a.i) for a in n.attribute}
    if n.op_type=='Conv':
        w=W[n.input[1]].transpose(2,3,1,0);b=W[n.input[2]] if len(n.input)>2 else np.zeros(w.shape[-1],'f4');tambah(f'w{i}',w);tambah(f'b{i}',b);lap.append(dict(w=f'w{i}',b=f'b{i}',pad=int(A.get('pads',[0]*4)[1]>0),aktif=0));i+=1
    elif n.op_type=='LeakyRelu':lap[-1]['aktif']=1
    elif n.op_type=='Max':had=next(W[x] for x in n.input if x in W).item()
    elif n.op_type=='MaxPool':lap.append(dict(kolam=A['kernel_shape'],langkah=A['strides']))
tambah('tingkap',TINGKAP);tambah('mel',MEL);tambah('purata',mu);tambah('sisih',sd)
def kepala(d,q):
    for a in('c1','c2'):tambah(q+a,d[a+'.weight'].numpy().transpose(2,1,0)[None]);tambah(q+a+'b',d[a+'.bias'].numpy())
    for a in('d1','d2'):tambah(q+a,d[a+'.weight'].numpy().T);tambah(q+a+'b',d[a+'.bias'].numpy())
kepala(d,'');dj,mj,sj=torch.load('m_jenis.pt',weights_only=False);tambah('j_purata',mj);tambah('j_sisih',sj);kepala(dj,'j_')
H=REPO+'/aset/rakaat/';open(H+'suara.bin','wb').write(B);json.dump(dict(versi=2,T=32,kelas=K,jenis=J,ambang=amb,rehat=7,had=had,lapis=lap,berat=I),open(H+'suara.json','w'),separators=(',',':'));print(len(B),had,len(lap))
