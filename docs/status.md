# Status projek

## Fasa 1: siap
- Avatar lelaki dan wanita: 50 tulang, lima jari berangka pada setiap tangan, kuku, garis buku jari dan tapak tangan.
- Kain bergerak mengikut badan, dengan tenunan dan bayang lipatan yang berubah setiap bingkai.
- 10 posisi dengan klip animasi berasingan.
- Masjid 3D dengan cahaya siang dan malam yang dikira dengan Blender Cycles.
- Kamera 360°, zum, 5 sudut, 5 fokus.
- Main, henti, ulang, kelajuan 1×/0.5×/0.25×, seret garis masa, ikut urutan.
- Penerangan setiap posisi dengan rujukan YADIM dan status semakan.
- Sistem model GLB profesional, dengan butang uji dalam aplikasi.
- Prestasi menyesuaikan diri: rentak bingkai sekata pada skrin 90, 120 dan 144 Hz. Tambah `?ukur=1` pada alamat untuk melihat kelajuan sebenar.

## Fasa 2: siap
- Solat penuh lima waktu, dari niat hingga salam, bersambung tanpa langkau. Boleh dijeda.
- Bacaan ringkas atau penuh (iftitah, surah, qunut Subuh, selawat), dengan teks Arab, rumi dan maksud. Teks dan suara disalin daripada I Prayer tanpa diubah.
- Surah rakaat 1 dan 2 boleh dipilih dalam bacaan penuh: al-Ikhlas, al-Kauthar, al-Asr, an-Nasr, asy-Syarh. Asal: al-Kauthar, kemudian al-Ikhlas.
- Ikut selepas suara (ada masa giliran membaca) atau dengar sahaja.
- Ayat al-Quran ialah rakaman imam sebenar melalui EveryAyah; tujuh pilihan imam. Perlu internet. Tanpa internet, teks tetap dipaparkan mengikut masa.
- Gerakan tambahan: qunut, telunjuk semasa syahadah, bangun dari tahiyat awal, salam kanan dan kiri.
- Kamera berpindah sendiri mengikut posisi; masih boleh dipusing dengan jari.

## Fasa 3: siap
- Lima bahasa: Melayu, Inggeris, Mandarin, Tamil dan Arab (kanan ke kiri), dengan niat bersuara dalam bahasa pengguna. Tukar melalui ikon glob.
- Sujud lelaki: tapak tangan sejajar bahu, jauh sedikit dari muka, siku mengepak.
- Avatar dinaik taraf: bukaan telekung bujur dengan dahi terbuka, jahitan dan tenunan halus, cahaya kulit yang hangat, sarung menutup kaki semasa duduk. Badan dan gerakan kekal milik projek ini.

## Fasa 1A, Premium Silver dan Living Haram: siap
- Tema perak, grafit dan obsidian menggantikan hijau sage di seluruh aplikasi. Lobi bergerbang perak dan emas ikut gambar rujukan pemilik (`docs/lobi.md`).
- Avatar clayman: muka arca dengan dahi, pipi, rahang, dagu dan hidung; tiada mata, kening atau mulut. Kulit tanah liat, pakaian porselin mutiara dengan lipatan halus. Rangka dan semua 28 klip sama dengan model asal (beza bawah 0.1 mm, `ujian/uji_rangka.py`).
- Had: lipatan pakaian halus ialah kesan cahaya pada permukaan, bukan simulasi kain baharu.
- Serban (asal) atau songkok boleh dipilih dalam Pakaian.
- Menu avatar: ketuk avatar di lobi untuk tukar jantina, buka Kompas Kiblat atau tasbih.

