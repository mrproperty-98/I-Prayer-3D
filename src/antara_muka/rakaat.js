// Antara muka Kira Rakaat: persediaan, kalibrasi skrin penuh, sedia, kiraan dan pengesahan. Logik kiraan ada dalam src/rakaat/.
import { el } from './lobi.js';
import { IKON } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { kodHari } from '../ibadah/jejak.js';
import { SOLAT, solat } from '../rakaat/akal.js';
import { Kalibrasi, PengesanPosisi, kotak } from '../rakaat/posisi.js';
import { Penyelaras } from '../rakaat/penyelarasan.js';
import { KameraRakaat } from '../rakaat/kamera.js';
import { PengesanSuara } from '../rakaat/suara.js';
import { skorPeranti } from '../rakaat/mikrofon.js';
import { ModelPosisi } from '../rakaat/model.js';

const t = Bahasa.t, $ = id => document.getElementById(id), tulis = (e, s) => { if (e && e.textContent !== s) e.textContent = s; };
const CARA = [['dua', 'Kamera dan suara', 'Dua pengesan saling menyemak.'], ['kamera', 'Kamera sahaja', 'Sesuai jika anda solat dengan suara perlahan.'], ['suara', 'Suara sahaja', 'Tanpa kamera. Sebut takbir dengan jelas.']];
const LETAK = ['Sandarkan telefon di depan tempat sujud, skrin menghadap anda.', 'Berdiri kira-kira dua hingga tiga langkah dari telefon.', 'Pastikan kepala hingga kaki kelihatan semasa berdiri.'];
const NAMPAK = { tiada: 'Berdiri di depan telefon.', separuh: 'Undur sedikit. Kepala hingga kaki perlu kelihatan.', jauh: 'Rapat sedikit dengan telefon.', belum: 'Berdiri tegak menghadap telefon.', gerak: 'Berdiri pegun seketika.', penuh: 'Bagus. Kekal berdiri.', gelap: 'Tempat ini agak gelap. Tambah cahaya supaya badan dapat dikesan.' };
const GAGAL = { kamera: { ditolak: 'Kamera tidak dibenarkan. Benarkan kamera dalam tetapan pelayar, atau pilih Suara sahaja.', tiada: 'Kamera tidak dijumpai. Buka halaman ini dalam Chrome, atau pilih Suara sahaja.', sibuk: 'Kamera sedang digunakan oleh aplikasi lain. Tutup aplikasi itu, kemudian cuba lagi.', ai: 'Pengesan gerakan tidak dapat dimuat. Semak internet, kemudian cuba lagi.' },
  suara: { ditolak: 'Mikrofon tidak dibenarkan. Benarkan mikrofon dalam tetapan pelayar, atau pilih Kamera sahaja.', tiada: 'Mikrofon tidak dijumpai. Pilih Kamera sahaja.', sibuk: 'Mikrofon sedang digunakan oleh aplikasi lain. Tutup aplikasi itu, kemudian cuba lagi.', gagal: 'Pengesan suara tidak dapat dimuat. Semak internet, kemudian cuba lagi.' } };
// penunjuk suara di tepi skrin. Teks pendek sahaja; bacaan tidak pernah ditranskripsi
const DENGAR = { mendengar: 'Mendengar', dikesan: 'Dikesan', kurang: 'Kurang jelas', bising: 'Terlalu bising', tiada: 'Tiada bunyi mikrofon', mati: 'Mikrofon tidak aktif' };
// ?uji=1: maklumat untuk ujian telefon sebenar. Tidak diterjemah, tidak disimpan dan tidak dihantar
const UJI = new URLSearchParams(location.search).get('uji') === '1';
const TULANG = [[5, 6], [5, 7], [7, 9], [6, 8], [8, 10], [5, 11], [6, 12], [11, 12], [11, 13], [13, 15], [12, 14], [14, 16]];
const tenang = () => matchMedia('(prefers-reduced-motion:reduce)').matches, tidur = ms => new Promise(y => setTimeout(y, ms));

