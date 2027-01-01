// Antara muka waktu solat: kad di lobi, helaian (Waktu, Jejak, Qada, Azan) dan kad masuk waktu.
import { IKON, IKONL } from './ikon.js';
import { el } from './lobi.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { WAKTU, ZON } from '../ibadah/waktu.js';
import { FARDU, SUNAT, kodHari, hariKod } from '../ibadah/jejak.js';
import { AZAN } from '../ibadah/azan.js';

const t = Bahasa.t, $ = id => document.getElementById(id), LOKAL = { ms: 'ms-MY', en: 'en-GB', zh: 'zh-CN', ta: 'ta-IN-u-nu-latn', ar: 'ar-u-ca-gregory-nu-latn' };
const lokal = () => LOKAL[Bahasa.kini], tarikh = (d, o) => new Intl.DateTimeFormat(lokal(), o).format(d), penuh = { weekday: 'long', day: 'numeric', month: 'long' };
const pautan = (url, teks) => el('a', { href: url, target: '_blank', rel: 'noopener', teks }), A = 'https://archive.org/details/', CC = 'https://creativecommons.org/licenses/by/3.0/';
const KREDIT = [['Ali Ahmed Mullah', [[A + 'IshaAzan14thOct2010ByAliAhmedMullah', 'archive.org'], [CC, 'CC BY 3.0']], 1], ['Hadrawi', [[A + '17thAug2010MaghribAzan', 'archive.org'], [CC, 'CC BY 3.0']], 1], ['Naif, Faisal Noman, Quba: HaramainRecordings.com', [[A + 'MakkahIshaAzan26thSept08bySheikhNaif', 'archive.org']]],
  ['Firas al-Qazzaz: ABO ABD AL RAHMAN', [['https://www.youtube.com/watch?v=-lRKRJT3wUA', 'YouTube'], [CC, 'CC BY 3.0']], 1], ['KLCC: Bryce Fegley', [[A + 'AzanZhurMasjidKlcc', 'archive.org']]], ['Doha dan azan Subuh', [[A + 'adhan.recordings.from.doha.qatar', 'archive.org']]], ['Nisad Efendija: nur-islam', [[A + 'EzanUzivo-NisadEfendija', 'archive.org']]],
  ['Aaqib Azeez: Atcovi', [['https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3', 'Wikimedia Commons']]], ['Moazzambeg Mirza', [[A + 'IshaAzanByMoazzambegMirza07092013', 'archive.org']]]];

const gerbang = () => el('span', { class: 'wGerbang', html: IKONL.gerbang, 'aria-hidden': 'true' }), anak = () => el('span', { class: 'wAnak', html: IKON.maju, 'aria-hidden': 'true' });
export class PanelWaktu {
  constructor(o) { // { waktu, jejak, azan, jantina(), aksi: { solat(w), senyap() } }, panel lobi dipasang kemudian melalui sambung()
    Object.assign(this, o); this.tab = 'waktu'; this.hari = kodHari(); const d = new Date(); this.b = [d.getFullYear(), d.getMonth()];
    for (const x of [this.waktu, this.jejak, this.azan]) x.addEventListener('ubah', () => this.segar());
    this.azan.addEventListener('masuk', e => this.masuk(e.detail)); Bahasa.apabila(() => { this.pil(); this.w && this.masuk(this.w, true); });
    setInterval(() => !document.hidden && this.detik(), 5000); $('wKad').addEventListener('keydown', e => { if (e.key === 'Escape') this.tutupKad(); });
  }
  sambung(panel) { this.panel = panel; this.pil(); }
  // dari notifikasi: tab tertentu
  bukaTab(k) { this.panel.buka('waktu', $('lWaktu')); this.tab = k; this.panel.isi(); }
  get terbuka() { return this.panel?.kini === 'waktu'; }
  segar() { this.pil(); if (this.terbuka) this.panel.isi(); }
  // kiraan undur sahaja ditukar, supaya senarai yang sedang dibuka tidak tertutup
  detik() { const n = this.waktu.seterusnya(), k = n ? n.w + n.t + kodHari() : ''; if (k !== this.kunci) { if (this.hari === this.hariIni) this.hari = kodHari(); this.hariIni = kodHari(); this.kunci = k; if (document.activeElement?.tagName === 'SELECT') this.pil(); else this.segar(); } else if (n) for (const e of document.querySelectorAll('[data-lagi]')) e.textContent = this.lagi(n.t); }

