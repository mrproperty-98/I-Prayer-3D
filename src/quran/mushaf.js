// Data dan lukisan halaman mushaf. Huruf sudah disusun semasa membina data (alat/quran/bina.mjs); di sini hanya melukis bentuknya.
// Jangan tukar kepada teks biasa dengan fon: Safari menggugurkan titik dan baris.
import { muatGz, muatJSON } from '../teras/muat.js';

const F = 'data/quran/', JILID = 20, VERSI = 1;
export const LEBAR = 16400, BARIS = 15, HALAMAN = 604;
export const NAMA = `al-Fatihah,al-Baqarah,Ali Imran,an-Nisa',al-Ma'idah,al-An'am,al-A'raf,al-Anfal,at-Taubah,Yunus,Hud,Yusuf,ar-Ra'd,Ibrahim,al-Hijr,an-Nahl,al-Isra',al-Kahfi,Maryam,Taha,al-Anbiya',al-Hajj,al-Mu'minun,an-Nur,al-Furqan,asy-Syu'ara',an-Naml,al-Qasas,al-'Ankabut,ar-Rum,Luqman,as-Sajdah,al-Ahzab,Saba',Fatir,Yasin,as-Saffat,Sad,az-Zumar,Ghafir,Fussilat,asy-Syura,az-Zukhruf,ad-Dukhan,al-Jathiyah,al-Ahqaf,Muhammad,al-Fath,al-Hujurat,Qaf,az-Zariyat,at-Tur,an-Najm,al-Qamar,ar-Rahman,al-Waqi'ah,al-Hadid,al-Mujadalah,al-Hasyr,al-Mumtahanah,as-Saff,al-Jumu'ah,al-Munafiqun,at-Taghabun,at-Talaq,at-Tahrim,al-Mulk,al-Qalam,al-Haqqah,al-Ma'arij,Nuh,al-Jinn,al-Muzzammil,al-Muddaththir,al-Qiyamah,al-Insan,al-Mursalat,an-Naba',an-Nazi'at,'Abasa,at-Takwir,al-Infitar,al-Mutaffifin,al-Insyiqaq,al-Buruj,at-Tariq,al-A'la,al-Ghasyiyah,al-Fajr,al-Balad,asy-Syams,al-Lail,ad-Duha,asy-Syarh,at-Tin,al-'Alaq,al-Qadr,al-Bayyinah,az-Zalzalah,al-'Adiyat,al-Qari'ah,at-Takathur,al-'Asr,al-Humazah,al-Fil,Quraisy,al-Ma'un,al-Kauthar,al-Kafirun,an-Nasr,al-Masad,al-Ikhlas,al-Falaq,an-Nas`.split(',');
// 0 huruf biasa, 1 tidak dibaca, 2 dengung, 3 qalqalah, 4 tebal, 5-8 mad
export const WARNA = { cerah: ['#1f1c17', '#a9a49a', '#00923f', '#0096d6', '#006694', '#a87400', '#e8610c', '#e0007f', '#980000'], gelap: ['#f1ebdd', '#827f77', '#4fd083', '#5cc8ff', '#7fb4e0', '#e3b64f', '#ff9a57', '#ff74bd', '#ff7b70'] };

export class Mushaf {
  constructor() { this.jilid = new Map(); }

  async sedia() { return this.janji ??= (async () => { const [i, b] = await Promise.all([muatJSON(F + 'indeks.json'), muatGz(`${F}bentuk-${VERSI}.json.gz`)]); this.indeks = i; this.bentuk = JSON.parse(new TextDecoder().decode(b)); this.jejak = new Array(this.bentuk.length); return this; })().catch(e => { this.janji = null; throw e; }); }

  async halaman(n) {
    await this.sedia(); const j = Math.floor((n - 1) / JILID);
    if (!this.jilid.has(j)) { const p = muatGz(`${F}jilid-${String(j + 1).padStart(2, '0')}-${VERSI}.bin.gz`).then(b => this.urai(b)); this.jilid.set(j, p); p.catch(() => this.jilid.delete(j)); }
    return (await this.jilid.get(j))[(n - 1) % JILID];
  }