export class PanelRakaat {
  constructor({ waktu, jejak, ingat, aksi }) { // aksi: { buka(), tutup(), mula() }
    Object.assign(this, { waktu, jejak, ingat, aksi }); this.aktif = false; this.peringkat = ''; this.jalan = 0; this.model = new ModelPosisi(); this.suara = new PengesanSuara(); this.cara = CARA.some(c => c[0] === ingat.baca('rakaatCara')) ? ingat.baca('rakaatCara') : 'dua';
    this.suara.addEventListener('ucapan', e => this.dengar(e.detail)); this.suara.addEventListener('terputus', () => this.putus('suara')); this.suara.addEventListener('bisu', () => { this.teks(); this.lukisSuara(); }); this.suara.addEventListener('keadaan', () => this.keadaanSuara());
    document.addEventListener('visibilitychange', () => this.latar(document.hidden)); addEventListener('pagehide', () => this.lepas()); addEventListener('resize', () => this.letakKamera(false));
    Bahasa.apabila(() => { if (!this.aktif) return; if (this.peringkat === 'sediaan') this.sediaan(); else if (this.peringkat === 'tamat') this.skrinTamat(); else this.teks(); });
    $('rakaat').addEventListener('keydown', e => { if (e.key === 'Escape' && ['sediaan', 'tamat'].includes(this.peringkat)) this.tutup(); });
  }
  get mengira() { return ['kalibrasi', 'sedia', 'kira'].includes(this.peringkat); }

  // ---------- buka dan tutup ----------
  buka() { if (this.aktif) return; this.aktif = true; this.aksi.buka(); this.jenis = this.waktu.agak() || 'zuhur'; this.ralat = ''; $('rakaat').hidden = false; document.body.classList.add('diRakaat'); this.sediaan(); $('rKeluar').focus({ preventScroll: true }); }
  tutup() { if (!this.aktif) return; this.lepas(); this.model.lepas(); this.aktif = false; this.peringkat = ''; $('rakaat').hidden = true; $('rakaat').replaceChildren(); document.body.classList.remove('diRakaat'); this.aksi.tutup(); }
  // hentikan kamera, mikrofon, AI dan kunci skrin. Selamat dipanggil bila-bila masa, termasuk semasa tetingkap kebenaran masih terbuka
  lepas() { this.jalan++; this.kamera?.tutup(); this.suara.tutup(); clearInterval(this.jam); clearTimeout(this.masaNota); try { this.kunci?.release(); } catch { /* sudah dilepaskan */ } this.kunci = null; }