  jam(ms) { return this.waktu.jam(ms, lokal()); }
  lagi(ms) { const m = Math.ceil((ms - Date.now()) / 6e4), j = Math.floor(m / 60); return m < 1 ? t('Sekejap lagi') : !j ? t('{m} minit lagi', { m }) : m % 60 ? t('{j} jam {m} minit lagi', { j, m: m % 60 }) : t('{j} jam lagi', { j }); }
  titik(s) { const h = this.jejak; return el('span', { class: 'wTitik', role: 'img', 'aria-label': t('{n} daripada 5 waktu ditanda hari ini', { n: h.siap(s).length }) }, ...FARDU.map(w => el('i', { class: h.siap(s).includes(w) ? 'ada' : h.tinggal(s).includes(w) ? 'x' : '' }))); }

  pil() {
    const p = $('lWaktu'), n = this.waktu.seterusnya(); if (!p) return; p.classList.toggle('kosong', !n);
    p.replaceChildren(...(n ? [gerbang(), el('span', { class: 'wUtama' }, el('small', { dir: 'auto', teks: `${t('Waktu solat')} (${this.waktu.namaTempat.split(',')[0]})` }), el('span', { class: 'wBaris' }, el('b', { teks: t(WAKTU[n.w]) }), el('b', { teks: this.jam(n.t) }))), el('span', { class: 'wSisa' }, el('small', { 'data-lagi': '', teks: this.lagi(n.t) }), this.titik(kodHari())), anak()] : [gerbang(), el('span', { class: 'wUtama' }, el('b', { teks: t('Waktu solat') }), el('small', { teks: t('Tetapkan tempat anda') })), anak()]));
  }

  // ---------- helaian ----------
  helaian() {
    const n = this.jejak.qada().length, T = [['waktu', 'Waktu'], ['jejak', 'Jejak'], ['qada', 'Qada'], ['azan', 'Azan']];
    return ['Waktu solat', [el('div', { class: 'wTab', role: 'tablist', 'aria-label': t('Waktu solat') }, ...T.map(([k, nama]) => el('button', { role: 'tab', 'data-f': 'w-' + k, 'aria-selected': String(this.tab === k), klik: () => { this.tab = k; this.azan.henti(); this.batal = this.kataAzan = null; this.panel.isi(); $('lIsi').scrollTop = 0; } }, t(nama), k === 'qada' && n ? el('i', { teks: String(n) }) : null))), ...this[this.tab === 'waktu' ? 'tWaktu' : this.tab === 'jejak' ? 'tJejak' : this.tab === 'qada' ? 'tQada' : 'tAzan']().filter(Boolean)]];
  }
  nota(s, x) { return el('p', { class: 'lNota', ...x, teks: t(s) }); }

