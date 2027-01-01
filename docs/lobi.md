# Lobi dan Masjidil Haram

## Arah kiblat
Avatar sentiasa di (0, 0, 0) menghadap +Z. Pusat Kaabah ialah `KIBLAT` = (0, 0, 40) dalam `src/teras/haram.js`. Jangan pusing avatar atau alih Kaabah berasingan; `ujian/uji_lobi.py` akan gagal jika badan tersasar.

Tempat avatar ialah di hadapan penjuru Hajar Aswad dan muka pintu, jadi tawaf nampak bergerak dari kiri ke kanan di hadapannya dan Hijr Ismail di sebelah kanan.

## Tema: Premium Silver
Warna rasmi ditetapkan sekali sahaja, di bahagian atas `gaya/lobi.css`: perak `#C4C7CE`, grafit `#252832`, obsidian `#17191E`, mutiara `#E6E3DC`, emas champagne `#B69A64`, kelabu `#858A95`. Permukaan gelap, tindakan dan pilihan aktif perak, emas untuk aksen kecil sahaja. Siang dan malam guna warna antara muka yang sama. Teks kecil guna `--halus`, kelabu yang lebih cerah supaya boleh dibaca. Kiswah Kaabah tidak diubah; sejadah ialah grafit, perak dan emas.

## Susunan lobi
- Atas: logo, profil dan tahap, tetapan, siang/malam. Di tengah: satu plat waktu solat, kiblat dan tasbih.
- Kiri: Misi Harian, Ganjaran, Pencapaian. Kanan: Pakaian, Masjid, Tetapan. Setiap sisi ialah satu panji, bukan kad berasingan.
- `Lobi.gubahan()` mengecilkan atau menganjak babak sehingga seluruh Kaabah bebas daripada plat dan panji. `ujian/uji_lobi.py` menyemaknya pada 11 saiz skrin.

## Jemaah
Semua susunan ada di bahagian atas `src/teras/jemaah.js`. Dari Kaabah: tawaf (lelaki jejari hingga 19.9 m, wanita 21.5 m ke atas), orang solat sunat (24 hingga 27 m), orang duduk, kemudian kanak-kanak berlari paling belakang. Tiada sesiapa melintas di hadapan orang solat.
- `SEMPADAN`: ruang lelaki dan wanita, dengan ruang kosong di tengah. Sisi bertukar apabila avatar wanita dipilih, supaya avatar sentiasa di sisi yang sama jantina.
- `SOLAT`: urutan helaian dua rakaat. Setiap orang bermula pada saat dan kelajuan yang berlainan.
- Kanak-kanak ialah watak ringkas tanpa wajah, dibina dalam `alat/haram/jemaah.html` kerana kain avatar dibuat untuk gerakan solat sahaja.

Sprite dibina daripada avatar clayman yang sama (`alat/haram/jemaah.py`), jadi rupa latar dan avatar utama sepadan. Kira-kira 110 orang bertawaf; bilangan dan jarak dikurangkan pada Fasa 1A supaya lobi tenang dan tiada sesiapa rapat di kepala avatar.

## Cahaya
Bulan diletakkan oleh `Lobi.susun()` di ruang langit yang kosong bagi setiap saiz skrin, jadi ia tidak terselindung di belakang Kaabah atau plat.

Setiap gambar bangunan ada dua fail: `nama.webp` (warna) dan `nama_c.webp` (R cahaya langit, G matahari, B lampu malam). Shader mencampurkannya mengikut `SUASANA_HARAM`, jadi tiada lampu tambahan dan pertukaran suasana sentiasa lancar.

## Titik sambungan
- `lobi.masuk({ segera })`, `lobi.keluar(sudut)`: masuk dan keluar lobi. `keluar` memudarkan jemaah, membangunkan avatar dengan klip `bangun_awal`, menggerakkan kamera, kemudian menyiarkan `keluar`.
- `mulaBelajar()` dan `keLobi()` dalam `src/mula.js` menyambungkannya dengan antara muka.
- `#belajar` pada alamat membuka mod belajar terus.
- Avatar duduk berdoa dengan klip asal `doa_duduk`. Nafas dan bukaan lengan ditambah di atas klip di lobi sahaja (`Avatar.bernafas`); klip solat tidak diubah.

## Prestasi
Mutu permulaan ikut kad grafik (`kadGrafik` dalam `src/teras/pentas.js`): telefon dan laptop tidak dikenali 1, laptop grafik kongsi 2, kad grafik berasingan 0, tiada kad grafik 4. Ia turun sendiri apabila perlahan, dan naik semula sehingga mutu permulaan selepas lama lancar. Jumlah piksel dihadkan supaya skrin besar tidak membebankan laptop.

Tahap mutu 0 hingga 2: pantulan marmar dan semua jemaah. Tahap 3 ke atas: tiada pantulan, separuh jemaah. Lobi yang tenang dilukis 30 bingkai/s pada telefon. Tambah `?ukur=1` pada alamat untuk melihat kelajuan sebenar.

## Bina semula aset
```bash
pip install bpy pyoidn pillow scipy playwright && npm i quran-json
cd alat/haram
python3 seni_kiswah.py node_modules/quran-json/dist/quran.json seni/   # kiswah dan sejadah (sejadah.png -> aset/haram/sejadah.webp)
python3 bina_haram.py seni/ kad/ 32                                    # Blender Cycles, kira-kira 20 minit
python3 kemas.py kad/ ../../aset/haram                                 # WebP dan cahaya lantai
python3 jemaah.py                                                      # sprite jemaah daripada avatar sendiri
```

## Wirid
`data/wirid.json` dan suaranya dijana oleh `python3 alat/wirid/bina.py <repo i-prayer> kamus.json`, kemudian `python3 alat/bahasa/kamus.py kamus.json`. Jangan sunting teks bacaan terus dalam JSON.

Surah pilihan dan masa rakaman setiap imam dijana oleh `python3 alat/solat/surah.py <repo i-prayer>`. Pilihan, susunan dan doa pengguna disimpan dalam `iprayer3d.wirid`; draf borang dalam `iprayer3d.draf`.
