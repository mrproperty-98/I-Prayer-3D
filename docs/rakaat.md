# Kira Rakaat (versi 1)

Alat bantu mengira rakaat semasa pengguna solat sendiri. Dua pengesan bebas, kamera dan suara, boleh dipakai berasingan atau bersama. Ia ciri berasingan: enjin animasi solat 3D (`src/teras/`, `src/solat/`), model avatar, bacaan, `data/posisi.json` dan kompas tidak disentuh.

Dibuka dari **menu avatar di lobi**, pilihan keempat.

**Tersembunyi buat masa ini.** Pilihan itu hanya muncul apabila alamat mengandungi `?rakaat=1`. Selepas senarai semak telefon sebenar selesai, buang penapis `DIUJI` dalam `src/antara_muka/menu.js`.

## Status

| Perkara | Status |
|---|---|
| Logik, antara muka, privasi | Lulus ujian automatik |
| Kamera pada avatar 3D, 1.7 hingga 3.0 m | Lulus, lihat jadual di bawah |
| Suara pada rakaman solat orang sebenar | Diuji pada 11 rakaman, lihat jadual di bawah |
| **Telefon sebenar (Infinix Note 60 Pro), orang sebenar di depan kamera** | **Belum diuji** |
| **Baju Melayu, telekung, cahaya siang dan malam** | **Belum diuji** |
| **Suara wanita sebenar** | **Belum diuji** (hanya suara sintetik) |

Jangan umumkan ciri ini kepada umum sebelum baris "belum diuji" selesai.

## Susunan kod

| Fail | Tugas |
|---|---|
| `src/rakaat/posisi.js` | 17 titik badan → berdiri, rukuk, duduk, sujud. Kalibrasi, kestabilan masa, kawasan potong |
| `src/rakaat/akal.js` | Tertib solat: `TertibGerak` (kamera) dan `TertibSuara` (ucapan), dua mesin bebas |
| `src/rakaat/penyelarasan.js` | Gabungan kedua-duanya, satu kiraan |
| `src/rakaat/kamera.js` | Kebenaran, kamera depan, tutup kamera |
| `src/rakaat/model.js` | Muat MoveNet, cache, pilih enjin yang lebih laju (WASM atau WebGL) |
| `src/rakaat/suara.js`, `tangkap.js`, `pekerja-suara.js` | Mikrofon, AudioWorklet, pengesan ucapan dalam pekerja |
| `src/antara_muka/rakaat.js`, `gaya/rakaat.css` | Skrin |
| `aset/rakaat/`, `pustaka/tfjs/` | Model dan TensorFlow.js 4.22.0, semuanya dalam repo |
| `alat/rakaat/` | Skrip latihan dan data ujian |

`src/ibadah/kira.js` ialah kiraan **waktu solat** dan tiada kaitan dengan ciri ini.

## Kamera

**Pepijat beta (rukuk dibaca sujud pada 2.6 m).** Beta hanya membandingkan kepala dengan pinggang, dan AI membaca seluruh gambar walaupun badan kecil pada jarak jauh. Tiga pembaikan:

1. **Sujud perlukan kepala dan bahu yang kedua-duanya rendah.** Ukuran pada avatar (bahu, pecahan tinggi berdiri): rukuk 0.45 ke atas, sujud 0.37 ke bawah. Kepala: rukuk 0.41 ke atas, sujud 0.17 ke bawah. Ambang 56%/30% dalam cadangan asal tidak cukup pada 3.0 m, jadi kepala, bahu dan pinggang dinilai serentak (`AMBANG`).
2. **Gambar dipotong di sekeliling sejadah selepas kalibrasi**, jadi AI melihat badan pada saiz yang hampir sama pada setiap jarak.
3. **Bacaan terbalik dibuang.** AI kadangkala meletakkan kaki di atas dan kepala di bawah apabila badan membongkok.

Posisi hanya bertukar selepas beberapa bacaan yang sepakat. Jika tidak pasti, kiraan tidak bergerak dan skrin memaparkan "Posisi tidak dapat dikenal pasti."