  senaraiZon() {
    const W = this.waktu, negeri = {}, s = el('select', { class: 'lMasuk', id: 'wZon', 'data-f': 'zon', 'aria-label': t('Pilih zon') }, el('option', { value: '', teks: t('Pilih zon') })); for (const [k, [n, d]] of Object.entries(ZON)) (negeri[n] ||= []).push(el('option', { value: k, teks: d }));
    for (const [n, a] of Object.entries(negeri)) s.append(el('optgroup', { label: n }, ...a)); s.value = W.d.zon || ''; s.onchange = () => { if (s.value) { this.tukar = false; s.blur(); W.tetap({ zon: s.value }); } }; return s;
  }
  pilihTempat(sebab = 'Beritahu tempat anda supaya waktu solat dapat dipaparkan.') {
    const W = this.waktu, s = this.senaraiZon();
    return [this.nota(sebab), el('button', { class: 'lTuntut wLebar', id: 'wLokasi', 'data-f': 'lokasi', disabled: !!W.sibuk, teks: t(W.sibuk ? 'Mencari lokasi' : 'Guna lokasi telefon'), klik: () => W.lokasi().then(ok => { if (ok) this.tukar = false; this.pil(); if (this.panel.kini) this.panel.isi(); }) }), !W.sibuk && W.nota && el('p', { class: 'lKata', role: 'status', teks: t(W.nota) }),
      el('label', { class: 'lMedan' }, el('h3', { teks: t('Atau pilih zon JAKIM (Malaysia)') }), s), this.nota('Lokasi dibundarkan kepada kira-kira 1 km dan dihantar ke waktusolat.app untuk mencari zon sahaja. Pilihan anda disimpan dalam telefon ini.'), this.tukar && el('div', { class: 'lSeg' }, el('button', { teks: t('Batal'), 'data-f': 'batal', klik: () => { this.tukar = false; W.nota = ''; this.panel.isi(); } }))];
  }
  tWaktu() {
    const W = this.waktu; if (!W.ada || this.tukar) return this.pilihTempat();
    const n = W.seterusnya(), s = W.sehari(), h = W.hijri(), kini = W.kini()?.w, hari = kodHari(); if (!n || !s) return [this.nota('Waktu solat tak dapat dikira untuk tempat ini.'), ...this.pilihTempat()];
    return [el('div', { class: 'wNanti' }, el('small', { teks: t(n.hari ? 'Waktu seterusnya, esok' : 'Waktu seterusnya') }), el('div', { class: 'wBesar' }, el('b', { teks: t(WAKTU[n.w]) }), el('b', { teks: this.jam(n.t) })), el('p', { 'data-lagi': '', teks: this.lagi(n.t) })),
      el('div', { class: 'wTempat' }, el('div', {}, el('b', { dir: 'auto', teks: W.namaTempat }), el('small', { teks: [tarikh(new Date(), penuh), h && `${h.d} ${t(h.bulan)} ${h.y}`].filter(Boolean).join(' · ') })), el('button', { class: 'wPaut', 'data-f': 'tukar', teks: t('Tukar tempat'), klik: () => { this.tukar = true; this.panel.isi(); } })),
      el('ul', { class: 'wSenarai' }, ...Object.entries(WAKTU).map(([w, nama], i) => { const f = FARDU.includes(w), ada = this.jejak.siap(hari).includes(w); return el('li', { class: [w === kini ? 'kini' : '', f ? '' : 'luar'].join(' ').trim(), 'aria-current': w === kini ? 'true' : undefined }, el('b', { teks: t(nama) }), el('span', { teks: this.jam(s.t[i] * 1e3) }), f ? el('button', { class: 'lTanda', role: 'checkbox', 'data-f': 'tanda-' + w, 'aria-checked': String(ada), 'aria-label': t('{w}: dah solat', { w: nama }), html: IKON.tanda, klik: () => this.jejak.tetap(hari, w, ada ? '' : 'ya') }) : el('i')); })),
      !W.d.zon && el('div', { class: 'lMedan' }, el('h3', { teks: t('Waktu Asar') }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Waktu Asar') }, ...[[false, 'Syafii'], [true, 'Hanafi']].map(([v, nama]) => el('button', { role: 'radio', 'data-f': 'asar-' + v, 'aria-checked': String(!!W.d.hanafi === v), teks: t(nama), klik: () => W.hanafi(v) })))),
      W.d.zon ? (s.jakim ? el('p', { class: 'lNota' }, t('Waktu solat: JAKIM, melalui') + ' ', pautan('https://waktusolat.app', 'waktusolat.app')) : this.nota('Kiraan app sementara, boleh beza 1 hingga 5 minit daripada JAKIM.')) : el('p', { class: 'lNota', teks: t('Dikira dalam telefon dengan kaedah {k}. Bandingkan dengan masjid tempat anda.', { k: W.kaedah }) })];
  }

  tJejak() {
    const J = this.jejak, [y, m] = this.b, r = J.bulan(y, m), ini = kodHari(), s = this.hari, uz = J.uzur(s), siap = J.siap(s), x = J.tinggal(s), depan = new Date(y, m + 1, 1) > new Date();
    const alih = n => { const d = new Date(y, m + n, 1); this.b = [d.getFullYear(), d.getMonth()]; this.panel.isi(); }, pagi = new Date(y, m, 1).getDay(), lalu = s < ini, kini = this.waktu.ada ? this.waktu.sehari() : null;
    const mula = w => lalu || !kini || kini.t[Object.keys(WAKTU).indexOf(w)] * 1e3 <= Date.now(); // solat hari ini yang belum masuk waktu tidak boleh tertinggal
    return [el('dl', { class: 'lAngka' }, ...[['Hari berturut-turut', J.turut()], ['Solat bulan ini', r.solat], ['Hari lengkap', r.lengkap]].map(([n, v]) => el('div', {}, el('dd', { teks: String(v) }), el('dt', { teks: t(n) })))),
      el('div', { class: 'wBulan' }, el('button', { 'data-f': 'sebelum', 'aria-label': t('Bulan sebelum'), html: IKON.undur, klik: () => alih(-1) }), el('h3', { 'aria-live': 'polite', teks: tarikh(new Date(y, m, 1), { month: 'long', year: 'numeric' }) }), el('button', { 'data-f': 'selepas', 'aria-label': t('Bulan selepas'), html: IKON.maju, disabled: depan, klik: () => alih(1) })),
      el('div', { class: 'wKal' }, ...Array.from({ length: 7 }, (_, i) => el('small', { 'aria-hidden': 'true', teks: tarikh(new Date(2023, 0, 1 + i), { weekday: Bahasa.kini === 'ar' ? 'narrow' : 'short' }) })), ...Array.from({ length: pagi }, () => el('i')), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => { const d = new Date(y, m, i + 1), k = kodHari(d), n = J.siap(k).length, q = J.tinggal(k).length; return el('button', { 'data-f': 'h-' + k, class: [n === 5 ? 'penuh' : '', J.uzur(k) ? 'uzur' : '', q ? 'x' : '', k === ini ? 'ini' : ''].filter(Boolean).join(' '), style: `--n:${n}`, 'aria-pressed': String(k === s), disabled: k > ini, 'aria-label': `${tarikh(d, penuh)}, ${n}/5`, klik: () => { this.hari = k; this.panel.isi(); } }, el('span', { teks: String(i + 1) })); })),
      el('div', { class: 'wHari' }, el('h3', { teks: s === ini ? `${t('Hari ini')}, ${tarikh(hariKod(s), { day: 'numeric', month: 'long' })}` : tarikh(hariKod(s), penuh) }), el('button', { class: 'wPaut', 'data-f': 'semua', teks: t(siap.length + x.length === 5 ? 'Buang semua' : 'Tanda semua'), klik: () => J.semua(s) })),
      el('ul', { class: 'wSolat' }, ...FARDU.map(w => { const a = siap.includes(w), b = x.includes(w); return el('li', {}, el('b', { teks: t(WAKTU[w]) }), el('button', { 'data-f': 'ya-' + w, 'aria-pressed': String(a), teks: t('Dah solat'), klik: () => J.tetap(s, w, a ? '' : 'ya') }), el('button', { class: 'x', 'data-f': 'x-' + w, 'aria-pressed': String(b), disabled: uz || !mula(w), teks: t('Tertinggal'), klik: () => J.tetap(s, w, b ? '' : 'x') })); })),
      (this.jantina() === 'wanita' || uz) && el('div', { class: 'wUzur' }, el('div', {}, el('b', { teks: t('Uzur') }), el('small', { teks: t('Hari uzur tak dikira tertinggal.') })), this.suis('uzur', uz, 'Uzur', () => J.togol(s, 'uzur'))),
      J.sunat.length ? el('div', { class: 'lMedan' }, el('h3', { teks: t('Solat sunat') }), el('div', { class: 'lSeg' }, ...SUNAT.filter(([k]) => J.sunat.includes(k)).map(([k, n]) => el('button', { role: 'checkbox', 'data-f': 's-' + k, 'aria-checked': String(J.hari(s).includes('s_' + k)), teks: t(n) + (r.sunat[k] ? ` · ${r.sunat[k]}` : ''), klik: () => J.togol(s, 's_' + k) })))) : null,
      el('details', { class: 'lDoa wPilih', open: this.bukaSunat }, el('summary', { 'data-f': 'pilihSunat', klik: e => { e.preventDefault(); this.bukaSunat = !this.bukaSunat; this.panel.isi(); } }, el('b', { teks: t('Pilih solat sunat') })), this.bukaSunat && el('div', {}, this.nota('Pilih solat sunat yang anda nak jaga. Ia tak dikira dalam 5 solat fardu.'), el('div', { class: 'lSeg' }, ...SUNAT.map(([k, n]) => el('button', { role: 'checkbox', 'data-f': 'p-' + k, 'aria-checked': String(J.sunat.includes(k)), teks: t(n), klik: () => J.pilihSunat(k) }))))),
      this.nota('Solat yang anda baca bersama avatar sampai selesai ditanda sendiri, kalau waktunya sama dengan waktu sekarang.'), this.nota('Rekod ini disimpan dalam telefon ini sahaja.')];
  }

  tQada() {
    const J = this.jejak, Q = J.qada(), had = 60, b = this.batal;
    return [el('div', { class: 'lJumlah' }, el('b', { teks: String(Q.length) }), el('small', { teks: t('Solat yang perlu diqada') })),
      b && el('div', { class: 'wBatal', role: 'status' }, el('span', { teks: t('{w}, {h} ditanda dah qada.', { w: WAKTU[b[1]], h: tarikh(hariKod(b[0]), { day: 'numeric', month: 'short' }) }) }), el('button', { class: 'wPaut', 'data-f': 'batalQada', teks: t('Batal'), klik: () => { this.batal = null; J.tetap(b[0], b[1], 'x'); } })),
      Q.length ? el('ul', { class: 'wSolat wQada' }, ...Q.slice(0, had).map(([s, w]) => el('li', {}, el('span', {}, el('b', { teks: t(WAKTU[w]) }), el('small', { teks: tarikh(hariKod(s), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) })), el('button', { 'data-f': `q-${s}-${w}`, 'aria-label': `${t('Dah qada')}: ${t(WAKTU[w])}, ${tarikh(hariKod(s), penuh)}`, teks: t('Dah qada'), klik: () => { this.batal = [s, w]; J.tetap(s, w, 'ya'); } })))) : this.nota('Tiada. Kalau ada yang terlepas, tekan Tertinggal pada harinya.'),
      Q.length > had && el('p', { class: 'lNota', teks: t('Dan {n} lagi.', { n: Q.length - had }) }), this.nota('Solat sebelum memeluk Islam tak perlu diqada.')];
  }

  suis(f, b, label, buat) { return el('button', { class: 'wSuis', role: 'switch', 'data-f': f, 'aria-checked': String(!!b), 'aria-label': t(label), klik: buat }, el('i')); }
  async dengar(id, pendek) { this.kataAzan = null; if (this.azan.kini === id) return this.azan.henti(); this.aksi.senyap(); const r = await this.azan.main(id, pendek); if (r === 'gagal') { this.kataAzan = 'Azan tak dapat dimainkan. Semak internet.'; this.segar(); } return r; }
  main(id, nama) { const b = this.azan.kini === id; return el('button', { class: 'wMain', 'data-f': 'main-' + id, 'aria-label': `${t(b ? 'Berhenti' : 'Dengar azan penuh')}: ${nama}`, 'aria-pressed': String(b), html: b ? IKON.henti : IKON.main, klik: () => this.dengar(id) }); }
  tAzan() {
    const Z = this.azan, W = this.waktu;
    return [el('div', { class: 'wUzur' }, el('div', {}, el('b', { teks: t('Bunyikan azan bila masuk waktu') }), el('small', { teks: t('Dua takbir pertama sahaja.') })), this.suis('azanHidup', Z.o.hidup, 'Bunyikan azan bila masuk waktu', () => { const b = !Z.o.hidup; Z.ubah({ hidup: b }); if (b) Z.sedia(Z.fail(Z.o.pilih, true)); })),
      Z.o.hidup && !W.ada && el('div', { class: 'wBatal' }, el('span', { teks: t('Tetapkan tempat anda dahulu supaya app tahu waktu solat.') }), el('button', { class: 'wPaut', 'data-f': 'keTempat', teks: t('Tetapkan'), klik: () => { this.tab = 'waktu'; this.panel.isi(); } })),
      this.nota('Azan berbunyi semasa iPrayer 3D terbuka sahaja. Bila app ditutup, notifikasi akan memberitahu anda.'), el('button', { class: 'wPaut wKiri', 'data-f': 'keNoti', teks: t('Tetapkan notifikasi'), klik: () => this.panel.buka('notifikasi', this.panel.dari) }),
      el('h3', { teks: t('Pilih azan') }), this.kataAzan && el('p', { class: 'lKata', role: 'alert', teks: t(this.kataAzan) }),
      el('ul', { class: 'wAzan' }, ...AZAN.map(([id, nama, info]) => el('li', {}, el('button', { class: 'lBaris', role: 'radio', 'data-f': 'az-' + id, 'aria-checked': String(Z.o.pilih === id), klik: () => Z.ubah({ pilih: id }) }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { teks: nama }), el('small', { teks: t(info) }))), this.main(id, nama)))),
      el('div', { class: 'wSubuh' }, el('div', {}, el('b', { teks: t('Azan Subuh') }), el('small', { teks: t('Doha, Qatar. Dimainkan pada waktu Subuh, apa pun pilihan anda.') })), this.main('subuh', t('Azan Subuh'))),
      el('details', { class: 'lDoa wPilih' }, el('summary', {}, el('b', { teks: t('Kredit rakaman') })), el('div', { class: 'wKredit' }, ...KREDIT.map(([n, l, potong]) => el('p', {}, n + ' · ', ...l.flatMap(([u, k], i) => [i ? ' · ' : '', pautan(u, k)]).filter(Boolean), potong ? ` (${t('dipotong dan diratakan bunyinya')})` : ' · CC0'))))];
  }

  // ---------- kad masuk waktu: dua takbir berbunyi, kemudian pengguna memilih ----------
  async masuk(d, semula) {
    this.w = d; const k = $('wKad'), penuh = d.w === 'subuh' ? 'subuh' : this.azan.o.pilih;
    const tekan = (id, teks, buat, kelas) => el('button', { id, class: kelas, teks, klik: buat });
    k.replaceChildren(el('div', { class: 'wMasuk', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'wKadTajuk' }, el('span', { html: IKON.masjid, 'aria-hidden': 'true' }), el('h2', { id: 'wKadTajuk', teks: t('Telah masuk waktu {w}', { w: d.nama }) }), el('p', { teks: this.waktu.ada ? `${this.jam(d.t ?? Date.now())} · ${this.waktu.namaTempat}` : '' }),
      tekan('wMula', t('Mula solat {w}', { w: d.nama }), () => { this.tutupKad(); this.aksi.solat(d.w); }, 'utama'), tekan('wPenuh', t('Dengar azan penuh'), () => this.dengar(penuh)), tekan('wTutup', t('Tutup'), () => this.tutupKad())));
    if (semula) return; this.sebelum = document.activeElement; k.hidden = false; $('wMula').focus({ preventScroll: true }); this.aksi.senyap(); await this.azan.main(this.azan.o.pilih, true); // jika pelayar menyekat bunyi, kad tetap muncul
  }
  tutupKad() { $('wKad').hidden = true; this.w = null; this.azan.henti(); this.sebelum?.focus?.({ preventScroll: true }); }
}
