# Semakan gerakan solat

Gerakan diambil daripada avatar I Prayer yang sedia ada. Padanan antara gerakan dan panduan tetap perlu disemak oleh orang yang berkelayakan sebelum dilabel sebagai panduan.

## Cara mengesahkan satu posisi

Dalam `data/posisi.json`, tukar bahagian `semakan` posisi itu:

```json
"semakan": { "status": "disahkan", "disahkan_oleh": "Nama penyemak", "tarikh": "2027-01-05", "perkara": [] }
```

Aplikasi akan memindahkannya sendiri daripada kumpulan **Dalam semakan** ke kumpulan **Disahkan**.

## Keadaan semasa (1 Jan 2027)

| Posisi | Status |
|---|---|
| Berdiri, Takbiratul Ihram, Bersedekap, Rukuk, Iktidal, Duduk Antara Dua Sujud, Tahiyat Awal, Tahiyat Akhir, Salam | Disahkan oleh pemilik projek |
| Sujud | Wanita tidak berubah. Lelaki: tapak tangan dipindahkan sejajar bahu dan jauh sedikit dari muka, menunggu semakan |

## Pembetulan gerakan

Pembetulan yang diluluskan pemilik ditulis dalam `alat/avatar/betul.py`. Rakaman gerakan asal tidak diubah.

## Gerakan tambahan solat penuh
Qunut, telunjuk semasa syahadah, bangun dari tahiyat awal, dan salam kanan/kiri diambil daripada rakaman I Prayer yang sama dan disahkan oleh pemilik projek (1 Jan 2027). Gerakan yang masih disemak disenaraikan dalam `dalam_semakan` di `data/solat.json`; buang namanya selepas disahkan.