  urai(b) {
    const u = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), v = new DataView(u), k = v.getUint32(0, true), n = v.getUint32(4, true); let o = 8 + k + k % 2, g = 0;
    const id = new Uint16Array(u, o, n), x = new Int16Array(u, o += n * 2, n), y = new Int16Array(u, o += n * 2, n), w = new Uint8Array(u, o += n * 2, n);
    return JSON.parse(new TextDecoder().decode(new Uint8Array(u, 8, k))).map(p => p.map(([jenis, huruf, lebar, a, potong, teks]) => { const b = { jenis, lebar, id, x, y, w, dari: g, hingga: g += huruf }; return jenis ? { ...b, surah: a } : { ...b, sasar: a, potong, teks }; }));
  }

  // ---------- rujukan ----------
  surahAyat(i) { const S = this.indeks.surah; let s = S.length; while (S[--s][1] > i); return [s + 1, i - S[s][1] + 1]; } // ayat ke-i (dari 0) -> [surah, ayat]
  surahHalaman(h) { const S = this.indeks.surah; let s = S.length; while (S[--s][0] > h); return s + 1; } // surah terakhir yang bermula pada atau sebelum halaman ini
  juzuk(h) { const J = this.indeks.juzuk; let j = J.length; while (J[--j][0] > h); return j + 1; }
  async halamanAyat(i) { const [s] = this.surahAyat(i), S = this.indeks.surah; let a = S[s - 1][0], b = (S[s]?.[0] ?? HALAMAN); while (a < b) { const m = (a + b) >> 1, l = await this.ayatHalaman(m); if (l.at(-1) < i) a = m + 1; else b = m; } return a; }
  async ayatHalaman(h) { const l = new Set(); for (const b of await this.halaman(h)) if (!b.jenis) for (const [i] of b.potong) l.add(i); return [...l]; }

  // ---------- lukisan ----------
  // susunan baris: kedudukan dan skala setiap baris dalam piksel CSS
  susun(p, { lebar, tinggi }) {
    const u = lebar / LEBAR, r = Math.max(1560 * u, Math.min(2150 * u, tinggi / BARIS)), jumlah = r * BARIS, atas = (jumlah - p.length * r) / 2;
    return { u, r, tinggi: jumlah, baris: p.map((b, i) => { const had = b.jenis ? LEBAR : Math.max(b.sasar, Math.min(b.lebar, LEBAR)), sx = Math.min(1, had / b.lebar) * (b.jenis === 1 ? 1.06 : 1), sy = b.jenis === 1 ? 1.06 : 1, w = b.lebar * sx; return { b, sx, sy, atas: atas + i * r, kanan: (lebar + w * u) / 2, lebar: w * u }; }) };
  }

  lukis(kanvas, p, { lebar, tinggi, tepi = 0, nisbah = 1, tajwid = true, gelap = false, kini = -1 }) {
    const L = this.susun(p, { lebar, tinggi }), c = kanvas.getContext('2d'), W = gelap ? WARNA.gelap : WARNA.cerah, lw = lebar + tepi * 2;
    kanvas.width = Math.round(lw * nisbah); kanvas.height = Math.round(L.tinggi * nisbah); kanvas.style.width = lw + 'px'; kanvas.style.height = L.tinggi + 'px';
    c.setTransform(nisbah, 0, 0, nisbah, tepi * nisbah, 0);
    for (const { b, atas, kanan, sx } of L.baris) {
      if (b.jenis === 1) { const t = L.r * 0.14, x = 1, y = atas + t / 2, w = lebar - 2, h = L.r - t; c.fillStyle = gelap ? 'rgba(216,189,130,.1)' : 'rgba(83,107,92,.1)'; c.strokeStyle = gelap ? '#a98f5c' : '#B69A64'; c.lineWidth = 1; for (const [d, isi] of [[0, 1], [3, 0]]) { c.beginPath(); c.roundRect(x + d, y + d, w - d * 2, h - d * 2, 7 - d); if (isi) c.fill(); c.stroke(); } }
      if (kini >= 0 && !b.jenis) for (const [i, a, z] of b.potong) if (i === kini) { c.fillStyle = gelap ? 'rgba(127,180,160,.24)' : 'rgba(83,107,92,.17)'; c.beginPath(); c.roundRect(kanan - z * sx * L.u - 1, atas + L.r * 0.03, (z - a) * sx * L.u + 2, L.r * 0.94, 7); c.fill(); }
    }
    for (const { b, atas, kanan, sx, sy } of L.baris) {
      c.save(); c.translate(kanan, atas + L.r * 0.5 + (b.jenis === 1 ? 300 : 400) * L.u); c.scale(L.u * sx, -L.u * sy); let warna = -1;
      for (let i = b.dari; i < b.hingga; i++) {
        const k = b.id[i], w = tajwid && !(b.jenis === 1) ? b.w[i] : 0, dx = b.x[i]; if (w !== warna) c.fillStyle = W[warna = w];
        c.translate(dx, b.y[i]); c.fill(this.jejak[k] ??= new Path2D(this.bentuk[k])); c.translate(0, -b.y[i]);
      }
      c.restore();
    }
    return L;
  }

  // ayat di bawah jari, atau -1
  ayatDi(L, x, y) { for (const { b, atas, kanan, sx } of L.baris) if (!b.jenis && y >= atas && y < atas + L.r) { const q = (kanan - x) / (L.u * sx); return b.potong.find(([, a, z]) => q >= a && q < z)?.[0] ?? -1; } return -1; }
}