**Satu rakaat** = sujud pertama → duduk → sujud kedua → bangun dari sujud. Nombor yang dipaparkan ialah rakaat yang **sedang** ditunaikan. Selepas rakaat kedua solat tiga atau empat rakaat, nombor kekal 2 semasa tahiyat awal dan menjadi 3 apabila berdiri. Sujud tunggal dari berdiri tidak dikira. Dua sujud tambahan tanpa berdiri (sujud sahwi) tidak menambah rakaat.

### Keputusan (avatar 3D, Subuh atau Maghrib penuh)

46 rakaman solat penuh: lelaki dan wanita, lima jarak (1.7, 2.0, 2.3, **2.6**, 3.0 m), tiga tinggi telefon (0.05, 0.25, 0.8 m), telefon tegak dan melintang, badan lebih rendah dan lebih tinggi, dan dipusing 20 hingga 25 darjah.

| Keadaan | Rakaat betul | Bingkai rukuk dibaca sujud |
|---|---|---|
| Biasa | **46/46** | **0** |
| Perabot menutup kaki dan sebahagian badan | 10/10 | 0 |
| Silau dari belakang | 10/10 | 0 |
| Bilik sangat gelap (25% cahaya, banyak hingar) | 6/10 | 9 bingkai, tidak menambah kiraan |

Dalam gelap, dua daripada empat yang gagal tidak melepasi kalibrasi dan dua lagi kurang kira satu. Skrin meminta pengguna menambah cahaya.

Ini avatar, bukan orang. Kain yang longgar, telekung sebenar dan lensa telefon sebenar boleh memberi keputusan berbeza.

## Suara

