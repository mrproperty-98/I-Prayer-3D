# Alat Kira Rakaat

Skrip yang membina `aset/rakaat/` dan data ujian. Aplikasi **tidak** memerlukannya. Jalankan dari satu folder kerja kosong di luar repo, dengan `PYTHONPATH` menghala ke folder ini.

## Kamera
1. `kamera_rakam.py 0 1`: avatar solat dirakam dari sudut telefon (1.7 hingga 3.0 m, tiga tinggi telefon, tegak dan melintang, lelaki dan wanita) ke `pose/besar/`.
2. `kamera_titik.mjs`: MoveNet membaca 17 titik badan setiap bingkai (perlu `@tensorflow/tfjs-core`, `-converter`, `-backend-wasm` 4.22.0 dan `jpeg-js`).
3. `kamera_fikstur.py`: pilih siri untuk `ujian/rakaat-titik.json`.

## Suara
1. Muat turun ke folder kerja: `embedding_model.onnx` dan `melspectrogram.onnx` (openWakeWord v0.5.1, model asal Google speech_embedding), suara Piper dalam `suara-piper/`, FLEURS `ms_my` dan `ar_eg` (CC BY 4.0) dalam `fleurs/`, dan bacaan EveryAyah dalam `quran/`.
2. `suara_jana.py 0`: sebutan Allahu Akbar, Sami'Allahu liman hamidah, Rabbana lakal hamd dan salam oleh lebih 900 suara sintetik, serta bacaan solat lain sebagai contoh yang **bukan** penanda.
3. `suara_set.py 1 9000` (dan bahagian lain; 91 ke atas untuk pengesahan): tambah gema, hingar, jarak, kelantangan dan panjang bacaan.
4. `suara_latih.py`, kemudian `suara_eksport.py m.pt`: latih dan tulis `aset/rakaat/suara.bin`.
5. `suara_nilai.py fail.mp3`: senaraikan ucapan yang dikesan dalam satu rakaman.

Rakaman dalam `aset/suara/` dan rakaman solat orang sebenar **tidak** dipakai untuk latihan. Ia untuk ujian sahaja.
