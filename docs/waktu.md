# Waktu solat, jejak, qada dan azan

## Waktu
`src/ibadah/waktu.js`. Di Malaysia, jadual JAKIM bulan ini (dan bulan depan selepas 15 hari bulan) diambil dari `api.waktusolat.app` dan disimpan dalam telefon. Jika belum ada, `kira.js` mengira dengan kaedah JAKIM; bezanya beberapa minit dan pengguna diberitahu. Luar Malaysia sentiasa dikira dalam telefon mengikut negara.

Lokasi dibundarkan kepada 0.01 darjah sebelum dihantar untuk mencari zon. Di Malaysia hanya kod zon disimpan. Luar Malaysia, koordinat 0.1 darjah disimpan dalam telefon.

## Jejak
`src/ibadah/jejak.js`, kunci `iprayer3d.solat` (`iprayer3d.jejak` ialah kemajuan belajar, jangan dicampur). Setiap hari ialah senarai tanda: `subuh`, `xsubuh` (tertinggal), `uzur`, `s_dhuha` (sunat).
- Hari uzur tidak masuk qada dan tidak memutuskan hari berturut-turut.
- Solat penuh ditanda sendiri hanya jika pengguna memilih **Ikut selepas suara**, menghabiskannya, dan waktu itu waktu sebenar semasa ia bermula. Berlatih pada waktu lain tidak ditanda.

## Azan
`src/ibadah/azan.js`. Disemak setiap 10 saat semasa aplikasi terbuka. Fail `-p` ialah dua takbir pertama. Tidak berbunyi semasa solat atau wirid, atau lebih 90 saat selepas masuk waktu. Kad waktu Subuh tidak menawarkan azan penuh kerana tiada rakaman dengan "as-solatu khairun minan naum".
