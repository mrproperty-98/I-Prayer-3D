import os as _os;REPO=_os.path.dirname(_os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
import json,base64,numpy as np
S=[];P={'rukuk':'r','sujud':'s','duduk':'d','awal':'d','akhir':'d','selawat':'d','kanan':'d','kiri':'d'}
for m in('lelaki','wanita'):
    for n,j,nm in [('1.7_0.25_t_subuh_1_0','subuh','1.7 m'),('2.0_0.25_t_subuh_1_0','subuh','2.0 m'),('2.3_0.25_t_maghrib_1_0','maghrib','2.3 m, Maghrib'),('2.6_0.25_t_subuh_1_0','subuh','2.6 m'),('2.6_0.8_t_subuh_1_0','subuh','2.6 m, telefon 0.8 m'),('3.0_0.25_t_subuh_1_0','subuh','3.0 m'),('2.6_0.25_l_subuh_1_0','subuh','2.6 m, telefon melintang')]:
        try:F=json.load(open(f'pose/t2/{m}_{n}.json'))[::2]
        except FileNotFoundError:print('tiada',m,n);continue
        a=(np.array([x[3] for x in F])*16000).round().astype('<i2');S.append(dict(nama=f'{m.capitalize()}, {nm}',jenis=j,n=len(F),p=''.join(P.get(x[1],'b') for x in F),b=base64.b64encode(a.tobytes()).decode()))
json.dump({'dt':280,'siri':S},open(REPO+'/ujian/rakaat-titik.json','w'),separators=(',',':'),ensure_ascii=False)
