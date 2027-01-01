// Antara muka lobi: navigasi, butang utama dan helaian (misi, ganjaran, pencapaian, pakaian, masjid, tetapan, doa, profil).
import { IKON, IKONL } from './ikon.js';
import { bingkai, TAKRIF } from './bingkai.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { HAD } from '../solat/wirid.js';

const t = Bahasa.t, $ = id => document.getElementById(id);
export const el = (tag, s = {}, ...a) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(s)) { if (v === undefined || v === false) continue; if (k === 'teks') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'klik') e.onclick = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...a.filter(Boolean)); return e; };
// plak berbentuk lengkung mihrab
const PLAK = '<svg class="plakat" viewBox="0 0 68 78" preserveAspectRatio="none" aria-hidden="true"><path class="isi" d="M1 73V31C1 17 18 12 34 1C50 12 67 17 67 31V73Q67 77 63 77H5Q1 77 1 73Z"/><path class="garis" d="M5 72V32C5 20 20 16 34 6C48 16 63 20 63 32V72Q63 73 62 73H6Q5 73 5 72Z"/></svg>';
// lencana perak bertepi emas, dan rangka butang utama
const LENCANA = '<svg class="rangka" viewBox="0 0 68 76" preserveAspectRatio="none" aria-hidden="true"><path class="isi" d="M34 1.500L62 10.500Q66.500 12.300 66.500 17V59Q66.500 63.700 62 65.500L34 74.500L6 65.500Q1.500 63.700 1.500 59V17Q1.500 12.300 6 10.500Z"/><path class="kilau" d="M34 5L61 13.700Q63.300 14.700 63.300 17.500V33Q34 27 4.700 33V17.500Q4.700 14.700 7 13.700Z"/></svg>';
const MULA = '<svg viewBox="0 0 320 88" preserveAspectRatio="none" aria-hidden="true"><path class="isi" d="M3 41L36 9Q41 5 50 5H148Q156 5 160 2.500Q164 5 172 5H270Q279 5 284 9L317 41L284 73Q279 77 270 77H180Q167 78 160 86Q153 78 140 77H50Q41 77 36 73Z"/><path class="garis" d="M12 41L40 14Q44 11 51 11H269Q276 11 280 14L308 41L280 68Q276 71 269 71H177Q165 72 160 78Q155 72 143 71H51Q44 71 40 68Z"/></svg>';
const KIRI = [['misi', 'Misi Harian', 'misi'], ['ganjaran', 'Ganjaran', 'ganjaran'], ['pencapaian', 'Pencapaian', 'pencapaian']];
const KANAN = [['pakaian', 'Pakaian', 'baju'], ['masjid', 'Masjid', 'masjid'], ['tetapan', 'Tetapan', 'gelangsar']];
const BAWAH = [['laman', 'Home', 'rumah'], ['solat', 'Belajar Solat', 'sejadah'], ['quran', 'Al-Quran', 'quran'], ['doa', 'Doa', 'doa'], ['profil', 'Profil', 'profil']];
const CAHAYA = [['auto', 'Ikut waktu', 'jam'], ['pagi', 'Pagi', 'terbit'], ['tengah', 'Tengah hari', 'matahari'], ['petang', 'Petang', 'terbenam'], ['malam', 'Malam', 'bulan']];
const DOA = [['Doa iftitah', ['if1', 'if2', 'if3', 'if4', 'if5', 'if6']], ['Duduk antara dua sujud', ['d1', 'd2', 'd3']], ['Doa qunut', ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7a', 'q7b', 'q8', 'q9a', 'q9b', 'q10']], ['Selawat', ['s1', 's2', 's3', 's4', 's5', 's6']]];

export class PanelLobi {
  constructor(o) { Object.assign(this, o); this.bina(); this.dengar(); } // { lobi, kemajuan, solat, dataSolat, ingat, model, aksi: { mula, tukarModel, cahaya, tempat, bahasa, mutu } , keadaan() }

  bina() {
    document.getElementById('takrif').innerHTML = TAKRIF;
    const plak = ([id, nama, i]) => el('button', { class: 'plak', 'data-buka': id }, el('span', { class: 'rupa', html: LENCANA + IKONL[i] }), el('span', { class: 'nama', teks: nama }));
    $('lKiri').append(...KIRI.map(plak)); $('lKanan').append(...KANAN.map(plak));
    // kiblat dan tasbih mengapit suis siang/malam
    const alat = (id, nama, i) => el('button', { class: 'lAlatB', 'data-buka': id, 'aria-label': nama, html: IKONL[i] });
    $('lAlat').append(alat('kiblat', 'Kiblat', 'kompas'), el('button', { id: 'lCahaya', role: 'switch', 'aria-label': 'Malam', html: `<i></i>${IKONL.matahari}${IKONL.bulan}` }), alat('tasbih', 'Tasbih', 'tasbih'));
    $('lBawah').append(...BAWAH.map(([id, nama, i]) => el('button', { 'data-nav': id, 'aria-current': id === 'laman' ? 'page' : undefined }, el('span', { class: 'rupa', html: IKONL[i] }), el('span', { class: 'nama', teks: nama }))));
    $('lGear').innerHTML = IKONL.gear; $('lLoceng').innerHTML = IKONL.loceng;
    $('lTutup').innerHTML = IKON.tutup; for (const k of ['waktu', 'tasbih', 'notifikasi', 'bunyi']) this[k].sambung(this);
  }

  dengar() {
    $('lobi').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const { buka, nav } = b.dataset;
      if (buka === 'kiblat') this.aksi.kiblat(); else if (buka) this.buka(buka, b); if (nav === 'solat') this.aksi.mula(); else if (nav && nav !== 'laman') this.buka(nav, b); else if (nav) this.tutup();
    });
    $('mulaBelajar').onclick = () => this.aksi.mula(); $('lProfil').onclick = e => this.buka('profil', e.currentTarget); $('lGear').onclick = e => this.buka('tetapan', e.currentTarget);
    $('lCahaya').onclick = () => this.aksi.siangMalam(); $('lLoceng').onclick = e => this.buka('notifikasi', e.currentTarget);
    $('lTutup').onclick = $('lTirai').onclick = () => this.tutup();
    addEventListener('keydown', e => { if (!this.lobi.aktif) return; if (e.key === 'Escape') this.tutup(); if (e.key === 'Tab' && this.kini) { const f = [...$('lHelai').querySelectorAll('button:not([disabled]),input,select,textarea')], a = document.activeElement; if (e.shiftKey && a === f[0]) { f.at(-1).focus(); e.preventDefault(); } else if (!e.shiftKey && a === f.at(-1)) { f[0].focus(); e.preventDefault(); } } });
    this.pembaca.addEventListener('tutup', () => this.kini === 'quran' && this.isi());
    this.kemajuan.addEventListener('ubah', () => this.lukis()); Bahasa.apabila(() => this.lukis());
    let y0 = null; $('lHelai').addEventListener('touchstart', e => { y0 = e.target.closest('header') ? e.touches[0].clientY : null; }, { passive: true }); $('lHelai').addEventListener('touchend', e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 40) this.tutup(); y0 = null; }, { passive: true });
    addEventListener('resize', () => this.ruang()); const saiz = new ResizeObserver(() => this.ruang()); saiz.observe($('lobi')); saiz.observe($('lPusat'));
  }

  papar(b) { $('lobi').hidden = !b; if (b) { document.body.classList.add('diLobi'); // dibuang oleh mula.js selepas kamera sampai ke avatar
       this.lukis(); this.ruang(); } else { this.menu?.tutup({ fokus: false, segera: true }); this.tutup(false); } }

  // kawasan babak yang tidak dilindungi UI, supaya avatar dan Kaabah sentiasa kelihatan
  ruang() {
    if ($('lobi').hidden) return; const R = n => $(n).getBoundingClientRect(), m = R('lMula'), b = R('lBawah'), a = R('lAlat'), q = R('lPusat'), k = R('lKiri'), n = R('lKanan'), w = innerWidth, h = innerHeight, tegak = h > w, rendah = !tegak && h < 600; // rendah: telefon melintang, lihat gaya/landskap.css
    this.lobi.ruang = { kiri: k.right, kanan: w - n.left, relAtas: k.top, relBawah: k.bottom, atas: tegak ? Math.max(a.bottom, q.bottom) : q.bottom + (rendah ? 9 : 0), bawah: rendah ? h - b.top + 9 : h - m.top - (tegak ? 0 : 8), rendah, alat: tegak ? null : [a.left, a.right, a.bottom], pinggir: tegak ? w * .035 : 0, atasMenu: q.bottom + (rendah ? 9 : 0), bawahMenu: h - b.top + 12 };
    const kunci = [w, h, b.top, b.left].join(); if (kunci !== this.kunciBingkai) { this.kunciBingkai = kunci; const s = $('lBingkai'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.innerHTML = bingkai(w, h, { tegak, kepala: tegak ? 0 : R('lPlat').bottom + 1, nav: h - b.top, navKiri: b.left, pendek: tegak && h <= 760 }); }
  }

  lukis() {
    const j = this.kemajuan, h = j.tahap(), w = j.menunggu, s = this.keadaan();
    $('lNama').textContent = j.d.nama || t('Tetamu'); $('lTahap').textContent = t('Tahap {n}', { n: h.n }); $('lProfil').setAttribute('aria-label', t('Profil')); $('lXP').style.setProperty('--k', h.nisbah); $('lMata').textContent = `${h.mata} / ${t('{n} mata', { n: h.mata + h.baki })}`;
    const muka = `aset/profil/${s.jantina === 'wanita' ? 'wanita' : s.kepala === 'songkok' ? 'songkok' : 'serban'}.webp`; if ($('lMuka').getAttribute('src') !== muka) $('lMuka').src = muka;
    $('lCahaya').setAttribute('aria-checked', String(s.mod === 'malam')); $('lCahaya').setAttribute('aria-label', t('Malam')); $('lCahaya').dataset.siap = '';
    const mula = t('Mula Belajar Solat'), jarak = mula.indexOf(' '); if (this.teksMula !== mula) { this.teksMula = mula; $('mulaBelajar').innerHTML = MULA + `<i>${IKONL.main}</i>`; $('mulaBelajar').append(el('span', {}, ...(jarak > 0 && ['ms', 'en'].includes(Bahasa.kini) ? [el('b', { teks: mula.slice(0, jarak) }), ' ' + mula.slice(jarak + 1)] : [mula]))); }
    for (const [k, n] of Object.entries(w)) { const b = document.querySelector(`[data-buka=${k}]`); if (b) { n ? b.dataset.titik = n : delete b.dataset.titik; } }
    if (this.kini) this.isi();
  }

  buka(id, dari) { this.menu?.tutup({ fokus: false }); if (this.kini !== id) this.lepas(); this.kini = id; if (id === 'waktu') this.waktu.tab = 'waktu'; if (id === 'tasbih') this.tasbih.buka(); this.doaBuka = this.ayatBuka = this.mesej = null; this.dari = dari; this.isi(); $('lHelai').hidden = $('lTirai').hidden = false; for (const x of ['lAtas', 'lKiri', 'lKanan', 'lMula', 'lBawah']) $(x).inert = true; $('lIsi').scrollTop = 0; $('lTutup').focus({ preventScroll: true }); this.navKini(); }
  lepas() { this.hentiDoa(); if (this.kini === 'waktu') this.waktu.azan.henti(); if (this.kini === 'tasbih') this.tasbih.tutup(); this.waktu.tukar = false; }
  tutup(fokus = true) { if (!this.kini) return; this.lepas(); this.kini = null; $('lHelai').hidden = $('lTirai').hidden = true; for (const x of ['lAtas', 'lKiri', 'lKanan', 'lMula', 'lBawah']) $(x).inert = false; if (fokus) this.dari?.focus({ preventScroll: true }); this.navKini(); }
  navKini() { for (const b of $('lBawah').children) (b.dataset.nav === (this.kini && BAWAH.some(x => x[0] === this.kini) ? this.kini : 'laman')) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }

  isi() {
    const [tajuk, isi] = this[{ misi: 'hMisi', ganjaran: 'hGanjaran', pencapaian: 'hPencapaian', pakaian: 'hPakaian', masjid: 'hMasjid', tetapan: 'hTetapan', quran: 'hQuran', doa: 'hDoa', profil: 'hProfil', waktu: 'hWaktu', tasbih: 'hTasbih', notifikasi: 'hNotifikasi', bunyi: 'hBunyi' }[this.kini]]();
    const y = $('lIsi').scrollTop, a = $('lIsi').contains(document.activeElement) ? document.activeElement : null, f = a?.dataset.f, p = a?.selectionStart; $('lTajuk').textContent = t(tajuk); $('lIsi').replaceChildren(...[].concat(isi).filter(Boolean)); $('lIsi').scrollTop = y;
    // kembalikan fokus kepada butang atau ruang yang sama. Anak panah di hujung senarai: guna anak panah sebelahnya
    let e = f && $('lIsi').querySelector(`[data-f="${f}"]`); if (e?.disabled) e = e.parentNode.querySelector('button:not([disabled])'); if (e) { e.focus({ preventScroll: true }); if (p != null) e.setSelectionRange(p, p); }
  }

  // ---------- helaian ----------
  bar(n) { return el('span', { class: 'lBar', 'aria-hidden': 'true' }, el('i', { style: `transform:scaleX(${n})` })); }
  baris(nama, info, kanan, sifat = {}) { return el('li', sifat, el('div', {}, el('b', { teks: t(nama) }), info && (info.nodeType ? info : el('small', { teks: info }))), kanan); }
  tuntut(x, mata, buat) { return x.dituntut ? el('span', { class: 'lSiap', html: IKON.tanda, role: 'img', 'aria-label': t('Sudah dituntut') }) : x.siap ? el('button', { class: 'lTuntut', teks: t('Tuntut {n} mata', { n: mata }), klik: buat }) : el('span', { class: 'lMata', teks: t('{n} mata', { n: mata }) }); }
  hMisi() { return ['Misi Harian', [el('ul', { class: 'lSenarai' }, ...this.kemajuan.misi().map(m => { const i = el('span', { class: 'lKira' }, this.bar(m.kini / m.sasar), el('small', { teks: `${m.kini}/${m.sasar}` })); return this.baris(m.nama, i, this.tuntut(m, m.mata, () => this.kemajuan.tuntutMisi(m.id))); })), el('p', { class: 'lNota', teks: t('Misi bertukar setiap hari. Mata hanya untuk menjejak pembelajaran anda dalam aplikasi ini.') })]]; }
  hGanjaran() { const d = this.kemajuan.d, h = this.kemajuan.tahap(); return ['Ganjaran', [
    el('div', { class: 'lJumlah' }, el('b', { teks: t('{n} mata', { n: h.mata }) }), el('small', { teks: t('{n} mata lagi ke Tahap {m}', { n: h.baki, m: h.n + 1 }) }), this.bar(h.nisbah)),
    el('h3', { teks: t('Istiqamah tujuh hari') }), el('ol', { class: 'lHari', 'aria-label': t('{n} hari berturut-turut', { n: d.turut }) }, ...Array.from({ length: 7 }, (_, i) => el('li', { class: i < d.turut ? 'ada' : '' }, el('span', { html: i < d.turut ? IKON.tanda : String(i + 1) })))),
    el('ul', { class: 'lSenarai' }, ...this.kemajuan.ganjaran().map(g => this.baris(t('Belajar {n} hari berturut-turut', { n: g.hari }), null, this.tuntut(g, g.mata, () => this.kemajuan.tuntutGanjaran(g.hari)))))]]; }
  hPencapaian() { return ['Pencapaian', el('ul', { class: 'lSenarai lLencana' }, ...this.kemajuan.pencapaian().map(p => el('li', { class: p.siap ? 'ada' : '' }, el('span', { class: 'rupa', html: PLAK + IKON[p.siap ? 'pencapaian' : 'kunci'] }), el('div', {}, el('b', { teks: t(p.nama) }), el('small', { teks: t(p.info) }), p.siap ? null : el('span', { class: 'lKira' }, this.bar(p.kini / p.sasar), el('small', { teks: `${p.kini}/${p.sasar}` }))))))]; }
  pilih(senarai, kini, buat) { return el('div', { class: 'lPilih', role: 'radiogroup' }, ...senarai.map(([id, nama, info, gambar]) => el('button', { role: 'radio', 'aria-checked': String(id === kini), klik: () => buat(id) }, gambar && el('img', { src: gambar, alt: '', loading: 'lazy' }), el('b', { teks: t(nama) }), info && el('small', { teks: t(info) })))); }
  hPakaian() { return ['Pakaian', [this.pilih(this.model.map(m => [m.id, m.nama, m.jantina === 'wanita' ? 'Telekung' : 'Baju Melayu', `aset/posisi/${m.jantina === 'wanita' ? 'wanita' : 'lelaki'}/berdiri.webp`]), this.keadaan().model, id => this.aksi.tukarModel(id)), this.keadaan().jantina !== 'wanita' && el('div', { class: 'lMedan' }, el('h3', { teks: t('Penutup kepala') }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Penutup kepala') }, ...[['serban', 'Serban'], ['songkok', 'Songkok']].map(([v, n]) => el('button', { role: 'radio', 'data-f': 'kepala-' + v, 'aria-checked': String(this.keadaan().kepala === v), teks: t(n), klik: () => { this.aksi.kepala(v); this.isi(); } }))))]]; }
  hMasjid() { return ['Masjid', [el('p', { class: 'lNota', teks: t('Pilih tempat untuk mod Belajar Solat. Lobi kekal di Masjidil Haram.') }), this.pilih([['haram', 'Masjidil Haram', 'Menghadap Kaabah', 'aset/haram/kecil_haram.webp'], ['dewan', 'Dewan solat', 'Masjid 3D dengan mihrab', 'aset/haram/kecil_dewan.webp']], this.keadaan().tempat, id => { this.aksi.tempat(id); this.isi(); })]]; }
  hTetapan() {
    const s = this.keadaan(), seg = (nama, p, k, buat) => el('div', { class: 'lMedan' }, el('h3', { teks: t(nama) }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t(nama) }, ...p.map(([v, n]) => el('button', { role: 'radio', 'aria-checked': String(v === k), teks: t(n), klik: () => { buat(v); this.isi(); } }))));
    return ['Tetapan', [el('button', { class: 'lPergi', 'data-f': 'noti', klik: () => this.buka('notifikasi', this.dari) }, el('span', { html: IKON.loceng, 'aria-hidden': 'true' }), el('span', {}, el('b', { teks: t('Notifikasi') }), el('small', { teks: t(this.notifikasi.noti.hidup ? 'Dihidupkan' : 'Waktu solat, peringatan, qada dan tahajud') })), el('span', { html: IKON.maju, 'aria-hidden': 'true' })),
      el('button', { class: 'lPergi', 'data-f': 'bunyi', klik: () => this.buka('bunyi', this.dari) }, el('span', { html: IKON.bunyi, 'aria-hidden': 'true' }), el('span', {}, el('b', { teks: t('Bunyi') }), el('small', { teks: t(this.bunyi.bunyi.o.senyap ? 'Disenyapkan' : 'Muzik latar dan bunyi persekitaran') })), el('span', { html: IKON.maju, 'aria-hidden': 'true' })),
      el('div', { class: 'lMedan', 'data-siap': '' }, el('h3', { teks: t('Bahasa') }), el('div', { class: 'lSeg lBahasa', role: 'radiogroup' }, ...Bahasa.senarai.map(([k, n]) => el('button', { role: 'radio', lang: k, 'aria-checked': String(k === Bahasa.kini), teks: n, klik: () => this.aksi.bahasa(k) })))),
      seg('Suasana', CAHAYA.map(([v, n]) => [v, n]), s.cahaya, v => this.aksi.cahaya(v)), seg('Paparan', [['auto', 'Automatik'], ['ringan', 'Ringan']], s.mutu, v => this.aksi.mutu(v)),
      el('p', { class: 'lNota', teks: t('Pilih Ringan jika telefon terasa panas atau tersangkut.') })]];
  }
  hBunyi() { return this.bunyi.helaian(); }
  hQuran() {
    const Q = this.pembaca, M = Q.mushaf, o = Q.o, ar = Bahasa.kini === 'ar', buka = (h, x) => this.aksi.bacaQuran(h, x);
    if (!M.indeks) { M.sedia().then(() => this.kini === 'quran' && this.isi(), () => { if (this.kini === 'quran') { this.mesej = ['quran', t('Halaman tidak dapat dimuatkan. Semak sambungan internet.')]; this.isi(); } }); return ['Al-Quran', el('p', { class: 'lNota', role: 'status', teks: this.mesej?.[0] === 'quran' ? this.mesej[1] : t('Memuatkan mushaf') })]; }
    const tab = this.tabQuran ??= 'surah', surah = s => M.indeks.surah[s - 1], halaman = h => t('Halaman {n}', { n: h });
    const baris = (n, nama, info, arab, klik) => el('li', {}, el('button', { class: 'lSurah', klik }, el('i', { teks: String(n) }), el('span', {}, el('b', { teks: nama }), el('small', { teks: info })), arab && el('bdi', { lang: 'ar', dir: 'rtl', teks: arab })));
    const senarai = { surah: () => M.indeks.surah.map(([h, , a], i) => { const b = baris(i + 1, Q.nama(i + 1), `${t('{n} ayat', { n: a })} · ${halaman(h)}`, ar ? null : M.indeks.nama[i], () => buka(h, { surah: i + 1 })); b.dataset.cari = `${i + 1} ${Q.nama(i + 1)} ${M.indeks.nama[i]}`.toLowerCase().replace(/['-]/g, ''); return b; }),
      juzuk: () => M.indeks.juzuk.map(([h, a], i) => { const [s, v] = M.surahAyat(a); return baris(i + 1, t('Juzuk {n}', { n: i + 1 }), `${Q.nama(s)} ${v} · ${halaman(h)}`, null, () => buka(h, { ayat: a })); }),
      tanda: () => o.tanda.map(h => baris(h, Q.nama(M.surahHalaman(h)), `${t('Juzuk {n}', { n: M.juzuk(h) })} · ${halaman(h)}`, null, () => buka(h))) }[tab]();
    const ul = el('ul', { class: 'lMushaf' }, ...senarai), saring = () => { const q = (this.cariSurah || '').toLowerCase().replace(/['-]/g, '').trim(); let ada = 0; for (const b of ul.children) ada += !(b.hidden = !!q && !b.dataset.cari.includes(q)); tiada.hidden = !!ada; }, tiada = el('p', { class: 'lNota', teks: t('Tiada surah dengan nama itu.'), hidden: true });
    const cari = el('input', { class: 'lMasuk', type: 'search', 'data-f': 'cari', placeholder: t('Cari surah'), 'aria-label': t('Cari surah'), autocomplete: 'off' }); cari.value = this.cariSurah || ''; cari.oninput = () => { this.cariSurah = cari.value; saring(); }; if (tab === 'surah') saring();
    return ['Al-Quran', [el('button', { id: 'sambungQuran', klik: () => buka(o.hal || 1) }, el('span', {}, el('b', { teks: t(o.hal ? 'Sambung bacaan' : 'Mula membaca') }), el('small', { teks: o.hal ? `${Q.nama(M.surahHalaman(o.hal))} · ${halaman(o.hal)}` : `${Q.nama(1)} · ${halaman(1)}` })), el('span', { html: IKON.quran, 'aria-hidden': 'true' })),
      el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Al-Quran') }, ...[['surah', 'Surah'], ['juzuk', 'Juzuk'], ['tanda', 'Penanda']].map(([v, n]) => el('button', { role: 'radio', 'data-f': 'tab-' + v, 'aria-checked': String(tab === v), teks: t(n), klik: () => { this.tabQuran = v; this.isi(); } }))), tab === 'surah' && cari,
      tab === 'tanda' && !o.tanda.length ? el('p', { class: 'lNota', teks: t('Belum ada penanda. Tekan ikon penanda semasa membaca untuk menanda halaman.') }) : ul, tab === 'surah' && tiada]];
  }
  // tajuk sahaja; tekan untuk buka. Butang mula sentiasa di bawah
  lipat(id, nama, info, isi) { const b = this.doaBuka === id; return el('details', { class: 'lDoa', open: b, 'data-doa': id }, el('summary', { 'data-f': 'bahagian-' + id, klik: e => { e.preventDefault(); this.hentiDoa(); this.ayatBuka = this.mesej = null; this.doaBuka = b ? null : id; this.isi(); } }, el('b', { teks: t(nama) }), info && el('small', { teks: info })), b && el('div', { 'data-siap': '' }, ...[].concat(isi()).filter(Boolean))); }
  ayat(k) { const b = this.dataSolat.bacaan; return [k[0][0] !== '@' && el('button', { class: 'lTuntut lDengar', html: (this.doaMain ? IKON.henti : IKON.main) + `<span>${t(this.doaMain ? 'Berhenti' : 'Dengar')}</span>`, klik: () => (this.doaMain ? (this.hentiDoa(), this.isi()) : this.mainDoa(k)) }), ...k.map(x => el('div', { class: 'lAyat', 'data-k': x }, b[x][0] && el('p', { lang: 'ar', dir: 'rtl', teks: b[x][0] }), b[x][1] && el('p', { dir: 'auto', teks: b[x][1] }), b[x][2] && el('small', { teks: t(b[x][2]) })))]; }
  hDoa() {
    const w = this.wirid, D = w.data, o = w.o, pilih = (id, kini, buat, nama, info) => el('button', { class: 'lBaris', role: 'radio', 'aria-checked': String(id === kini), klik: () => { buat(id); this.isi(); } }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { teks: t(nama) }), info && el('small', { teks: t(info) })));
    const kumpul = [...new Set(D.doa.map(d => d.kumpulan))], dipilih = w.doa, auto = w.cara === 'auto';
    const satu = d => { const ada = dipilih.includes(d.id), buka = this.ayatBuka === d.id; return el('div', { class: 'lSatu' }, el('div', {}, el('button', { class: 'lTajukDoa', 'data-f': 'buka-' + d.id, 'aria-expanded': String(buka), klik: () => { this.hentiDoa(); this.ayatBuka = buka ? null : d.id; this.isi(); } }, el('b', { teks: t(d.tajuk) }), d.sumber && el('small', { teks: t(d.sumber) })), el('button', { class: 'lTanda', role: 'checkbox', 'data-f': 'tanda-' + d.id, 'aria-checked': String(ada), 'aria-label': t(d.tajuk), html: IKON.tanda, klik: () => { w.togol(d.id); this.isi(); } })), ...(buka ? this.ayat(d.baris).filter(Boolean) : []), buka && d.sendiri && el('div', { class: 'lSeg' }, el('button', { teks: t('Ubah doa ini'), klik: () => this.sunting(d.id) }), el('button', { teks: t('Padam doa ini'), klik: () => this.padamDoa(d.id) }))); };
    return ['Wirid dan doa', [el('p', { class: 'lNota', teks: t('Istighfar, wirid, al-Fatihah, ayat Kursi, kemudian doa.') }), el('div', { class: 'lLipat' },
      this.lipat('susun', 'Susunan doa', t(w.nama), () => el('div', { role: 'radiogroup', class: 'lBarisan', 'aria-label': t('Susunan doa') }, ...D.susunan.map(s => pilih(s.id, o.set, x => w.pilih(x), s.nama, s.info)), ...o.simpanan.map(s => pilih(s.id, o.set, x => w.pilih(x), s.nama, 'Susunan yang anda simpan.')), o.milik && pilih('milik', o.set, x => w.pilih(x), 'Susunan anda', 'Belum disimpan. Buka Ubah susunan untuk simpan.'))),
      this.lipat('pilih', 'Pilih doa sendiri', t('{n} doa', { n: dipilih.length }), () => [el('p', { class: 'lNota', teks: t(auto ? 'Tanda doa yang anda mahu. Susunannya diatur sendiri: Allahumma, Rabbi, kemudian Rabbana.' : 'Tanda doa yang anda mahu. Ubah turutannya dalam Ubah susunan.') }), ...(o.sendiri.length ? [el('h3', { teks: t('Doa anda sendiri') }), ...o.sendiri.map(x => satu(w.peta.get(x.id)))] : []), ...kumpul.flatMap(g => [el('h3', { teks: t(g) }), ...D.doa.filter(d => d.kumpulan === g).map(satu)])]),
      this.lipat('ubah', 'Ubah susunan', t(auto ? 'Susun automatik' : 'Susun sendiri'), () => this.ubahSusunan(dipilih, auto)),
      this.lipat('tulis', 'Tulis doa sendiri', null, () => this.borangDoa()),
      this.lipat('hujung', 'Pembuka, penutup dan zikir', null, () => [['Pembuka doa', D.pembuka, 'pb'], ['Penutup doa', D.penutup, 'pn']].flatMap(([n, l, k]) => [el('h3', { teks: t(n) }), el('div', { role: 'radiogroup', class: 'lBarisan', 'aria-label': t(n) }, ...l.map(([x], i) => pilih(i, o[k], v => w.hujung(k, v), x)))]).concat(el('h3', { teks: t('Bilangan zikir') }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Bilangan zikir') }, ...[10, 33].map(v => el('button', { role: 'radio', 'aria-checked': String(o.kira === v), teks: t('{n} kali', { n: v }), klik: () => { w.ubah({ kira: v }); this.isi(); } }))))),
      this.lipat('solat', 'Doa dalam solat', null, () => DOA.map(([nama, k], i) => el('div', { class: 'lSatu' }, el('div', {}, el('button', { class: 'lTajukDoa', 'aria-expanded': String(this.ayatBuka === i), klik: () => { this.hentiDoa(); this.ayatBuka = this.ayatBuka === i ? null : i; this.isi(); } }, el('b', { teks: t(nama) }))), ...(this.ayatBuka === i ? this.ayat(k) : []))))),
      el('div', { class: 'lBawahHelai' }, el('button', { id: 'mulaWirid', klik: () => { this.aksi.mulaWirid(); } }, el('b', { teks: t('Mula wirid dan doa') }), el('small', { teks: t('kira-kira {m} minit', { m: this.minitWirid() }) })))]];
  }
  kata(tempat) { return el('p', { class: 'lKata', role: 'status', teks: this.mesej?.[0] === tempat ? this.mesej[1] : '' }); }
  ubahSusunan(d, auto) {
    const w = this.wirid, satu = (id, i) => { const n = t(w.peta.get(id).tajuk), b = (f, ikon, label, buat, mati) => el('button', { 'data-f': `${f}-${id}`, 'aria-label': t(label, { t: n }), html: IKON[ikon], disabled: mati, klik: () => { this.mesej = null; buat(); this.isi(); } });
      return el('li', {}, el('span', { teks: n }), !auto && b('naik', 'naik', 'Naikkan {t}', () => w.alih(id, -1), i === 0), !auto && b('turun', 'turun', 'Turunkan {t}', () => w.alih(id, 1), i === d.length - 1), b('buang', 'tutup', 'Buang {t}', () => w.togol(id))); };
    const kumpulan = ['Allahumma', 'Doa lain dan Rabbi', 'Rabbana'], senarai = []; let k = -1; d.forEach((id, i) => { const j = w.jenis(id); if (auto && j !== k) senarai.push(el('li', { class: 'lKumpul', teks: t(kumpulan[k = j]) })); senarai.push(satu(id, i)); });
    const nama = el('input', { class: 'lMasuk', 'data-f': 'nama', maxlength: HAD.nama, placeholder: t('Contoh: Doa Subuh saya'), 'aria-label': t('Simpan susunan ini'), autocomplete: 'off', enterkeyhint: 'done' }); nama.value = this.namaSusunan || ''; nama.oninput = () => { this.namaSusunan = nama.value; };
    const borang = el('form', { class: 'lSimpan' }, nama, el('button', { class: 'lTuntut', teks: t('Simpan') })); borang.onsubmit = e => { e.preventDefault(); w.simpan(nama.value.trim() || `${t('Susunan anda')} ${w.o.simpanan.length + 1}`); this.namaSusunan = ''; this.mesej = ['ubah', t('Susunan disimpan. Ada dalam Susunan doa.')]; this.isi(); };
    return [el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Ubah susunan') }, ...[['auto', 'Susun automatik'], ['sendiri', 'Susun sendiri']].map(([v, n]) => el('button', { role: 'radio', 'data-f': 'cara-' + v, 'aria-checked': String((v === 'auto') === auto), teks: t(n), klik: () => { if ((v === 'auto') !== auto) w.tukarCara(v); this.mesej = null; this.isi(); } }))),
      el('p', { class: 'lNota', teks: t(auto ? 'Pembuka, Allahumma, doa lain dan Rabbi, Rabbana, kemudian penutup.' : 'Guna anak panah untuk ubah turutan.') }),
      d.length ? el('ol', { class: 'lTurutan' }, ...senarai) : el('p', { class: 'lNota', teks: t('Belum ada doa. Tanda doa dalam Pilih doa sendiri.') }),
      w.o.set === 'milik' && el('h3', { teks: t('Simpan susunan ini') }), w.o.set === 'milik' && borang,
      w.simpanan(w.o.set) && el('div', { class: 'lSeg' }, el('button', { teks: t('Padam susunan ini'), klik: () => { this.namaSusunan = w.padamSusunan().nama; this.mesej = ['ubah', t('Dipadam. Tekan Simpan kalau nak kembalikan.')]; this.isi(); } })), this.kata('ubah')];
  }
  // draf disimpan semasa menaip, supaya tidak hilang jika telefon terkunci atau aplikasi tertutup
  get draf() { let d = null; try { d = JSON.parse(this.ingat.baca('draf', 'null')); } catch { /* data rosak */ } return { id: this.wirid.o.sendiri.some(x => x.id === d?.id) ? d.id : null, ...Object.fromEntries(['tajuk', 'd', 'a'].map(k => [k, typeof d?.[k] === 'string' ? d[k] : ''])) }; }
  set draf(d) { this.ingat.tulis('draf', JSON.stringify(d)); }
  bukaBorang() { this.hentiDoa(); this.doaBuka = 'tulis'; this.ayatBuka = null; this.isi(); $('lIsi').querySelector('[data-doa=tulis]').scrollIntoView({ block: 'start' }); $('lIsi').querySelector('[data-f=d]').focus({ preventScroll: true }); }
  sunting(id) { this.draf = this.wirid.o.sendiri.find(x => x.id === id); this.mesej = null; this.bukaBorang(); }
  padamDoa(id) { this.draf = { ...this.wirid.padam(id), id: null }; this.mesej = ['tulis', t('Doa dipadam. Teksnya masih dalam borang kalau nak tambah semula.')]; this.bukaBorang(); }
  borangDoa() {
    const w = this.wirid, D = this.draf, kosong = { id: null, tajuk: '', d: '', a: '' };
    const ruang = (k, label, sifat, kecil) => { const i = el(k === 'tajuk' ? 'input' : 'textarea', { class: 'lMasuk', 'data-f': k, name: k, autocomplete: 'off', ...sifat }); i.value = D[k]; return el('label', {}, el('span', {}, el('b', { teks: t(label) }), kecil && el('small', { teks: ' ' + t(kecil) })), i); };
    const f = el('form', { class: 'lBorang' }, el('p', { class: 'lNota', teks: t('Boleh dalam bahasa Melayu atau apa-apa bahasa. App kesan sendiri tempatnya: doa yang bermula dengan “Allahumma” atau “Ya Allah” masuk bahagian pertama, “Rabbana” masuk bahagian akhir. Doa ini tiada suara.') }),
      ruang('tajuk', 'Tajuk', { maxlength: HAD.tajuk, placeholder: t('Contoh: Doa untuk mak') }), ruang('d', 'Doa', { maxlength: HAD.teks, rows: 4, dir: 'auto' }), ruang('a', 'Tulisan Arab', { maxlength: HAD.teks, rows: 3, dir: 'rtl', lang: 'ar' }, '(kalau ada)'),
      el('div', { class: 'lSeg' }, el('button', { class: 'lTuntut', type: 'submit', teks: t(D.id ? 'Simpan perubahan' : 'Tambah doa') }), D.id && el('button', { type: 'button', teks: t('Batal'), klik: () => { this.draf = kosong; this.mesej = null; this.isi(); } })), this.kata('tulis'), el('p', { class: 'lNota', teks: t('Doa anda disimpan dalam telefon ini sahaja.') }));
    const nilai = () => ({ id: D.id, ...Object.fromEntries(new FormData(f)) }); f.oninput = () => { this.draf = nilai(); };
    f.onsubmit = e => {
      e.preventDefault(); const x = nilai(); if (!x.d.trim() && !x.a.trim()) { this.mesej = ['tulis', t('Tulis doa dulu, dalam ruang Doa atau Tulisan Arab.')]; this.isi(); $('lIsi').querySelector('[data-f=d]').focus(); return; }
      const y = w.tulis(x); this.draf = kosong; this.mesej = ['tulis', x.id ? t('Doa dikemas kini.') : t('Doa ditambah, dalam bahagian {k}.', { k: ['Allahumma', 'Doa lain dan Rabbi', 'Rabbana'][w.jenis(y.id)] })]; document.activeElement?.blur(); this.isi();
    };
    return f;
  }
  hentiDoa() { if (!this.doaMain) return; this.doaMain = 0; this.solat.suara.diam(); }
  async mainDoa(k) {
    const g = this.doaMain = (this.giliran = (this.giliran || 0) + 1), s = this.solat.suara; await s.buka(); this.isi();
    for (const x of k) { const r = await s.main(x, { jantina: this.keadaan().jantina, imam: 's' }); if (this.doaMain !== g) { if (!this.doaMain) s.diam(); return; } for (const e of document.querySelectorAll('.lAyat')) e.classList.toggle('kini', e.dataset.k === x); document.querySelector('.lAyat.kini')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (r.tempoh === null) break; await r.habis; if (this.doaMain !== g) return; await new Promise(y => setTimeout(y, 350)); if (this.doaMain !== g) return; }
    this.doaMain = 0; if (this.kini === 'doa') this.isi();
  }
  hWaktu() { return this.waktu.helaian(); }
  hTasbih() { return this.tasbih.helaian(); }
  hNotifikasi() { return this.notifikasi.helaian(); }
  hProfil() {
    const j = this.kemajuan, h = j.tahap(), d = j.d, i = el('input', { id: 'lNamaMasuk', maxlength: 24, value: d.nama, placeholder: t('Nama anda'), 'aria-label': t('Nama anda'), autocomplete: 'given-name', enterkeyhint: 'done' }); i.onchange = () => j.namakan(i.value); i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
    return ['Profil', [el('div', { class: 'lJumlah' }, i, el('small', { teks: `${t('Tahap {n}', { n: h.n })} · ${t('{n} mata', { n: h.mata })}` }), this.bar(h.nisbah)),
      el('dl', { class: 'lAngka' }, ...[['Posisi dipelajari', `${d.posisi.length}/10`], ['Solat penuh selesai', d.solat], ['Hari berturut-turut', d.turut]].map(([n, v]) => el('div', {}, el('dd', { teks: String(v) }), el('dt', { teks: t(n) })))), el('p', { class: 'lNota', teks: t('Rekod ini disimpan dalam telefon ini sahaja.') })]];
  }
}
