# Pocket Qibla

| Fail | Kerja |
|---|---|
| `src/ibadah/kiblat.js` | Arah bulatan besar, jarak, sudut magnet (WMM2025), sensor, penapis dan status |
| `src/ibadah/lokasi.js` | Geolocation: diminta hanya apabila dibuka, tidak disimpan, tidak dihantar |
| `src/poket/kompas3d.js` | Kompas 3D, dibina dengan kod semasa dibuka dan dibuang semasa ditutup |
| `src/poket/poket.js` | Jujukan avatar dan kamera |
| `src/antara_muka/poket.js` | Maklumat, kalibrasi dan cara kamera |

## Arah
Koordinat Kaabah 21.422487, 39.826206. Arah awal bulatan besar, dinormalkan 0 hingga 360°. Tiada arah tetap: jika lokasi tidak diketahui, tiada arah dipaparkan. Jika pengguna telah memilih zon JAKIM, pusat zon dipakai dan ditanda sebagai anggaran.

**Tukar lokasi** (pada kad kompas) menukar sumber kepada GPS telefon atau zon JAKIM. Zon yang dipilih juga menjadi zon waktu solat. Hanya pilihan sumber (`gps` atau `zon`) diingat; koordinat GPS tidak disimpan. Di Semenanjung, arah kiblat hanya antara 291° dan 293° bagi semua zon, jadi arah yang lari jauh biasanya berpunca daripada sensor, bukan lokasi.

## Sensor
| Peranti | Sumber | Ketepatan |
|---|---|---|
| Android (Chrome, Edge, Samsung) | `deviceorientationabsolute` | Tidak diberi oleh pelayar, jadi tidak dipaparkan |
| iPhone, iPad | `webkitCompassHeading` digabung dengan `alpha` | `webkitCompassAccuracy`, dipaparkan dalam panduan kalibrasi |
| Hanya `deviceorientation` relatif | Tiada utara | "Sensor terhad", panduan manual |
| Laptop, telefon tanpa magnetometer | Tiada | "Sensor tiada", panduan manual |

Status: menyediakan, kalibrasi, sedia, ketepatan rendah, terhad, ditolak, tiada. Gangguan magnet dikesan dengan membandingkan kompas dengan giroskop; iPhone dengan lompatan antara kompas dan `alpha`. Goyangan ditapis dengan One Euro pada setiap bacaan.

## Gerakan avatar
Tangan turun dan naik dengan klip asal `turun_doa` dan `doa_duduk`. Capaian ke poket dan jari yang memegang kompas ditambah selepas klip dikira (`Avatar.tambahan`) dan dipulihkan sebelum bingkai berikut, jadi klip solat tidak berubah. Model tanpa tulang yang diperlukan (`PERLU` dalam `poket.js`) tetap mendapat kompas, tanpa gerakan tangan.

## Had
- Kompas telefon biasanya lari beberapa darjah, dan lebih teruk dekat besi, kereta atau sarung bermagnet.
- Ujian automatik meniru sensor. Ketepatan pada telefon sebenar mesti disemak sendiri, contohnya dengan kiblat masjid.
