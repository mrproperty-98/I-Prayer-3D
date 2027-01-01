// Bacaan imam ayat demi ayat daripada EveryAyah (perlu internet). Ayat seterusnya dimuat awal supaya tiada jeda panjang.
const PANGKAL = 'https://everyayah.com/data/', tiga = n => String(n).padStart(3, '0');

export class BacaanQuran extends EventTarget {
  constructor({ mushaf, imam }) { super(); this.mushaf = mushaf; this.imam = imam; this.keadaan = 'diam'; this.ayat = -1; this.giliran = 0; } // imam: () => nama folder

  alamat(s, a) { return `${PANGKAL}${this.imam()}/${tiga(s)}${tiga(a)}.mp3`; }
  siar() { this.dispatchEvent(new Event('ubah')); }

  // ambil ayat akan datang dahulu. Satu elemen audio sahaja: iPhone hanya membenarkan elemen yang pernah disentuh pengguna
  awal(url) { const S = this.simpanan ??= new Map(); if (S.has(url)) return; const x = { url: null }; S.set(url, x); fetch(url).then(r => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))).then(b => { if (S.get(url) === x) x.url = URL.createObjectURL(b); }).catch(() => S.delete(url)); for (const k of S.keys()) { if (S.size <= 4) break; URL.revokeObjectURL(S.get(k).url); S.delete(k); } }

  // mesti dipanggil daripada sentuhan pengguna
  async main(i) {
    const g = ++this.giliran, a = this.suara ??= new Audio(), S = this.mushaf.indeks.surah, [s, n] = this.mushaf.surahAyat(i), akhir = S[s - 1][1] + S[s - 1][2] - 1; a.pause();
    // basmalah dibaca dahulu, kecuali al-Fatihah (ayat pertama) dan at-Taubah. Berhenti di hujung surah
    const senarai = [...(n === 1 && s !== 1 && s !== 9 ? [[i, this.alamat(1, 1)]] : []), ...Array.from({ length: akhir - i + 1 }, (_, q) => [i + q, this.alamat(s, n + q)])]; this.keadaan = 'main';
    for (const [q, [ayat, url]] of senarai.entries()) {
      const habis = new Promise((y, x) => { a.onended = y; a.onerror = () => x(new Error('suara')); }); habis.catch(() => {}); a.src = this.simpanan?.get(url)?.url || url; this.ayat = ayat; this.siar();
      try { if (this.keadaan === 'main') await a.play().catch(e => { if (e.name !== 'AbortError') throw e; }); if (g !== this.giliran) return; if (senarai[q + 1]) this.awal(senarai[q + 1][1]); await habis; } catch { if (g === this.giliran) { this.henti(); this.dispatchEvent(new Event('ralat')); } return; }
      if (g !== this.giliran) return;
    }
    this.henti();
  }

  jeda() { if (this.keadaan !== 'main') return; this.keadaan = 'jeda'; this.suara.pause(); this.siar(); }
  sambung() { if (this.keadaan !== 'jeda') return; this.keadaan = 'main'; this.suara.play().catch(() => {}); this.siar(); }
  henti() { this.giliran++; this.suara?.pause(); this.keadaan = 'diam'; this.ayat = -1; this.siar(); }
}