## Lobi utama: siap
- Lobi dengan Kaabah di hadapan avatar (diuji: kurang 1 darjah dari pusat Kaabah, dalam lobi dan semua 10 posisi).
- Jemaah latar 2D: tawaf lawan arah jam, solat sunat sendiri-sendiri dengan rukun yang berlainan, mengaji, zikir, doa, dan kanak-kanak berlari di belakang mereka. Pakaian hitam dan putih sahaja. Lelaki dan wanita di ruang dan laluan tawaf yang berasingan (keputusan pemilik, 1 Januari 2027).
- Pagi, tengah hari, petang dan malam; ikut waktu solat sebenar (atau jam telefon jika tempat belum ditetapkan), atau pilih sendiri.
- Misi harian, ganjaran, pencapaian dan profil dikira daripada perbuatan sebenar, disimpan dalam telefon sahaja.
- Peralihan lobi ke mod belajar sudah berfungsi. Dewan solat asal boleh dipilih di **Masjid**.

## Wirid dan doa: siap
- Istighfar, wirid, zikir berkira, al-Fatihah, ayat Kursi, kemudian doa. Teks, turutan dan suara lelaki/wanita daripada I Prayer, tidak diubah.
- Doa sendiri: tulis, sunting dan padam. Tiada suara, jadi dipaparkan sebahagian demi sebahagian dengan masa membaca. Draf disimpan semasa menaip.
- Turutan automatik (Allahumma, doa lain dan Rabbi, Rabbana) atau susun sendiri dengan anak panah. Susunan boleh dinamakan dan disimpan.
- Lima susunan doa, 29 doa boleh dipilih sendiri, tiga pembuka dan tiga penutup, zikir 10 atau 33 kali.
- Bermula dari **Doa** di lobi, atau terus selepas salam.
- Duduk berdoa ialah rakaman asal (`doa_duduk` dalam `alat/avatar/klip.py`). Model dibina semula; gerakan sendi klip lama tidak berubah (0 mm).

## Al-Quran: siap
- Mushaf penuh 604 halaman, 15 baris, tulisan Arab sahaja, dengan warna tajwid. 2.3 MB, dibaca tanpa internet selepas dimuat.
- Senarai surah dengan carian, juzuk, penanda dan sambung bacaan. Leret ke kanan untuk halaman seterusnya.
- Bacaan imam ayat demi ayat (perlu internet), ayat yang dibaca disorot dan halaman diselak sendiri.
- Warna tajwid boleh ditutup; latar cerah atau gelap. Cara data dibina dan disemak: `docs/quran.md`.

## Waktu solat, jejak, qada dan azan: siap
- Malaysia: jadual rasmi JAKIM mengikut 60 zon, disimpan dalam telefon. Tanpa internet, kiraan dalam telefon dipakai dahulu dan dinyatakan. Negara lain: dikira dalam telefon mengikut kaedah negara, dengan pilihan Asar Hanafi.
- Jejak lima waktu, hari berturut-turut, kalendar, solat sunat, uzur (avatar wanita) dan senarai qada. Dalam telefon sahaja.
- Solat penuh yang dibaca bersama sampai selesai ditanda sendiri, hanya jika waktunya sama dengan waktu sebenar.
- Azan: 11 rakaman berlesen. Dua takbir bila masuk waktu, semasa aplikasi terbuka sahaja. Azan penuh Subuh sentiasa guna rakaman azan Subuh dari Doha. Butiran: `docs/waktu.md`.

## Pocket Qibla: siap, sensor belum disahkan pada telefon sebenar
- Avatar mengeluarkan kompas 3D dari poket, kamera mendekat, jarum mengikut sensor telefon. Keluar: kompas disimpan semula dan lobi sambung.
- Arah bulatan besar dari lokasi sebenar pengguna ke Kaabah, dibetulkan dari utara magnet ke utara sebenar. Butiran dan had: `docs/poket-kiblat.md`.
- Cara kamera: Kaabah dan anak panah di atas video, dengan renderer yang sama.

## Tasbih dan notifikasi: siap
- Tasbih: zikir selepas solat bersambung (33, 33, 33, tahlil), istighfar, selawat, kiraan bebas, sasaran 33 atau 100, getaran, undur dan jumlah harian. Teks diambil daripada data wirid.
- Notifikasi bila aplikasi ditutup: masuk waktu, peringatan dua kali sehari, qada dan tahajud. Guna pelayan I Prayer (Supabase) tanpa mengubahnya. iPhone perlu ditambah ke Skrin Utama dahulu. Penghantaran sebenar belum disahkan pada telefon.

