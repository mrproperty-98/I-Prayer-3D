# Kira Rakaat (versi 2)

Alat bantu mengira rakaat semasa pengguna solat sendiri. Dua pengesan bebas, kamera dan suara, boleh dipakai berasingan atau bersama. Ia ciri berasingan: enjin animasi solat 3D (`src/teras/`, `src/solat/`), model avatar, bacaan, `data/posisi.json` dan kompas tidak disentuh.

Dibuka dari **menu avatar di lobi**, pilihan keempat.

**Tersembunyi buat masa ini.** Pilihan itu hanya muncul apabila alamat mengandungi `?rakaat=1`. Selepas senarai semak telefon sebenar selesai, buang penapis `DIUJI` dalam `src/antara_muka/menu.js`.

## Status

| Perkara | Status |
|---|---|
| Logik, antara muka, privasi | Lulus ujian automatik |
| Kamera pada avatar 3D, 1.7 hingga 3.0 m | Lulus, lihat jadual di bawah |
| Lapan posisi penuh pada avatar | 12 daripada 12, mengikut urutan |
| Suara pada rakaman solat orang sebenar, dengan kipas dan perbualan dicampur | Lihat jadual di bawah |
| **Telefon sebenar (Infinix Note 60 Pro), orang sebenar di depan kamera** | **Belum diuji** |
| **Baju Melayu, telekung, cahaya siang dan malam** | **Belum diuji** |
| **Suara wanita sebenar** | **Belum diuji** (hanya rakaman dalam aplikasi) |

Jangan umumkan ciri ini kepada umum sebelum baris "belum diuji" selesai.

## Susunan kod

| Fail | Tugas |
|---|---|
| `src/rakaat/posisi.js` | 17 titik badan → berdiri, rukuk, duduk, sujud. Kalibrasi, kestabilan masa, kawasan potong |
| `src/rakaat/akal.js` | Tertib solat: `TertibGerak` (kamera) dan `TertibSuara` (ucapan), dua mesin bebas |
| `src/rakaat/penyelarasan.js` | Gabungan kedua-duanya, satu kiraan |
| `src/rakaat/kamera.js` | Kebenaran, kamera depan, tutup kamera |
| `src/rakaat/model.js` | Muat MoveNet, cache, pilih enjin yang lebih laju (WASM atau WebGL) |
| `src/rakaat/mikrofon.js` | Pilih, buka dan tutup mikrofon; terputus dan disenyapkan |
| `src/rakaat/suara.js`, `tangkap.js`, `pekerja-suara.js` | AudioWorklet dan skor ucapan dalam pekerja |
| `src/rakaat/putusan.js` | Skor → ucapan, jenis bacaan dan status |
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

### Lapan posisi penuh

Kamera membezakan empat bentuk badan: berdiri, rukuk, duduk, sujud. Lapan posisi dinamakan daripada bentuk **dan** tertib (`posisiPenuh` dalam `penyelarasan.js`):

| Posisi | Bagaimana dikenali |
|---|---|
| Qiam | berdiri, sebelum rukuk |
| Rukuk | kepala dan bahu turun separuh, lutut lurus |
| Iktidal | berdiri selepas rukuk |
| Sujud pertama, sujud kedua | kepala dan bahu kedua-duanya rendah; kedudukan dalam tertib |
| Duduk antara dua sujud | duduk selepas sujud pertama |
| Tahiyat awal, tahiyat akhir | duduk selepas sujud kedua, pada rakaat kedua atau terakhir |
| Salam | kepala menoleh ke sisi semasa tahiyat akhir |

Peralihan yang jarang berlaku perlu lebih banyak bacaan yang sepakat sebelum diterima. Jika tidak pasti, posisi terakhir yang pasti dikekalkan. Kesemua lapan posisi dinamakan dalam urutan yang betul pada 12 daripada 12 rakaman avatar. Menoleh dikenali daripada hidung dan telinga, jadi telekung mungkin menjejaskannya; **belum diuji pada orang**.

## Mikrofon

`src/rakaat/mikrofon.js` meminta mono dengan penapis gema, hingar dan aras automatik. Selepas kebenaran diberi, peranti disenaraikan dan mikrofon terbina dalam dipilih **jika pelayar membenarkannya**. Chrome Android selalunya hanya memberi satu laluan "default" atau menukar sendiri antara mikrofon, jadi aplikasi menerima mikrofon itu dan tidak mendakwa telah memilihnya. Jika mikrofon terputus, kiraan kekal dan aplikasi cuba menyambung semula.

`?penapis=0` mematikan penapis pelayar, untuk perbandingan pada telefon sahaja.

## Suara

Teknologi: pengesan kata kunci kecil dalam telefon, bukan pengecaman pertuturan penuh. Bunyi 16 kHz → spektrum mel → model benam Google *speech_embedding* → dua pengelas kecil projek ini. 1.8 MB.

- **Ucapan**: takbir, sami'allah, rabbana, salam, atau lain.
- **Jenis bacaan**: hingar, perbualan, qiam, zikir, tahiyat.

Pekerja hanya memberi skor setiap 160 ms. `putusan.js` membuat keputusan, jadi ia boleh diuji tanpa mikrofon.

Pilihan yang ditolak: **Web Speech API** (Chrome menghantar audio ke pelayan), **Vosk Arab** (melebihi 150 MB) dan **Whisper** (berat untuk dijalankan berterusan semasa solat).

