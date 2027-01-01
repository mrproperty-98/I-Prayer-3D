// Klip tambahan untuk lobi dan wirid, dirangkai daripada rakaman yang sudah ada dalam model. Tiada gerakan direka.
//   turun_duduk  "bangun_awal" dimainkan songsang: dari berdiri ke duduk
//   turun_doa    "doa_duduk" dimainkan songsang: tangan turun selepas berdoa
import { AnimationClip } from 'three';

const songsang = (t, tempoh) => { const n = t.getValueSize(), k = t.clone(), b = t.times.length, v = new t.values.constructor(t.values.length); k.times = Float32Array.from({ length: b }, (_, i) => tempoh - t.times[b - 1 - i]); for (let i = 0; i < b; i++) v.set(t.values.subarray((b - 1 - i) * n, (b - i) * n), i * n); k.values = v; return k; };

export function tambahKlipDuduk(klip) {
  for (const [baru, asal] of [['turun_duduk', 'bangun_awal'], ['turun_doa', 'doa_duduk']]) { const a = klip.get(asal); if (a) klip.set(baru, new AnimationClip(baru, a.duration, a.tracks.map(t => songsang(t, a.duration)))); }
}