Teknologi: pengesan kata kunci kecil dalam telefon, bukan pengecaman pertuturan penuh. Bunyi 16 kHz → spektrum mel → model benam Google *speech_embedding* → pengelas kecil projek ini (lima kelas: takbir, sami'allah, rabbana, salam, lain). 1.6 MB.

Pilihan yang ditolak: **Web Speech API** (Chrome menghantar audio ke pelayan), **Vosk Arab** (melebihi 150 MB) dan **Whisper** (berat untuk dijalankan berterusan semasa solat).

**Takbir tidak pernah dikira sebagai rakaat.** Penanda rakaat ialah Sami'Allahu liman hamidah atau Rabbana lakal hamd, yang disebut sekali serakaat. Selepasnya: takbir 1 sujud, 2 duduk, 3 sujud kedua, 4 bangun → rakaat selesai. Jika ada takbir yang terlepas, rakaat itu disahkan oleh iktidal seterusnya, atau oleh salam pada rakaat akhir.

Latihan guna lebih 900 suara sintetik (Piper), dengan gema, hingar, kelantangan dan bacaan panjang yang berbeza, serta bacaan al-Quran dan perbualan Melayu dan Arab sebagai contoh bukan penanda.

### Keputusan pada rakaman solat orang sebenar (tidak dipakai semasa latihan)

| Rakaman | Sebenar | Dikira |
|---|---|---|
| Solat sendiri, suara dekat: Subuh, Maghrib, empat rakaat | 2, 3, 4 | 2, 3, 4 |
| Imam, rakaman jelas: Subuh, Maghrib, empat rakaat | 2, 3, 4 | 2, 3, 4 |
| Imam, pembesar suara masjid: Subuh | 2 | 2 |
| Imam, pembesar suara masjid: Maghrib, Isyak, Zuhur, Isyak | 3, 4, 4, 4 | 1, 2, 1, 1 |

Tujuh daripada sebelas tepat. Semua silap ialah **kurang kira** dalam masjid bergema; tiada satu pun terlebih kira. Semua suara ialah lelaki.

Dengan gangguan, pada tiga rakaman solat sendiri:

| Keadaan | Tepat |
|---|---|
| Suara 30 dB lebih perlahan | 3/3 |
| Kipas, sederhana | 3/3 |
| Kipas, kuat | 0/3, kurang 1 |
| Orang lain berbual, perlahan | 1/3, kurang 1 hingga 2 |
| Orang lain berbual, kuat | 0/3 |

Positif palsu: 1 dalam 7 minit perbualan Melayu, 3 dalam 6.7 minit pertuturan Arab, 0 dalam 5 minit bacaan al-Quran. Tiada satu pun Sami'Allah palsu, jadi kiraan tidak terjejas.

## Gabungan

- Setiap pengesan membuat **tuntutan** "rakaat selesai". Selepas satu rakaat disahkan, mesin yang satu lagi diselaraskan, jadi tuntutan lewat untuk rakaat yang sama tidak dikira.
- Jika bercanggah (contoh: kamera melihat dua sujud tetapi suara baru mendengar iktidal), kiraan **ditahan**. Ia disahkan oleh pengesan yang satu lagi, atau apabila badan kekal dalam posisi selepas sujud kedua selama 2.6 saat.
- Jika tiada ucapan didengar langsung, kamera mengira sendiri. Jika satu pengesan gagal, yang satu lagi meneruskan, dan skrin menyatakannya.
- Butang **+** dan **−** sentiasa menang.

## Privasi

- Kamera diminta selepas **Mula** ditekan, tanpa audio. Mikrofon diminta hanya jika suara dipilih.
- Tiada rakaman, simpanan atau penghantaran. Kira-kira 4 saat ciri bunyi terakhir kekal dalam ingatan sahaja.
- Kamera dan mikrofon ditutup apabila selesai, keluar, atau aplikasi ke latar belakang, termasuk jika pengguna keluar semasa tetingkap kebenaran masih terbuka.
- Yang disimpan dalam telefon: pilihan cara mengesan, dan fail model dalam cache.

## Jejak Solat

Hanya lima solat fardu, hanya selepas pengguna menekan pengesahan, hanya jika waktunya sepadan (semasa mula atau tamat), dan hanya jika belum direkod. Tempat mesti sudah ditetapkan dalam Waktu Solat.

## Had versi 1

- Sujud tilawah dan solat duduk tidak disokong. Sujud tilawah tidak ditambah ke dalam kiraan, tetapi ia bukan ciri yang disokong.
- Solat berjemaah tidak disasarkan: kamera membaca seorang sahaja dan boleh tersalah orang.
- Telefon perlu diletakkan di depan tempat sujud. Dari sisi atau belakang belum diuji.
- Kalibrasi perlukan badan berdiri dari kepala hingga kaki, dalam cahaya yang cukup.
- Di bawah kira-kira dua bacaan sesaat, sujud yang singkat boleh terlepas. Skrin memberi amaran.
- Muat turun pertama kira-kira 7 MB, kemudian dari cache.

## Lesen

- MoveNet Lightning dan *speech_embedding*: Google, Apache 2.0. Berat *speech_embedding* diambil daripada penukaran ONNX oleh openWakeWord (kod Apache 2.0; model kata kunci openWakeWord sendiri **tidak** dipakai).
- TensorFlow.js 4.22.0: Apache 2.0 (`pustaka/tfjs/LICENSE`).
- Data latihan: suara Piper (lesen mengikut setiap suara), FLEURS (CC BY 4.0), EveryAyah. Tiada satu pun diedarkan dalam repo ini.
- Rakaman ujian dari archive.org tidak dimasukkan ke dalam repo.

## Ujian

```bash
node ujian/uji_rakaat.mjs        # logik, dan titik badan sebenar daripada AI
python3 ujian/uji_rakaat.py      # antara muka, privasi, kebenaran, dan suara melalui mikrofon tiruan
```

### Senarai semak telefon sebenar (belum dibuat)

- [ ] Lelaki, baju Melayu, solat penuh 2, 3 dan 4 rakaat
- [ ] Wanita, telekung, solat penuh 2, 3 dan 4 rakaat
- [ ] Siang, malam, lampu dari belakang
- [ ] Telefon tegak dan melintang, 1.7 hingga 3.0 m
- [ ] Kamera sahaja, suara sahaja, kedua-duanya
- [ ] Suara perlahan, kipas, orang lain bercakap
- [ ] Telefon tidak terlalu panas selepas 15 minit
- [ ] Panggilan masuk dan skrin terkunci semasa mengira
