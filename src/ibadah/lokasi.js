// Lokasi semasa untuk kiblat. Hanya diminta apabila Pocket Qibla dibuka, dipakai dalam telefon sahaja, tidak disimpan dan tidak dihantar.
// Pengguna boleh menukar sumber: GPS atau zon JAKIM. Hanya pilihan sumber itu (gps atau zon) diingat.
// keadaan: kosong, zon (zon dipilih sendiri, GPS tidak diminta), mencari, ada, ditolak, tiada (GPS mati atau tidak disokong), lambat (tamat masa)
export class Lokasi extends EventTarget {
  constructor(waktu) { super(); this.waktu = waktu; this.keadaan = 'kosong'; this.gps = null; this.sumber = waktu.ingat?.baca('kiblat.sumber', 'gps') === 'zon' ? 'zon' : 'gps'; }
  pilih(s) { this.sumber = s; this.waktu.ingat?.tulis('kiblat.sumber', s); }
  mula() { return this.sumber === 'zon' && this.waktu.koordinat ? this.gunaZon() : this.cari(); }
  gunaZon() { this.giliran = (this.giliran || 0) + 1; this.gps = null; this.pilih('zon'); this.tukar('zon'); }
  gunaGps() { this.pilih('gps'); if (this.keadaan === 'mencari') this.keadaan = 'kosong'; return this.cari(); }

  // koordinat yang dipakai: GPS, atau pusat zon waktu solat yang dipilih pengguna (ditanda sebagai anggaran)
  get titik() { if (this.gps) return { ...this.gps, jenis: 'gps' }; const z = this.waktu.koordinat; return z ? { lat: z[0], lon: z[1], jenis: 'zon' } : null; }
  tukar(k) { this.keadaan = k; this.dispatchEvent(new Event('ubah')); }

  ambil(o) { return new Promise((y, x) => { if (!navigator.geolocation) return x({ code: 2 }); navigator.geolocation.getCurrentPosition(p => y(p.coords), x, o); }); }
  async cari() {
    if (this.keadaan === 'mencari') return; const n = this.giliran = (this.giliran || 0) + 1; this.tukar('mencari'); let c = null, e = null;
    try { c = await this.ambil({ enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); } catch (r) { e = r; }
    if (!c && e.code === 3 && n === this.giliran) try { c = await this.ambil({ enableHighAccuracy: false, timeout: 10000, maximumAge: 6e5 }); } catch (r) { e = r; } // dalam bangunan: guna rangkaian
    if (n !== this.giliran) return;
    if (c && Number.isFinite(c.latitude) && Number.isFinite(c.longitude)) { this.gps = { lat: c.latitude, lon: c.longitude, ralat: Number.isFinite(c.accuracy) ? c.accuracy : null }; return this.tukar('ada'); }
    this.tukar(e?.code === 1 ? 'ditolak' : e?.code === 3 ? 'lambat' : 'tiada');
  }
  lupa() { this.giliran = (this.giliran || 0) + 1; this.gps = null; this.keadaan = 'kosong'; }
}
