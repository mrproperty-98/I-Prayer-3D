# Semakan gerakan solat

Gerakan diambil daripada avatar I Prayer yang sedia ada. Padanan antara gerakan dan panduan tetap perlu disemak oleh orang yang berkelayakan sebelum dilabel sebagai panduan.

## Cara mengesahkan satu posisi

Dalam `data/posisi.json`, tukar bahagian `semakan` posisi itu:

```json
"semakan": { "status": "disahkan", "disahkan_oleh": "Nama penyemak", "tarikh": "2027-01-05", "perkara": [] }
```

Aplikasi akan memindahkannya sendiri daripada kumpulan **Dalam semakan** ke kumpulan **Disahkan**.

## Keadaan semasa (31 Dis 2026)

| Posisi | Status |
|---|---|
| Berdiri, Takbiratul Ihram, Bersedekap, Rukuk, Iktidal, Sujud | Disahkan oleh pemilik projek |
| Duduk Antara Dua Sujud, Tahiyat Awal, Tahiyat Akhir, Salam | Tangan dibetulkan ke penjuru lutut, menunggu semakan semula |

## Pembetulan gerakan

Pembetulan yang diluluskan pemilik ditulis dalam `alat/avatar/betul.py`. Rakaman gerakan asal tidak diubah.

## Gerakan tambahan solat penuh
Qunut, telunjuk semasa syahadah, bangun dari tahiyat awal, dan salam kanan/kiri diambil daripada rakaman I Prayer yang sama. Statusnya **dalam semakan** sehingga disahkan dalam aplikasi ini. Selepas disahkan, buang namanya daripada `dalam_semakan` dalam `data/solat.json`.
