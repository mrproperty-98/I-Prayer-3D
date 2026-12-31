# Semakan gerakan solat

Gerakan diambil daripada avatar I Prayer yang sedia ada. Padanan antara gerakan dan panduan tetap perlu disemak oleh orang yang berkelayakan sebelum dilabel sebagai panduan.

## Cara mengesahkan satu posisi

Dalam `data/posisi.json`, tukar bahagian `semakan` posisi itu:

```json
"semakan": { "status": "disahkan", "disahkan_oleh": "Nama penyemak", "tarikh": "2027-01-05", "perkara": [] }
```

Aplikasi akan memindahkannya sendiri daripada kumpulan **Dalam semakan** ke kumpulan **Disahkan**.

## Senarai semak

| Posisi | Perkara untuk disemak | YADIM (m/s) |
|---|---|---|
| Berdiri | Jarak kaki avatar wanita: YADIM menyebut dirapatkan, avatar sekarang lebih kurang sejengkal | 14, 22 |
| Takbiratul Ihram | Renggang jari lelaki, rapat jari wanita | 18, 19, 22 |
| Bersedekap | Tangan di bawah dada dan atas pusat | 20 hingga 22 |
| Rukuk | **Tangan separas lutut tetapi belum rapat memegang lutut (ruang lebih kurang 4 hingga 5 cm).** Kerataan belakang, kedudukan kepala | 25 hingga 27 |
| Iktidal | Tangan dilepaskan ke sisi | 28, 29 |
| Sujud | Dahi terbuka dan menyentuh lantai, jari kaki dibengkokkan | 23, 29 hingga 35 |
| Duduk Antara Dua Sujud | Kedudukan kaki kiri dan kanan | 36 |
| Tahiyat Awal | Masa telunjuk diangkat dan diturunkan | 40 hingga 42 |
| Tahiyat Akhir | Kaki kiri keluar di bawah kaki kanan | 42, 44 hingga 47 |
| Salam | Sudut pusingan kepala | 47, 48 |
