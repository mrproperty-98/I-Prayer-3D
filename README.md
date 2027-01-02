# iPrayer 3D

Platform pembelajaran solat 3D untuk telefon Android dan desktop. Avatar lelaki dan wanita, 10 posisi solat dengan animasi berasingan, menghadap Kaabah di Masjidil Haram dari pagi hingga malam.

Aplikasi dibuka di **lobi**: avatar berdoa menghadap Kaabah, jemaah 2D bertawaf, solat sunat, mengaji dan berzikir di sekelilingnya, dengan waktu solat seterusnya di atas. **Mula Belajar Solat** membawa kamera terus ke mod belajar.

Belajar satu posisi demi satu posisi, atau ikut solat penuh lima waktu dari niat hingga salam dengan bacaan.

Jalan terus di GitHub Pages: tiada langkah bina, tiada pelayan, tiada pustaka dari luar. Hanya ayat al-Quran (EveryAyah) dan jadual waktu solat JAKIM (waktusolat.app) diambil dari internet.

## Cuba di komputer

```bash
python3 -m http.server 8000     # kemudian buka http://localhost:8000
```

## Susunan projek

| Folder | Isi |
|---|---|
| `index.html`, `gaya/` | Halaman dan rupa |
| `src/mula.js` | Titik mula aplikasi |
| `src/teras/pentas.js` | Renderer, bayang, penyesuaian prestasi |
| `src/lobi/` | Lobi: pose doa, kamera, peralihan ke mod belajar, jejak kemajuan |
| `src/quran/` | Mushaf: data dan lukisan halaman, bacaan imam, pembaca |
| `src/solat/wirid.js` | Wirid dan doa selepas solat: pilihan dan susunan |
| `src/rakaat/` | Kira Rakaat: pengesan kamera, pengesan suara dan penyelarasan. Tiada kaitan dengan `src/ibadah/kira.js` (waktu solat) |
| `src/poket/` | Pocket Qibla: kompas 3D, gerakan avatar ke poket dan kamera |
| `src/ibadah/` | Waktu solat, jejak solat, qada, azan, kiblat, tasbih dan notifikasi |
| `sw.js`, `app.webmanifest` | Notifikasi, dan pasang ke Skrin Utama |
| `src/teras/haram.js` | Masjidil Haram: Kaabah, mataf, serambi, langit dan empat suasana |
| `src/teras/jemaah.js` | Jemaah latar 2D (satu panggilan lukis) |
| `src/teras/tempat.js` | Tukar antara Masjidil Haram dan dewan solat |
| `src/teras/masjid.js` | Dewan solat asal, siang dan malam (dimuat hanya apabila dipilih) |
| `src/teras/avatar.js` | Muat dan papar model |
| `src/teras/pemain.js` | Main, henti, ulang, kelajuan, urutan |
| `src/teras/kamera.js` | Pusing 360°, zum, sudut dan fokus |
| `src/teras/sasaran.js` | Pindah gerakan solat ke model GLB profesional |
| `src/solat/` | Solat penuh: susunan langkah, suara dan masa giliran |
| `src/bahasa/` | Lima bahasa; kamus dalam `data/bahasa.json`, dibina oleh `alat/bahasa/kamus.py` |
| `src/antara_muka/` | Panel, butang, ikon |
| `data/solat.json` | Urutan lima waktu, teks bacaan dan senarai imam |
| `aset/suara/` | Rakaman bacaan lelaki dan wanita |
| `data/posisi.json` | Penerangan, rujukan, sudut kamera dan **status semakan** setiap posisi |
| `data/model.json` | Senarai model avatar |
| `aset/` | Model, peta cahaya masjid, gambar posisi |
| `alat/` | Skrip Python/Blender yang membina aset |
| `ujian/` | Ujian automatik: `uji.py` (mod belajar dan solat penuh), `uji_lobi.py` (lobi), `uji_suasana.py` (burung, bunyi dan telefon melintang), `uji_wirid.py` (wirid dan doa), `uji_quran.py` (mushaf), `uji_waktu.py` (waktu solat, jejak, qada dan azan), `uji_poket.py` (Pocket Qibla), `uji_alat.py` (tasbih, notifikasi), `uji_kompas.mjs` (enjin kompas), `uji_rangka.py` (rangka dan klip avatar), `uji_menu.py` (menu avatar), `uji_rakaat.mjs`, `uji_suara.mjs`, `uji_mikrofon.mjs` dan `uji_rakaat.py` (Kira Rakaat) |
| `docs/` | [Lobi dan Masjidil Haram](docs/lobi.md), [Waktu solat dan azan](docs/waktu.md), [Pocket Qibla](docs/poket-kiblat.md), [Kira Rakaat](docs/rakaat.md), [Tambah model GLB](docs/model-glb.md), [Semakan gerakan](docs/semakan.md), [Status projek](docs/status.md) |

## Gerakan solat

Setiap posisi ialah satu klip animasi yang berasingan dalam GLB. Penerangan merujuk *Klinik Solat YADIM* (2024) dengan nombor muka surat.

Semua gerakan bermula dengan status `dalam_semakan` dan dipaparkan dalam kumpulan berasingan. Ia hanya berpindah ke kumpulan **Disahkan** selepas penyemak meluluskannya. Lihat `docs/semakan.md`.

## Ujian

```bash
pip install playwright && python3 ujian/uji.py && python3 ujian/uji_lobi.py && python3 ujian/uji_suasana.py && python3 ujian/uji_wirid.py && python3 ujian/uji_quran.py && python3 ujian/uji_waktu.py && python3 ujian/uji_alat.py && python3 ujian/uji_poket.py && python3 ujian/uji_rangka.py && python3 ujian/uji_menu.py && node ujian/uji_kompas.mjs && node ujian/uji_rakaat.mjs && node ujian/uji_suara.mjs && node ujian/uji_mikrofon.mjs && python3 ujian/uji_rakaat.py
```
