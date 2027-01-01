// Tempat: Masjidil Haram (lalai) atau dewan solat asal. Dewan solat hanya dimuat apabila dipilih.
export const SUASANA = ['pagi', 'tengah', 'petang', 'malam'];
// s: waktu solat hari ini dalam saat (jika tempat diketahui): pagi dari Subuh, petang dari Asar, malam selepas Maghrib
export const ikutWaktu = (t = new Date(), s = null) => { if (s) { const k = t / 1000; return k < s[0] || k >= s[4] + 900 ? 'malam' : k < s[1] + 10800 ? 'pagi' : k < s[3] ? 'tengah' : 'petang'; } const j = t.getHours() + t.getMinutes() / 60; return j >= 5.5 && j < 10 ? 'pagi' : j >= 10 && j < 16.5 ? 'tengah' : j >= 16.5 && j < 19.4 ? 'petang' : 'malam'; };

export class Tempat {
  constructor({ haram, masjid }) { this.haram = haram; this.masjid = masjid; this.kini = 'haram'; this.mod = 'tengah'; }

  async pilih(t, lapor) {
    if (t === 'dewan') { if (!this.muatDewan) { this.muatDewan = this.masjid.muat('aset/masjid/', lapor); this.muatDewan.catch(() => { this.muatDewan = null; }); } await this.muatDewan; }
    this.kini = t; this.masjid.kumpulan.visible = t === 'dewan'; this.haram.papar(t !== 'dewan'); this.suasana(this.mod, { segera: true });
  }

  suasana(mod, p) { this.mod = mod; if (this.kini === 'dewan') this.masjid.suasana(this.siang ? 'siang' : 'malam'); else this.haram.suasana(mod, p); }
  get siang() { return this.mod !== 'malam'; }
  ikut(c) { (this.kini === 'dewan' ? this.masjid : this.haram).ikut(c); }
  kemaskini(dt, mutu) { if (this.kini !== 'dewan') { this.haram.kemaskini(dt); this.haram.mutu(mutu); } }
}