## Kira Rakaat: kod siap, BELUM diuji pada telefon dan orang sebenar
- Tersembunyi: hanya muncul dengan `?rakaat=1` sehingga ujian telefon sebenar selesai.
- Pilihan keempat dalam menu avatar. Kamera, suara, atau kedua-duanya mengira rakaat semasa pengguna solat sendiri. Semuanya dalam telefon; tiada rakaman dan tiada penghantaran.
- Pepijat beta (rukuk dibaca sujud pada 2.6 m) sudah dibaiki: 46 daripada 46 solat avatar betul pada 1.7 hingga 3.0 m.
- Versi 2: lapan posisi penuh daripada kamera, pilihan mikrofon, penunjuk suara menegak, dan pengesan suara yang dilatih semula untuk kipas.
- Suara, solat sendiri (rakaman sebenar, kipas dicampur secara digital): tepat hingga kipas sederhana, kurang kira apabila kipas kuat. Tidak sesuai dalam masjid bergema. Suara wanita sebenar belum diuji.
- Belum boleh diumumkan kepada umum sebelum ujian dalam `docs/ujian-telefon.md` selesai.
- Had: sujud tilawah dan solat duduk tidak disokong.

## Suasana hidup: siap, belum didengar pada telefon sebenar
- Burung terbang di langit, muzik latar dan bunyi persekitaran, tetapan bunyi, dan susunan baharu untuk telefon melintang. Butiran: `docs/lobi.md`.
- Ujian automatik mengukur isyarat audio sebenar, tetapi keseimbangan bunyi perlu didengar dan dilaras oleh manusia.

## Belum siap
- Al-Quran: kitab tafsir dan terjemahan (fasa akan datang, ikut keputusan pemilik).
- Seni bina serambi dan menara ialah tafsiran ringkas, bukan ukuran tepat Masjidil Haram.
- Fasa 3 belum diuji pada telefon Android sebenar (Fasa 2 sudah diuji pemilik pada Infinix Note 60 Pro dan lancar).
- Avatar masih buatan projek ini, bukan model studio. Model studio berbayar biasanya tidak boleh diletakkan dalam repo umum; semak lesen dahulu (`docs/model-glb.md`).

## Lesen aset
- Waktu solat: JAKIM melalui waktusolat.app. Kiraan: Adhan (MIT), `pustaka/adhan.js`.
- Azan Subuh: Adhan Recordings from Doha, Qatar (Public Domain Mark), doa selepas azan dibuang.
- Rakaman azan: Ali Ahmed Mullah, Hadrawi dan Firas al-Qazzaz CC BY 3.0 (dipotong dan diratakan bunyinya); yang lain CC0 atau domain awam. Pautan sumber ada dalam **Waktu solat > Azan > Kredit rakaman**.
- Mushaf: teks dan susunan KFGQPC melalui DigitalKhatt (MIT); bentuk huruf daripada fon DigitalKhatt New Madina (SIL OFL). `data/quran/LESEN.txt`.
- Lagu kedua dan bunyi suasana lobi: dijana untuk projek ini dengan ElevenLabs (pelan Starter, individu sahaja). Lagu utama Quiet Resolution: dijana pemilik dengan Suno, pelan belum disahkan. Butiran: `alat/bunyi/BACA.md`.
- Kira Rakaat: MoveNet dan speech_embedding (Google, Apache 2.0), TensorFlow.js 4.22.0 (Apache 2.0). Butiran: `docs/rakaat.md`.
- three.js: MIT. Plus Jakarta Sans dan Amiri Quran: SIL OFL.
- Tekstur, masjid dan ikon: dilukis dengan kod dalam repo ini.
- Ayat pada hizam dan sitara Kaabah: pakej `quran-json` (CC BY 4.0), dilukis dengan fon Amiri Quran.
- Badan avatar berasaskan MakeHuman (CC0).
