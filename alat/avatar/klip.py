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
 # --- klip tambahan untuk solat penuh ---
 ('qunut',                 [('diri','iktidal1','qunut1')]),
 ('selepas_qunut',         [('diri','qunut1','iktidal21')]),
 ('duduk_awal',            [('awal','sujud1','tahiyatA1')]),
 ('telunjuk_awal_naik',    [('awal','tahiyatA1','telunjukA1')]),
 ('telunjuk_awal_turun',   [('awal','telunjukA1','tahiyatA21')]),
 ('bangun_awal',           [('bangunA','tahiyatA0','qiam1')]),
 ('duduk_akhir',           [('turunB','sujud0','tahiyat1')]),
 ('telunjuk_akhir_naik',   [('akhir','tahiyat1','telunjuk1')]),
 ('telunjuk_akhir_turun',  [('akhir','telunjuk1','tahiyat21')]),
 ('salam_kanan',           [('akhir','tahiyat21','salamKa1')]),
 ('salam_tengah',          [('akhir','salamKa1','tahiyat31')]),
 ('salam_kiri',            [('akhir','tahiyat31','salamKi1')]),
 ('salam_selesai',         [('akhir','salamKi1','tahiyat41')]),
 # --- selepas solat: angkat tangan berdoa sambil duduk (rakaman asal) ---
 ('doa_duduk',             [('akhir','tahiyat41','doa1')]),
]
