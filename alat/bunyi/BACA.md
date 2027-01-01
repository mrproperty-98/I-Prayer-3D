# Bunyi suasana lobi

Semua rakaman asal dijana khas untuk iPrayer 3D pada 1 Januari 2027 dengan akaun ElevenLabs pemilik projek (pelan Starter). Tiada lagu atau rakaman orang lain digunakan.

**Lesen muzik** (syarat ElevenLabs Music disemak 1 Januari 2027, https://elevenlabs.io/music-terms): pelan Starter membenarkan kegunaan komersial tanpa kredit, tetapi untuk **individu sahaja**. Filem, TV, radio, permainan studio dan pengedaran di platform penstriman tidak dibenarkan. Jika iPrayer 3D dikendalikan oleh syarikat atau organisasi, semak pelan yang layak dan jana semula muzik jika perlu. Muzik boleh ditukar dengan menggantikan `aset/suasana/muzik.mp3`.

| Fail | Model | Arahan (ringkas) |
| --- | --- | --- |
| `muzik` | `eleven_music_v2_5`, instrumental, 96 s | Ambien sangat perlahan: pad tali lembut, ney, petikan oud jauh, tiada dram, tiada vokal |
| `kicau` | `eleven_text_to_sound_v3` | Kicauan burung pipit dan merbah, pelbagai frasa |
| `merpati` | `eleven_text_to_sound_v3` | Dekut merpati dari jauh di dataran terbuka |
| `langkah` | `eleven_text_to_sound_v3` | Seorang berjalan perlahan, selipar kulit di atas marmar |
| `budak` | `eleven_text_to_sound_v3` | Kanak-kanak bermain riang dari jauh, tiada jeritan |
| `angin` | `eleven_text_to_sound_v3`, gelung | Angin lembut di ruang terbuka |
| `jemaah` | `eleven_text_to_sound_v3`, gelung, 30 s | Dengung perlahan ribuan jemaah di dataran marmar, tiada perkataan yang jelas |
| `jauh` | `eleven_text_to_sound_v3`, 24 s | Sekawan burung layang-layang dan pipit tinggi di langit, dari jauh |

`python3 alat/bunyi/olah.py <folder rakaman asal>` menghasilkan `aset/suasana/*.mp3` dan `data/suasana.json`:

- **muzik**: kemasukan seruling yang mendadak diratakan, nada tinggi dilembutkan, gema ditambah, pudar di kedua-dua hujung.
- **angin**: gelung dengan sambungan bertindih. Titik gelung dalam `suasana.json` mengelak kelewatan mp3.
- **jemaah**: gelung seperti angin, aras diratakan. **jauh**: enam potongan sekawan burung. Kedua-duanya boleh diolah sendiri dengan `python3 alat/bunyi/olah.py <folder> haram`.
- **burung, langkah, budak**: desis dibuang, dipotong kepada klip pendek dan disamakan kekuatan. Setiap tapak kaki ialah klip berasingan, jadi rentak berjalan disusun semasa main.

Rakaman asal tidak disimpan dalam repo. Aras dan jarak masa main ada dalam `src/lobi/bunyi.js`.