  // ---------- 1. persediaan ----------
  sediaan() {
    this.peringkat = 'sediaan'; const radio = (L, kini, nama, buat) => el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t(nama) }, ...L.map(([v, n]) => el('button', { role: 'radio', 'aria-checked': String(v === kini), 'data-f': v, teks: t(n), klik: () => { buat(v); this.ralat = ''; this.sediaan(); $('rakaat').querySelector(`[data-f="${v}"]`)?.focus({ preventScroll: true }); } })));
    const y = $('rIsi')?.scrollTop || 0, kamera = this.cara !== 'suara', langkah = [...(kamera ? LETAK : ['Letakkan telefon dekat dengan tempat sujud.']), ...(this.cara !== 'kamera' ? ['Sebut Allahu Akbar dan Sami’Allahu liman hamidah dengan jelas.'] : [])];
    $('rakaat').replaceChildren(el('header', { class: 'rKepala' }, el('button', { id: 'rKeluar', class: 'rBulat', 'aria-label': t('Kembali ke lobi'), html: IKON.undur, klik: () => this.tutup() }), el('h1', { id: 'rTajuk', teks: t('Kira Rakaat') })),
      el('div', { id: 'rIsi' }, el('p', { class: 'rPengenalan', teks: t('Solat seperti biasa. Telefon membantu mengingat bilangan rakaat anda.') }),
        el('section', {}, el('h2', { teks: t('Solat') }), radio(SOLAT.filter(s => s[3]), this.jenis, 'Solat', v => { this.jenis = v; }), radio(SOLAT.filter(s => !s[3]), this.jenis, 'Solat lain', v => { this.jenis = v; })),
        el('section', {}, el('h2', { teks: t('Cara mengesan') }), el('div', { class: 'rCara', role: 'radiogroup', 'aria-label': t('Cara mengesan') }, ...CARA.map(([v, n, i]) => el('button', { role: 'radio', 'aria-checked': String(v === this.cara), 'data-f': v, klik: () => { this.cara = v; this.ralat = ''; this.ingat.tulis('rakaatCara', v); this.sediaan(); $('rakaat').querySelector(`[data-f=${v}]`).focus({ preventScroll: true }); } }, el('b', { teks: t(n) }), el('small', { teks: t(i) }))))),
        el('section', {}, el('h2', { teks: t('Sebelum mula') }), el('ol', { class: 'rLangkah' }, ...langkah.map(x => el('li', { teks: t(x) })))),
        el('section', { class: 'rHad' }, el('p', { teks: t('Versi ini belum menyokong sujud tilawah dan solat duduk. Ini alat bantu sahaja; jika ragu, ikut keyakinan anda.') }), el('p', { teks: t('Video dan suara diproses dalam telefon ini sahaja. Tidak dirakam, tidak disimpan dan tidak dihantar.') }))),
      el('footer', { class: 'rBawah' }, this.ralat && el('p', { id: 'rRalat', role: 'alert', teks: t(this.ralat) }), el('button', { id: 'rMula', klik: () => this.mula() }, el('b', { teks: t('Mula') }), el('small', { teks: `${t(solat(this.jenis).nama)} · ${t('{n} rakaat', { n: solat(this.jenis).rakaat })}` }))));
    $('rIsi').scrollTop = y;
  }

  // ---------- 2. kalibrasi, sedia dan kiraan ----------
  async mula() {
    this.mikLog = null; const n = ++this.jalan, s = this.solat = solat(this.jenis), mod = this.cara; this.peringkat = 'kalibrasi'; this.ralat = ''; this.gagal = {}; this.nampak = 'tiada'; this.maju = 0; this.muatMaju = 0; this.titik = null; this.pengesan = null; this.kal = new Kalibrasi(); this.siapAI = false; this.waktuMula = null; this.nombor = null; this.notaSegera = ''; this.perlahan = false; this.cubaLagi = 0;
    this.selaras = new Penyelaras({ jenis: this.jenis, mod }); this.selaras.addEventListener('mula', () => this.bermula()); this.selaras.addEventListener('ubah', () => this.teks()); this.selaras.addEventListener('rakaat', () => this.teks()); this.binaSkrin(s); this.aksi.mula(); this.kunciSkrin(); this.jam = setInterval(() => this.detik(), 300);
    // kebenaran kamera dahulu, kemudian mikrofon: satu tetingkap pada satu masa. Mikrofon hanya diminta jika suara dipilih
    if (mod !== 'suara') { const r = await this.kamera.buka(); if (n !== this.jalan) return; if (r !== 'ok') { if (r === 'batal') return; if (mod === 'kamera') return this.balik(GAGAL.kamera[r]); this.gagal.kamera = r; } }
    if (mod !== 'kamera') { const r = await this.suara.buka(); if (n !== this.jalan) return; if (r !== 'ok') { if (r === 'batal') return; if (mod === 'suara' || this.gagal.kamera) return this.balik(this.gagal.kamera ? GAGAL.kamera[this.gagal.kamera] : GAGAL.suara[r] || GAGAL.suara.gagal); this.gagal.suara = r; } }
    this.selaras.status({ kamera: mod !== 'suara' && !this.gagal.kamera, suara: mod !== 'kamera' && !this.gagal.suara }); this.letakKamera(false); this.teks();
    if (this.selaras.hidup.kamera) {
      try { await this.model.sedia(x => { this.muatMaju = x; this.teks(); }); } catch (e) { console.warn(e.message); if (n !== this.jalan) return; this.kamera.tutup(); this.gagal.kamera = 'ai'; if (!this.selaras.hidup.suara) return this.balik(GAGAL.kamera.ai); this.selaras.status({ kamera: false }); this.letakKamera(false); }
      if (n !== this.jalan) return; this.siapAI = true;
    }
    if (this.selaras.hidup.kamera) this.gelung(n); else { await tidur(1600); if (n === this.jalan) this.sedia(); } // suara sahaja: dengar suasana bilik seketika
  }
  balik(sebab) { this.lepas(); this.ralat = sebab; this.sediaan(); $('rMula').focus({ preventScroll: true }); }

  binaSkrin(s) {
    const video = el('video', { id: 'rVideo', playsinline: true, muted: true, 'aria-hidden': 'true' }); this.kamera = new KameraRakaat(video); this.kamera.addEventListener('terputus', () => this.putus('kamera')); video.onresize = () => this.letakKamera(false);
    const sensor = (id, n) => el('li', { id, hidden: true }, el('i', { 'aria-hidden': 'true' }), el('span', { teks: t(n) }));
    $('rakaat').replaceChildren(el('div', { id: 'rKam', class: 'penuh' }, video, el('canvas', { id: 'rRangka', 'aria-hidden': 'true' })),
      el('header', { class: 'rKepala' }, el('button', { id: 'rKeluar', class: 'rBulat', 'aria-label': t('Tutup'), html: IKON.tutup, klik: () => this.hentikan() }), el('p', { id: 'rSolat', teks: `${t(s.nama)}` }), el('ul', { id: 'rSensor', 'aria-label': t('Pengesan aktif') }, sensor('rSK', 'Kamera'), sensor('rSS', 'Suara'))),
      el('div', { id: 'rSuara', role: 'img', hidden: true }, el('div', { class: 'rTiang' }, el('i', { id: 'rIsyarat' })), el('span', { class: 'rMikrofon', 'aria-hidden': 'true', html: IKON.mikrofon }), el('small', { id: 'rKata' })),
      el('section', { id: 'rTengah' }, el('p', { id: 'rLabel', teks: t('Rakaat') }), el('p', { id: 'rNombor' })),
      el('section', { id: 'rPandu', role: 'status' }, el('h2', { id: 'rPanduTajuk' }), el('p', { id: 'rPanduTeks' }), el('p', { id: 'rMik', hidden: true }), el('div', { class: 'rJalur' }, el('i', { id: 'rAras' }))),
      el('footer', { id: 'rKawal' }, el('p', { id: 'rPosisi' }), el('p', { id: 'rNota', role: 'status' }), el('div', {}, el('button', { id: 'rTolak', 'aria-label': t('Kurangkan satu rakaat'), teks: '−', klik: () => this.betul(-1) }), el('button', { id: 'rSiap', teks: t('Selesai'), klik: () => this.hentikan() }), el('button', { id: 'rTambah', 'aria-label': t('Tambah satu rakaat'), teks: '+', klik: () => this.betul(1) }))));
    $('rakaat').dataset.p = 'kalibrasi'; if (UJI) $('rakaat').append(el('pre', { id: 'rUji', 'aria-hidden': 'true' })); this.letakKamera(false); this.teks(); $('rKeluar').focus({ preventScroll: true });
  }

  async gelung(n) {
    const v = $('rVideo'); let gagal = 0;
    while (n === this.jalan) {
      if (document.hidden || !this.kamera.hidup || v.readyState < 2) { await tidur(150); if (this.gagal.kamera && !this.kamera.hidup && !this.cubaLagi) return; continue; }
      const t0 = performance.now(), P = this.pengesan; let k;
      try { k = await this.model.baca(v, P && P.status !== 'hilang' ? kotak(P.ref) : undefined); gagal = 0; } catch (e) {
        if (n !== this.jalan) return; if (++gagal < 3) { await tidur(200); continue; } // enjin AI gagal di tengah solat: pasang semula dengan enjin yang satu lagi, jangan berhenti senyap
        console.warn('Kira Rakaat, AI:', e.message); if (!this.model.elak) { try { this.model.elak = this.model.enjin; this.model.lepas(); await this.model.sedia(); gagal = 0; continue; } catch { /* terus ke amaran */ } } this.putus('kamera', 'ai'); return;
      }
      if (n !== this.jalan) return; if (!k) continue; this.titik = k; const kini = performance.now();
      if (!P) { const r = this.kal.proses(k, kini); this.nampak = this.model.gelap && this.kal.nampak !== 'penuh' ? 'gelap' : this.kal.nampak; this.maju = this.kal.maju; if (r) { this.pengesan = new PengesanPosisi(r); this.sedia(); } } else {
        for (const e of P.proses(k, kini)) this.selaras.gerakan(e);
        if (this.peringkat === 'sedia') { if (P.status === 'jelas') this.raguSejak = 0; else if (kini - (this.raguSejak ||= kini) > 2500) { this.pengesan = null; this.kal = new Kalibrasi(); this.raguSejak = 0; this.tukar('kalibrasi'); } } // pengguna beralih tempat sebelum mula
      }
      if (this.peringkat !== 'kira') { this.lukisRangka(); this.teks(); } const lama = performance.now() - t0;
      await tidur(Math.max(this.peringkat === 'kira' && P?.kini === 'berdiri' ? 150 : 115 - lama, lama * .5, 20)); // kira-kira 7 bacaan sesaat, dan pemproses sentiasa diberi rehat
    }
  }

  // ---------- ujian telefon sebenar (?uji=1) ----------
  catat() {
    const e = $('rUji'); if (!e) return; const m = this.suara.mikrofon, q = this.suara.putusan, P = this.pengesan, S = this.selaras, ya = x => (x === undefined ? '?' : x ? 'ya' : 'tidak');
    tulis(e, [m && `mik: ${m.nama || 'tanpa nama'}${m.dipilih ? ' (dipilih)' : ''} · gema ${ya(m.gema)} hingar ${ya(m.hingar)} aras ${ya(m.aras)}`, q && `suara: ${q.keadaan} ${q.ucap || '-'} ${Math.round(q.yakin * 100)}% · ${q.jenis || '-'} · ${Math.round(q.D.at(-1)?.db ?? 0)} dB`, this.siapAI && `kamera: ${this.model.enjin} ${Math.round(this.model.lama || 0)} ms · ${P?.akhir?.p || '-'} ${Math.round((P?.akhir?.yakin || 0) * 100)}% · ${S.posisiPenuh || '-'}`, ...S.log.slice(-4).map(([t, a, b, c]) => `${Math.round((t - (S.masaMula || t)) / 1000)}s ${a} ${b}${c ? ' → ' + c : ''}`)].filter(Boolean).join('\n'));
  }
  logUjian() { const S = this.selaras, m = this.mikLog; return [`Kira Rakaat ${new Date().toISOString().slice(0, 16)} · ${this.jenis} · ${this.cara} · dikira ${S.selesai}/${S.jumlah}`, navigator.userAgent, m ? `mik ${JSON.stringify(m)}` : 'tiada mikrofon', ...S.log.map(([t, a, b, c]) => `${((t - (S.masaMula || t)) / 1000).toFixed(1)} ${a} ${b} ${c || ''}`)].join('\n'); }

  tukar(p) { this.peringkat = p; $('rakaat').dataset.p = p; this.teks(); }
  sedia() { if (this.peringkat === 'kalibrasi') this.tukar('sedia'); }
  bermula() { if (this.peringkat !== 'sedia') return; this.waktuMula = this.waktu.kini()?.w ?? null; this.titik = null; this.tukar('kira'); this.letakKamera(true); }
  dengar(e) { if (this.peringkat === 'sedia' || this.peringkat === 'kira') this.selaras.ucapan(e); }
  betul(n) { this.selaras.betul(n); this.notaSegera = ''; this.teks(); }

  // ---------- kegagalan di tengah solat: beritahu, kekalkan pengesan yang tinggal ----------
  async putus(apa, sebab = 'terhenti') {
    if (!this.mengira || this.gagal[apa]) return; this.gagal[apa] = sebab; this.selaras.status({ [apa]: false }); this.teks();
    if (sebab === 'ai') return this.kamera.tutup(); const n = this.jalan; this.cubaLagi++; await tidur(1800); if (n !== this.jalan || document.hidden) { this.cubaLagi--; return; }
    const r = await this[apa].buka(); this.cubaLagi--; if (n !== this.jalan) return; if (r === 'ok') { delete this.gagal[apa]; this.selaras.status({ [apa]: true }); this.teks(); } else if (this.peringkat !== 'kira' && !this.selaras.hidup.kamera && !this.selaras.hidup.suara) this.balik(GAGAL[apa][r] || GAGAL[apa].sibuk || GAGAL[apa].gagal);
  }
  // aplikasi ke latar belakang: kamera dan mikrofon ditutup. Kembali: dibuka semula, kiraan dikekalkan
  async latar(b) {
    if (!this.mengira || !this.siapDibuka()) return; if (b) { this.diLatar = true; this.kamera.tutup(); this.suara.tutup(); return; }
    if (!this.diLatar) return; this.diLatar = false; const n = this.jalan; this.kunciSkrin(); this.gagal = Object.fromEntries(Object.entries(this.gagal).filter(([, v]) => v !== 'terhenti'));
    for (const a of ['kamera', 'suara']) { if (!this.diguna(a) || this.gagal[a]) continue; const r = await this[a].buka(); if (n !== this.jalan) return; if (r !== 'ok' && r !== 'batal') this.gagal[a] = r; this.selaras.status({ [a]: r === 'ok' }); }
    if (this.peringkat === 'kira') this.beritahu('Kiraan disambung semula. Semak nombor rakaat.'); this.teks();
  }
  siapDibuka() { return this.diLatar || this.kamera.hidup || this.suara.hidup; } // tetingkap kebenaran juga boleh menyembunyikan halaman seketika
  diguna(a) { return this.cara === 'dua' || this.cara === a; }
  async kunciSkrin() { try { this.kunci = await navigator.wakeLock.request('screen'); } catch { /* tidak disokong */ } }
  beritahu(s, lama = 9000) { this.notaSegera = s; clearTimeout(this.masaNota); this.masaNota = setTimeout(() => { this.notaSegera = ''; this.teks(); }, lama); }
  detik() { if (!this.mengira) return; if (UJI) { this.mikLog = this.suara.mikrofon || this.mikLog; this.catat(); } this.selaras.detik(performance.now()); this.perlahan = this.model.lama > (this.perlahan ? 420 : 550); if (this.peringkat === 'kira') this.teks(); }

  // ---------- teks ----------
  nota() {
    const G = this.gagal, S = this.selaras, lain = a => S.hidup[a]; if (G.kamera) return lain('suara') ? 'Kamera terhenti. Suara masih mengira.' : 'Kamera terhenti. Guna + dan − untuk membetulkan kiraan.'; if (G.suara) return lain('kamera') ? 'Suara terhenti. Kamera masih mengira.' : 'Suara terhenti. Guna + dan − untuk membetulkan kiraan.';
    if (S.hidup.suara && this.suara.bisu) return 'Mikrofon tidak menghantar bunyi.'; if (this.notaSegera) return this.notaSegera; if (this.perlahan && S.hidup.kamera) return 'Telefon agak perlahan. Semak kiraan, dan guna + atau − jika perlu.'; const st = S.hidup.kamera && this.pengesan?.status;
    if (st === 'hilang') return 'Badan tidak kelihatan dalam kamera.'; if (st === 'ragu') return 'Posisi tidak dapat dikenal pasti.'; if (S.tahan) return 'Menunggu kepastian sebelum mengira.'; if (S.nota === 'semak') return S.hidup.kamera ? 'Satu sujud sahaja dikesan. Semak nombor rakaat.' : 'Bacaan tidak lengkap. Semak nombor rakaat.'; if (S.nota === 'tunggal') return 'Sujud tunggal tidak dikira.'; if (S.salam) return 'Tekan Selesai apabila anda sudah sedia.'; if (S.hidup.suara && !S.hidup.kamera && this.suara.keadaan === 'bising') return 'Terlalu bising. Sebahagian bacaan mungkin terlepas.'; return '';
  }
  // setiap 160 ms: tertib solat memberitahu pengesan ucapan mana yang dijangka, dan jenis bacaan membantu menyemak tertib
  keadaanSuara() {
    const q = this.suara.putusan; if (!q || !this.selaras) return; if (this.peringkat === 'kira') this.selaras.bacaanJenis(q.jenis, q.lamaJenis, performance.now()); q.jangka = this.peringkat === 'kira' ? this.selaras.jangka : {}; this.lukisSuara();
  }
  // penunjuk menegak: tinggi isian ialah KEYAKINAN pengesanan, bukan kelantangan. Kipas yang kuat tidak menaikkannya
  lukisSuara() {
    const e = $('rSuara'); if (!e) return; e.hidden = !this.diguna('suara') || this.peringkat === 'kalibrasi'; if (e.hidden) return;
    const k = this.gagal.suara ? 'mati' : this.suara.keadaan, y = k === 'dikesan' || k === 'kurang' ? this.suara.putusan?.yakin || 0 : 0, teks = t(DENGAR[k]) + (k === 'dikesan' && y ? ` ${Math.round(y * 100)}%` : '');
    if (e.dataset.s !== k) { e.dataset.s = k; e.setAttribute('aria-label', `${t('Suara')}: ${t(DENGAR[k])}`); } tulis($('rKata'), teks); $('rIsyarat').style.setProperty('--y', k === 'dikesan' ? (.45 + .55 * y).toFixed(2) : k === 'kurang' ? (.25 + .5 * y).toFixed(2) : '');
  }
  // status mikrofon sebelum solat bermula. Kosong jika suara tidak digunakan
  statusMik() {
    const m = this.suara.mikrofon; if (!this.selaras.hidup.suara || !m || !this.suara.mik.hidup) return ''; if (this.suara.bisu) return t('Mikrofon tidak menghantar bunyi.');
    return skorPeranti({ label: m.nama || '' }) < 0 ? t('Mikrofon luar sedang digunakan: {n}.', { n: m.nama }) : t(m.dipilih ? 'Mikrofon telefon dipilih.' : 'Mikrofon aktif.');
  }
  teks() {
    if (!this.mengira || !$('rNombor')) return; this.lukisSuara(); const S = this.selaras, p = this.peringkat, kam = S.hidup.kamera;
    for (const [id, a] of [['rSK', 'kamera'], ['rSS', 'suara']]) { const e = $(id); e.hidden = !this.diguna(a); const s = S.hidup[a] && !this.gagal[a] ? 'aktif' : 'mati'; if (e.dataset.s !== s) { e.dataset.s = s; e.setAttribute('aria-label', `${t(a === 'kamera' ? 'Kamera' : 'Suara')}: ${t(s === 'aktif' ? 'aktif' : 'tidak aktif')}`); } }
    $('rakaat').dataset.kam = kam || this.diguna('kamera') && !this.gagal.kamera ? 'ya' : 'tidak';
    const mik = p === 'kira' ? '' : this.statusMik(); $('rMik').hidden = !mik; tulis($('rMik'), mik);
    if (p === 'kalibrasi') { const muat = kam && !this.siapAI; tulis($('rPanduTajuk'), t(!kam && !this.diguna('kamera') ? 'Mendengar suasana…' : muat ? 'Menyediakan pengesan…' : 'Mengesan posisi berdiri...')); tulis($('rPanduTeks'), t(!kam && !this.diguna('kamera') ? 'Senyap seketika.' : muat ? '{n}% dimuat. Sekali sahaja, kemudian disimpan dalam telefon.' : 'Pastikan seluruh badan kelihatan di dalam kamera.', { n: Math.round(this.muatMaju * 100) }) + (muat || !kam ? '' : ' ' + t(NAMPAK[this.nampak]))); $('rAras').style.transform = `scaleX(${muat ? this.muatMaju : kam ? this.maju : .03})`; }
    if (p === 'sedia') { tulis($('rPanduTajuk'), t('SEDIA MULAKAN SOLAT')); tulis($('rPanduTeks'), t(!S.hidup.suara ? 'Kiraan bermula apabila anda mengangkat takbir.' : kam ? 'Kiraan bermula apabila anda bertakbir.' : 'Sebut Allahu Akbar untuk mula.') + (this.gagal.suara && this.cara === 'dua' ? ' ' + t('Mikrofon tidak aktif. Kamera sahaja akan mengira.') : this.gagal.kamera && this.cara === 'dua' ? ' ' + t('Kamera tidak aktif. Suara sahaja akan mengira.') : '') + (S.hidup.suara && this.suara.keadaan === 'bising' ? ' ' + t('Bilik ini bising. Dekatkan telefon, atau perlahankan kipas.') : '')); }
    if (p === 'kira') {
      const r = S.rakaat; if (this.nombor !== r) { const e = $('rNombor'), baru = this.nombor !== null; this.nombor = r; e.setAttribute('aria-label', `${t('Rakaat')} ${r}`); if (baru && !tenang()) e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in' }).onfinish = () => { e.textContent = this.nombor; e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' }); }; else e.textContent = r; }
      tulis($('rPosisi'), t(S.label)); tulis($('rNota'), t(this.nota())); $('rTolak').disabled = r <= 1 && !S.selesai; $('rTambah').disabled = r >= S.jumlah;
    }
  }

  // ---------- kamera: skrin penuh → pratonton kecil ----------
  letakKamera(gerak) {
    const k = $('rKam'); if (!k) return; const v = $('rVideo'), W = innerWidth, H = innerHeight, kira = this.peringkat === 'kira'; k.hidden = this.cara === 'suara' || !!this.gagal?.kamera && !kira; let x = 0, y = 0, w = W, h = H;
    if (kira) { const n = (v.videoWidth || 3) / (v.videoHeight || 4), tegak = H >= W, luas = tegak ? Math.min(W * .25, H * .145, 132) : Math.min(W * .17, 170); w = n < 1 ? luas : tegak ? luas * 1.25 : luas; h = w / n; if (!tegak && h > H * .42) { h = H * .42; w = h * n; } const c = getComputedStyle($('rakaat')), a = s => parseFloat(c.getPropertyValue(s)) || 0; x = tegak ? W - w - 18 : 18; y = tegak ? 74 : H - h - 18; if (document.documentElement.lang === 'ar') x = W - w - x; y += tegak ? a('padding-top') : -a('padding-bottom'); }
    k.style.transition = gerak && !tenang() ? '' : 'none'; k.classList.toggle('penuh', !kira); Object.assign(k.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); if (kira) { const c = $('rRangka'); c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  }
  lukisRangka() { // garis halus supaya pengguna tahu badannya sudah dikesan
    const v = $('rVideo'), c = $('rRangka'), K = this.titik, w = c.clientWidth, h = c.clientHeight; if (!w || !K) return; const d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const g = c.getContext('2d'), vw = v.videoWidth, vh = v.videoHeight, M = Math.max(vw, vh), s = (h >= w ? Math.max : Math.min)(w / vw, h / vh), X = i => (K[i * 3 + 1] * M - M / 2) * s + w / 2, Y = i => (K[i * 3] * M - M / 2) * s + h / 2, ada = i => K[i * 3 + 2] > .2;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.lineWidth = 2.5; g.lineCap = 'round'; g.strokeStyle = this.pengesan ? '#B69A64' : 'rgba(230,227,220,.75)'; g.beginPath(); for (const [a, b] of TULANG) if (ada(a) && ada(b)) { g.moveTo(X(a), Y(a)); g.lineTo(X(b), Y(b)); } g.stroke();
  }

  // ---------- 3. selesai: pengguna sendiri yang mengesahkan ----------
  hentikan() { const mula = this.peringkat === 'kira'; this.lepas(); if (!mula) { this.model.lepas(); return this.sediaan(); } this.model.lepas(); this.hasil = { n: this.selaras.selesai, jumlah: this.selaras.jumlah, rakaat: this.selaras.rakaat }; this.waktuTamat = this.waktu.kini()?.w ?? null; this.ditanda = false; this.skrinTamat(); }
  // Jejak Solat: fardu sahaja, waktunya sepadan, dan belum direkodkan. Isyak selepas tengah malam masuk hari sebelumnya (sama seperti JejakSolat.tanda)
  bolehTanda() {
    const w = this.solat.id; if (!this.solat.fardu) return 'sunat'; if (!this.waktu.ada) return 'tempat'; if (w !== this.waktuMula && w !== this.waktuTamat) return 'waktu';
    const d = new Date(); if (w === 'isyak' && d.getHours() < 5) d.setDate(d.getDate() - 1); return this.jejak.hari(kodHari(d)).includes(w) ? 'sudah' : 'ya';
  }
  skrinTamat() {
    this.peringkat = 'tamat'; $('rakaat').dataset.p = 'tamat'; const s = this.solat, h = this.hasil, b = this.ditanda ? 'baru' : this.bolehTanda(), nama = t(s.nama), penuh = h.n >= h.jumlah;
    const info = { ya: penuh ? '' : t('Semak dahulu: kiraan belum sampai {n} rakaat.', { n: h.jumlah }), baru: t('{s} sudah ditandakan dalam Jejak Solat.', { s: nama }), sudah: t('{s} hari ini sudah ada dalam Jejak Solat.', { s: nama }), waktu: t('Sekarang bukan waktu {s}, jadi ia tidak ditandakan dalam Jejak Solat.', { s: nama }), tempat: t('Tetapkan tempat anda dalam Waktu Solat untuk menandakan solat di sini.'), sunat: t('Solat ini tidak direkodkan dalam Jejak Solat.') }[b];
    $('rakaat').replaceChildren(el('div', { id: 'rTamat' }, el('h1', { id: 'rTajuk', teks: t(b === 'baru' ? 'Alhamdulillah' : 'Sudah selesai solat?') }), el('p', { class: 'rHasil', teks: t('{s}: {a} daripada {n} rakaat dikira.', { s: nama, a: h.n, n: h.jumlah }) }), info && el('p', { class: 'lNota', teks: info }),
      b === 'ya' && el('button', { id: 'rTanda', class: 'rUtama', teks: t('Ya, tandakan {s} selesai', { s: nama }), klik: () => { if (this.bolehTanda() !== 'ya') return this.skrinTamat(); this.jejak.tanda(s.id); this.ditanda = true; this.skrinTamat(); } }), el('button', { id: 'rTutup', class: b === 'ya' ? 'wPaut' : 'rUtama', teks: t(b === 'ya' ? 'Tutup tanpa menandakan' : 'Kembali ke lobi'), klik: () => this.tutup() }), UJI && el('button', { id: 'rLog', class: 'wPaut', teks: 'Salin log ujian', klik: async () => { const e = $('rLog'); try { await navigator.clipboard.writeText(this.logUjian()); e.textContent = 'Log disalin'; } catch { e.replaceWith(el('textarea', { id: 'rLog', rows: '8', readonly: true, teks: this.logUjian() })); } } })));
    ($('rTanda') || $('rTutup')).focus({ preventScroll: true });
  }
}
