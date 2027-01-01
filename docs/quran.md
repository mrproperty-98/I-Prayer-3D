# Mushaf

**Jangan sunting fail dalam `data/quran/`.** Semuanya dijana, dan teksnya disemak perkataan demi perkataan.

## Keputusan pemilik (1 Jan 2027)
Arab sahaja, seperti mushaf biasa, dengan warna tajwid. Tiada rumi atau maksud di sini; maksud hanya dalam bacaan solat. Kitab tafsir mungkin menjadi pilihan kemudian.

## Sumber
- Teks, 15 baris dan 604 halaman: Mushaf Madinah 1441H, daripada [digitalkhatt-js](https://github.com/DigitalKhatt/digitalkhatt-js) (`madina/corpus.json`, `madina/v4.json`).
- Bentuk huruf: fon DigitalKhatt New Madina (OFL). Enjin hurufnya dijalankan semasa membina data, bukan dalam app.
- Warna tajwid: peraturan DigitalKhatt, berdasarkan *at-Tajwid al-Muyassar* (KFGQPC).

## Kenapa huruf dilukis sebagai bentuk
Apabila teks yang sama ditulis terus dengan fon, enjin WebKit (Safari) menggugurkan titik dan baris, dan sorotan warna Chrome memotong sebahagian huruf. Dengan bentuk yang sudah siap, rupa ayat sama di Chrome, Safari dan Firefox.

## Semakan
- Huruf setiap ayat (6236) dibandingkan dengan teks KFGQPC Hafs dan teks Tanzil: sama.
- Baris, syaddah dan tanda waqaf sama dengan KFGQPC Hafs. Tujuh tanda waqaf dalam sumber asal ikut cetakan lama dan diselaraskan dengan cetakan 1441H: 3:78, 3:80, 3:144, 3:176, 4:141, 6:128, 19:38.
- Warna tajwid disilang dengan data tajwid Quran.com. Perbezaan yang tinggal ialah cara menanda hamzah wasal dan hukum ketika berhenti di tengah ayat.
- 2:245 dan 7:69: sad yang dibaca sin ditanda kelabu, seperti mushaf cetak.
- Susunan baris 1441H belum disilang dengan sumber kedua; sempadan halaman sudah.

## Bina semula
```
git clone --depth 1 https://github.com/DigitalKhatt/digitalkhatt-js dk
python3 alat/quran/ambil.py semakan.json
node --max-old-space-size=4000 alat/quran/bina.mjs dk semakan.json
python3 ujian/uji_quran.py semakan.json
```
Jika isi berubah, naikkan nombor versi pada nama fail dalam `bina.mjs` dan `VERSI` dalam `src/quran/mushaf.js`.
