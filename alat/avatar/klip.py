"""Pecahan gerakan kepada klip. Satu klip = satu posisi solat.
Setiap babak: (segmen, tanda mula, tanda tamat). 'x0' = mula tahan, 'x1' = tamat tahan.
Gerakan asal TIDAK diubah; klip hanya memotong rakaman asal."""
KLIP = [
 ('berdiri',               [('diri','sisi0','sisi1')]),
 ('takbiratul_ihram',      [('diri','sisi1','takbir1')]),
 ('bersedekap',            [('diri','takbir1','qiam1')]),
 ('rukuk',                 [('diri','qiam1','rukuk1')]),
 ('iktidal',               [('diri','rukuk1','iktidal1')]),
 ('sujud',                 [('sujud','sisi1','sujud1')]),
 ('duduk_antara_dua_sujud',[('sujud','sujud1','duduk1')]),
 ('sujud_kedua',           [('sujud','duduk1','sujud21')]),
 ('bangun',                [('bangun','sujud0','qiam1')]),
 ('tahiyat_awal',          [('awal','sujud1','tahiyatA21')]),
 ('tahiyat_akhir',         [('turunB','sujud0','tahiyat1'),('akhir','tahiyat1','tahiyat21')]),
 ('salam',                 [('akhir','tahiyat21','tahiyat41')]),
]
