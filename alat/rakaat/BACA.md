# Alat Kira Rakaat

Skrip yang membina `aset/rakaat/` dan data ujian. Aplikasi **tidak** memerlukannya. Jalankan dari satu folder kerja kosong di luar repo, dengan `PYTHONPATH` menghala ke folder ini.

## Kamera
1. `kamera_rakam.py 0 1`: avatar solat dirakam dari sudut telefon (1.7 hingga 3.0 m, tiga tinggi telefon, tegak dan melintang, lelaki dan wanita) ke `pose/besar/`.
2. `kamera_titik.mjs`: MoveNet membaca 17 titik badan setiap bingkai (perlu `@tensorflow/tfjs-core`, `-converter`, `-backend-wasm` 4.22.0 dan `jpeg-js`).
3. `kamera_fikstur.py`: pilih siri untuk `ujian/rakaat-titik.json`.

## Suara
1. Muat turun ke folder kerja: `embedding_model.onnx` dan `melspectrogram.onnx` (openWakeWord v0.5.1, model asal Google speech_embedding), suara Piper dalam `suara-piper/`, FLEURS `ms_my` dan `ar_eg` (CC BY 4.0) dalam `fleurs/`, bacaan EveryAyah dalam `quran/`, dan bunyi **ESC-10** (bahagian CC BY daripada ESC-50) bersama `esc50.csv` dalam `esc/`. Baki ESC-50 berlesen bukan komersial dan tidak dipakai.
2. `suara_jana.py 0 4` hingga `3 4` serentak, kemudian `suara_jana.py gabung 4`: sebutan Allahu Akbar, Sami'Allahu liman hamidah, Rabbana lakal hamd dan salam oleh beratus suara sintetik, serta bacaan solat lain sebagai contoh yang **bukan** penanda.
3. `bacaan_jana.py 0 2` dan `1 2`: bacaan qiam, zikir dan tahiyat yang panjang, untuk pengelas jenis bacaan.
4. `suara_set.py 1 10000` dan `bacaan_set.py 1 5500` (dan bahagian lain; 91 ke atas untuk pengesahan): tambah gema, kipas dan penghawa dingin yang dijana, hingar sebenar, jarak, kelantangan dan panjang bacaan. Nisbah suara kepada hingar dari 35 hingga −5 dB.
5. `suara_latih.py` → `m.pt` dan `bacaan_latih.py` → `m_jenis.pt`.
6. `suara_eksport.py m.pt`: tulis kedua-dua pengelas ke `aset/rakaat/`. Kemudian naikkan nama cache `SIMPAN` dalam `src/rakaat/model.js`.
7. `suara_nilai.py fail.mp3`: senaraikan ucapan yang dikesan dalam satu rakaman.

Rakaman dalam `aset/suara/` dan rakaman solat orang sebenar **tidak** dipakai untuk latihan. Ia untuk ujian sahaja. Bacaan qari sebenar juga tidak dipakai sebagai contoh "qiam", supaya pengelas tidak belajar bahawa setiap suara sebenar ialah qiam.
