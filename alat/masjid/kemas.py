"""Kemas peta cahaya: nyahbising (Intel OIDN), isi ruang kosong, ubah ke sRGB 8-bit, simpan webp.
Guna: python3 kemas.py <folder npy> <folder keluar>   (perlu: pip install pyoidn)"""
import sys,numpy as np
from PIL import Image
from scipy.ndimage import median_filter,distance_transform_edt
from pyoidn import denoise
I,O=sys.argv[1:3];SKALA=4.0   # sama dengan SKALA dalam src/teras/masjid.js
for n in('siang','malam'):
    a=np.load(f'{I}/{n}.npy').astype(np.float32);a=np.nan_to_num(a,posinf=0).clip(0);kosong=a.max(-1)<=0
    ix=distance_transform_edt(kosong,return_distances=False,return_indices=True);a=np.ascontiguousarray(a[ix[0],ix[1]])
    md=np.stack([median_filter(a[...,k],3) for k in range(3)],-1);a=np.where((a.max(-1)>2.5*md.max(-1)+.05)[...,None],md,a)   # buang percikan
    a=denoise(np.ascontiguousarray(a),filter_type='RTLightmap')
    print(n,'median',np.median(a[~kosong]).round(3),'p90',np.percentile(a[~kosong],90).round(2),'p99',np.percentile(a[~kosong],99).round(2))
    # lembutkan kawasan terlalu terang supaya lipatan kubah masih nampak
    k=np.maximum(a.max(-1,keepdims=True),1e-6);a=a*np.where(k>.9,.9+2.6*(1-np.exp(-(k-.9)/3.2)),k)/k
    a=np.clip(a/SKALA,0,1);a=np.where(a<.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055);Image.fromarray((a*255+.5).astype(np.uint8)).save(f'{O}/cahaya_{n}.webp',quality=88,method=6)
