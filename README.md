# iPrayer 3D

Platform pembelajaran solat 3D untuk telefon Android dan desktop. Avatar lelaki dan wanita, 10 posisi solat dengan animasi berasingan, masjid 3D siang dan malam.

Belajar satu posisi demi satu posisi, atau ikut solat penuh lima waktu dari niat hingga salam dengan bacaan.

Jalan terus di GitHub Pages: tiada langkah bina, tiada pelayan, tiada pustaka dari luar. Hanya ayat al-Quran dimuat dari EveryAyah semasa solat penuh.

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
| `src/teras/masjid.js` | Masjid, langit, suasana siang dan malam |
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
| `ujian/uji.py` | Ujian automatik |
| `docs/` | [Tambah model GLB](docs/model-glb.md), [Semakan gerakan](docs/semakan.md), [Status projek](docs/status.md) |

## Gerakan solat

Setiap posisi ialah satu klip animasi yang berasingan dalam GLB. Penerangan merujuk *Klinik Solat YADIM* (2024) dengan nombor muka surat.

Semua gerakan bermula dengan status `dalam_semakan` dan dipaparkan dalam kumpulan berasingan. Ia hanya berpindah ke kumpulan **Disahkan** selepas penyemak meluluskannya. Lihat `docs/semakan.md`.

## Ujian

```bash
pip install playwright && python3 ujian/uji.py
```