**Takbir tidak pernah dikira sebagai rakaat.** Penanda rakaat ialah Sami'Allahu liman hamidah atau Rabbana lakal hamd, yang disebut sekali serakaat. Selepasnya: takbir 1 sujud, 2 duduk, 3 sujud kedua, 4 bangun → rakaat selesai. Jika ada takbir yang terlepas, rakaat itu disahkan oleh bacaan berterusan (qiam atau tahiyat), iktidal seterusnya, atau salam pada rakaat akhir.

**Konteks.** Ambang setiap ucapan mengikut tempatnya dalam solat: yang dijangka lebih mudah diterima, yang mustahil perlu sangat jelas. Sami'Allah yang samar (35% hingga 60%) hanya diterima jika takbir yang jelas menyusul dalam 2 hingga 12 saat, dan ia tidak boleh mengesahkan rakaat sebelumnya. Dua tuntutan suara dalam 12 saat ialah rakaat yang sama. Salam kepada Nabi dalam tahiyat awal tidak menamatkan solat.

**Suara sahaja** memaparkan nama bacaan yang didengar, bukan posisi badan.

### Penunjuk

Tiang di tepi skrin hanya muncul jika suara dihidupkan. Isiannya ialah **keyakinan pengesanan**, bukan kelantangan: Mendengar, Dikesan, Kurang jelas, Terlalu bising, Tiada bunyi.

### Latihan

Suara sintetik (Piper) dengan gema, kelantangan dan panjang bacaan yang berbeza; kipas dan penghawa dingin yang dijana, dan bunyi ESC-10, sehingga hingar 5 dB **lebih kuat** daripada suara; serta al-Quran dan perbualan Melayu dan Arab sebagai contoh bukan penanda.

### Keputusan: solat sendiri, tiga rakaman orang sebenar

Ini kegunaan yang disasarkan. Subuh, Maghrib dan empat rakaat oleh seorang lelaki. Gangguan dicampur secara digital, jadi ini **simulasi**. Aras ialah suara berbanding gangguan. Rakaman ini tidak dipakai untuk latihan, tetapi peraturan tertib ditala semasa melihatnya, jadi angka ini mungkin sedikit optimistik.

| Keadaan | Model lama | Sekarang |
|---|---|---|
| Bersih | 3/3 | **3/3** |
| Suara 30 dB lebih perlahan | 3/3 | **3/3** |
| Kipas sederhana (+15 dB) | 1/3 | **3/3** |
| Kipas kuat (+8 dB) | 0/3 | **2/3**, kurang 1 |
| Kipas sangat kuat (+3 dB) | 0/3 | **0/3** |
| Orang berbual (+15 dB) | 1/3 | **3/3** |
| Orang berbual kuat (+6 dB) | 0/3 | **1/3** |

Tiada satu pun lebih kira, dan nombor tidak pernah mendahului rakaat sebenar.

**Aplikasi penuh melalui mikrofon tiruan Chrome, kipas +12 dB.** Penapis hingar Chrome (komputer) tidak membantu di sini:

| Rakaman | Penapis hidup (tetapan asal) | Penapis mati (`?penapis=0`) |
|---|---|---|
| Subuh | 1/2 | 2/2 |
| Maghrib | 3/3 | 3/3 |

Dua rakaman tidak cukup untuk menukar tetapan asal, dan penapis telefon berbeza daripada komputer. Bandingkan pada telefon.

Kos: kira-kira 13 ms kiraan setiap 160 ms pada komputer ujian. Belum diukur pada telefon.

**Kipas sahaja**: 0 ucapan palsu dalam 6 minit, enam jenis kipas, untuk model lama dan baharu. Masalah kipas ialah ucapan yang **terlepas**, bukan ucapan palsu.

Perbualan Melayu: 0 palsu dalam 5 minit. Al-Quran sebenar, 9 minit: satu Sami'Allah palsu.

**Imam dalam masjid bergema** (5 rakaman Isyak): 0/5, kurang 1 hingga 4. Dalam tiga daripada 35 ujian gangguan, nombor bertukar sebelum masanya. Solat berjemaah tidak disasarkan; jangan guna suara sahaja di masjid.

**Jenis bacaan** pada bacaan tahiyat orang sebenar: dinamakan "tahiyat" kira-kira satu pertiga masa, hampir tidak pernah dinamakan qiam atau zikir. Qiam dan zikir orang sebenar selalunya tidak dinamakan. Sebab itu ia hanya bukti tambahan dan tidak pernah mengira sendirian.

Semua suara sebenar ialah lelaki. Suara wanita hanya diuji dengan rakaman dalam aplikasi.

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
- Data latihan: suara Piper (lesen mengikut setiap suara), FLEURS (CC BY 4.0), EveryAyah, ESC-10 (CC BY). Tiada satu pun diedarkan dalam repo ini.
- Rakaman ujian dari archive.org tidak dimasukkan ke dalam repo.

## Ujian

```bash
node ujian/uji_rakaat.mjs        # logik, dan titik badan sebenar daripada AI
node ujian/uji_suara.mjs         # keputusan suara: status, konteks, tekanan rawak
node ujian/uji_mikrofon.mjs      # pilihan dan kegagalan mikrofon
python3 ujian/uji_rakaat.py      # antara muka, privasi, kebenaran, dan suara melalui mikrofon tiruan
```

### Ujian telefon sebenar (belum dibuat)

Ikut `docs/ujian-telefon.md`. Jangan buang `?rakaat=1` sebelum ia selesai.
