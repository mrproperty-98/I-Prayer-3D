// Kira Rakaat: tertib solat. Dua mesin bebas, satu untuk gerakan kamera dan satu untuk ucapan. Tiada kamera, mikrofon atau DOM.
// Satu rakaat hanya selesai selepas dua sujud yang disahkan dengan duduk di antaranya.

// [id, nama, rakaat, fardu?]. Hanya solat fardu boleh masuk Jejak Solat
export const SOLAT = [['subuh', 'Subuh', 2, true], ['zuhur', 'Zuhur', 4, true], ['asar', 'Asar', 4, true], ['maghrib', 'Maghrib', 3, true], ['isyak', 'Isyak', 4, true], ['sunat', 'Sunat 2 rakaat', 2, false], ['qasar', 'Qasar 2 rakaat', 2, false], ['witir1', 'Witir 1 rakaat', 1, false], ['witir3', 'Witir 3 rakaat', 3, false]];
export const solat = id => { const s = SOLAT.find(x => x[0] === id) || SOLAT[0]; return { id: s[0], nama: s[1], rakaat: s[2], fardu: s[3] }; };

export const F = { qiam: 0, rukuk: 1, iktidal: 2, sujud1: 3, duduk: 4, sujud2: 5, selesai: 6 };

// ---------- gerakan ----------
// Keluaran: 'mula' | 'selesai' | 'batal' (sujud tunggal, contohnya sujud tilawah) | null
export class TertibGerak {
  constructor() { this.semula(); }
  semula(fasa = F.qiam) { this.fasa = fasa; this.rukuk = false; this.y = []; this.masa = 0; }
  get yakin() { return this.y.length ? Math.min(...this.y) : 0; }
  terima(p, t, yakin = 1) {
    const f = this.fasa; this.masa = t;
    if (p === 'sujud') {
      if (f <= F.iktidal) { this.fasa = F.sujud1; this.y = [yakin]; } else if (f === F.duduk) { this.fasa = F.sujud2; this.y.push(yakin); } // selepas rakaat selesai, sujud lagi tanpa berdiri (sujud sahwi) tidak dikira
    } else if (p === 'duduk') {
      if (f === F.sujud1) this.fasa = F.duduk; else if (f === F.sujud2) return this.tamat(F.selesai);
    } else if (p === 'berdiri') {
      if (f === F.sujud2) return this.tamat(F.qiam);
      if (f === F.sujud1 || f === F.duduk) { const r = this.rukuk; this.semula(); this.adaRukuk = r; return 'batal'; }
      if (f === F.rukuk) this.fasa = F.iktidal; else if (f === F.selesai) this.semula();
    } else if (p === 'rukuk') {
      if (f === F.sujud2) return this.tamat(F.selesai); // bangun terus dari sujud kedua: badan melalui bentuk rukuk
      if (f === F.qiam || f === F.selesai) { this.semula(F.rukuk); this.rukuk = true; }
    }
    return null;
  }
  tamat(ke) { const y = this.yakin; this.semula(ke); this.yakinAkhir = y; return 'selesai'; }
}

// ---------- ucapan ----------
// Allahu Akbar disebut 5 hingga 6 kali serakaat, jadi ia TIDAK pernah dikira sebagai rakaat. Penanda rakaat ialah Sami'Allahu liman hamidah atau
// Rabbana lakal hamd (sekali sahaja serakaat). Takbir selepasnya: 1 sujud, 2 duduk, 3 sujud kedua, 4 bangun.
const JEDA = { takbir: 1100, samia: 6000, rabbana: 6000, salam: 900 }; // ucapan sama yang lebih rapat daripada ini ialah gema atau bacaan berganda
const SAMAR = .6;
export class TertibSuara {
  constructor() { this.semula(); this.akhir = {}; }
  semula(n = -1) { this.takbir = n; this.sejak = 0; this.iktidal = 0; this.samar = false; this.y = []; } // takbir: -1 = belum iktidal. samar: iktidal yang didengar kurang jelas
  get yakin() { return this.y.length ? this.y.reduce((a, b) => a + b, 0) / this.y.length * Math.min(1, .5 + this.takbir / 8) : 0; }
  get fasa() { return this.takbir < 0 ? F.qiam : this.takbir >= 4 ? F.selesai : F.iktidal + this.takbir; }
  // Keluaran: 'selesai' | 'lewat' (rakaat lepas baru disahkan oleh iktidal seterusnya) | 'salam' | null
  terima(u, t, yakin = 1) {
    if (t - (this.akhir[u] ?? -1e9) < (JEDA[u] || 0)) return null; this.akhir[u] = t;
    if (u === 'samia' || u === 'rabbana') {
      if (this.takbir === 0 && t - this.sejak < 20000) { this.y.push(yakin); this.iktidal = Math.max(this.iktidal, yakin); if (yakin >= SAMAR) this.samar = false; return null; } // Rabbana selepas Sami'Allah: iktidal yang sama
      if (this.takbir > 0 && this.takbir < 4 && t - this.sejak < 12000) return null; // mustahil dua iktidal serapat ini
      // dua iktidal berturut-turut bermakna satu rakaat sudah berlalu. Bukti minimum: dua takbir di antaranya, atau satu takbir dengan kedua-dua iktidal sangat jelas
      // Iktidal samar mungkin salah dengar semasa qiam, jadi ia digantikan, bukan dikira
      const jelas = yakin >= .88 && this.iktidal >= .88 && t - this.sejak > 25000, lewat = !this.samar && yakin >= SAMAR && this.takbir >= (jelas ? 1 : 2) && this.takbir < 4; if (this.takbir >= 0 && this.takbir < 4 && !lewat && !this.samar) this.ragu = true;
      const y = Math.max(this.yakin, lewat && jelas ? .6 : 0); this.semula(0); this.sejak = t; this.iktidal = yakin; this.samar = yakin < SAMAR; this.y = [yakin]; if (lewat) this.yakinAkhir = y; return lewat ? 'lewat' : null;
    }
    if (u === 'takbir') { if (this.takbir < 0) return null; if (this.takbir < 4) { this.takbir++; this.y.push(yakin); if (this.takbir === 4) { this.yakinAkhir = this.yakin; return 'selesai'; } } else this.takbir++; return null; }
    return u === 'salam' ? 'salam' : null;
  }
}
