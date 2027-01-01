# Muka arca (clayman)

Muka avatar diarca daripada kepala MakeHuman (CC0): dahi, pipi, rahang, dagu, batang dan cuping hidung kekal; mata dan mulut ditutup dengan permukaan licin; tiada kening. Hanya mesh kepala diganti. Rangka, 28 klip, tangan, kaki dan kain daripada GLB asal tidak disentuh (`ujian/uji_rangka.py`).

Bina semula, dalam satu folder kerja:
1. `base.obj` MakeHuman sebagai `b.obj`, dan fail `macrodetails/*.target.gz` yang disebut dalam `tukar.py` (repo `makehumancommunity/mpfb2`, CC0).
2. GLB asal (versi `-2` dalam sejarah Git) yang sudah dinyahgzip: `lelaki-asal.glb`, `wanita-asal.glb`.
3. `npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer` dan `pip install numpy scipy pillow trimesh embreex fast-simplification`.
4. `node buka.mjs lelaki-asal.glb lelaki.json` (dan wanita), `python3 tukar.py`, kemudian `node pasang.mjs lelaki-asal.glb lelaki-muka.json lelaki-3.glb` dan `gzip -9`.

Warna dan kilauan tanah liat ditetapkan dalam `tanahLiat` di `src/teras/avatar.js`, jadi boleh diubah tanpa membina semula model.

Rambut lelaki juga dilukis dalam `tambahRambut` pada permukaan kepala (bukan mesh `Rambut` lama, yang kini disorok), jadi ia kelihatan di bawah serban dan songkok. Ubah `GARIS_RAMBUT` untuk garis dahi, jambang dan tengkuk.
