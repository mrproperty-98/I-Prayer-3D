# Tambah model GLB profesional

Ada dua cara. Kedua-duanya hanya perlukan satu baris dalam `data/model.json`.

## 1. Model humanoid biasa (paling mudah)

Model daripada Mixamo, Unreal, VRM atau Character Creator. Tidak perlu animasi. `src/teras/sasaran.js` memindahkan gerakan solat kita kepada rangkanya.

Syarat:
- Fail `.glb` dengan *skin* dan rangka humanoid. Tulang jari digalakkan (15 setiap tangan).
- Pose rehat T atau A.
- Cadangan untuk telefon: bawah 60,000 segi tiga, tekstur 1024 atau 2048, bawah 8 MB. Mampatan Meshopt disokong, Draco tidak.

Cuba dahulu tanpa mengubah kod: buka aplikasi, tekan ikon kubus, pilih fail GLB.

Had: badan setiap model berlainan saiz, jadi titik sentuh (dahi, tapak tangan, lutut) mungkin tersasar beberapa sentimeter. Kain model itu juga hanya mengikut tulang. Untuk ketepatan penuh, guna cara 2.

## 2. Model dengan animasi solat sendiri

GLB yang mengandungi klip dengan nama tepat ini dimainkan terus:

`berdiri`, `takbiratul_ihram`, `bersedekap`, `rukuk`, `iktidal`, `sujud`, `duduk_antara_dua_sujud`, `tahiyat_awal`, `tahiyat_akhir`, `salam`

Namakan tulang utama `Hips`, `Head`, `LeftHand`, `RightHand`, `LeftFoot`, `RightFoot`, `LeftLowerArm`, `LeftLowerLeg`, `LeftToes`, `LeftMiddleProximal`, `RightIndexIntermediate` (dan pasangannya) supaya kamera boleh mengikut badan. Avatar menghadap +Z, lantai di Y = 0, unit meter.

## Daftar model

```json
{ "id": "lelaki2", "nama": "Lelaki 2", "jantina": "lelaki", "url": "aset/model/lelaki2.glb" }
```

Fail boleh dimampatkan dengan `gzip -9 model.glb`; tulis `url` berakhir `.glb.gz`.

## Bina semula avatar asal

```bash
python3 alat/avatar/bina_glb.py <avatar.json> <l|p> mentah.glb
alat/avatar/mampat.sh mentah.glb siap.glb && gzip -9 siap.glb
python3 alat/gambar_posisi.py
```

Sumber: `media/avatar/lelaki-7.json` dan `perempuan-8.json` dalam repo I Prayer (private). Tukar nombor pada nama fail model setiap kali isinya berubah, supaya telefon tidak guna salinan lama.

## Muka arca

Model semasa ialah versi `-3`: GLB di atas dengan kepala arca. Langkahnya dalam `alat/avatar/muka/BACA.md`.

## Bina semula masjid

```bash
pip install bpy pyoidn pillow scipy
python3 alat/masjid/corak.py tekstur/
python3 alat/masjid/bina_masjid.py tekstur/ keluar/ 2048 56
python3 alat/masjid/kemas.py keluar/ aset/masjid/
```

Kemudian mampatkan `keluar/masjid_mentah.glb` kepada `aset/masjid/masjid.glb` (`gltf-transform webp`, kemudian `gltf-transform meshopt`).
