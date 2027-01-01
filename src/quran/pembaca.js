// Pembaca mushaf: halaman penuh, leret ke kanan untuk halaman seterusnya, tekan ayat untuk dengar.
import { IKON } from '../antara_muka/ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { Mushaf, NAMA, WARNA, HALAMAN } from './mushaf.js';
import { BacaanQuran } from './bacaan.js';

const t = Bahasa.t, el = (tag, s = {}, ...a) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(s)) { if (v === undefined || v === false) continue; if (k === 'teks') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'klik') e.onclick = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...a.filter(Boolean)); return e; };
export const TAJWID = [[2, 'Dengung (ghunnah)'], [3, 'Qalqalah'], [4, 'Dibaca tebal (tafkhim)'], [1, 'Tidak dibaca'], [5, 'Mad 2 harakat'], [6, 'Mad 2, 4 atau 6 harakat'], [7, 'Mad 4 atau 5 harakat'], [8, 'Mad 6 harakat']];

export class Pembaca extends EventTarget {
  constructor({ ingat, imam }) { // imam: { kod: { nama, folder } }
    super(); this.ingat = ingat; this.imam = imam; this.mushaf = new Mushaf(); let o = null; try { o = JSON.parse(ingat.baca('quran', 'null')); } catch { /* data rosak */ }
    this.o = { hal: 0, tajwid: true, gelap: false, tanda: [], ...o }; const h = n => Number.isInteger(n) && n > 0 && n <= HALAMAN; if (!h(this.o.hal)) this.o.hal = 0; this.o.tanda = (Array.isArray(this.o.tanda) ? this.o.tanda : []).filter(h); if (!imam[this.o.imam]) this.o.imam = imam[ingat.baca('imam', 's')] ? ingat.baca('imam', 's') : 's';
    this.bacaan = new BacaanQuran({ mushaf: this.mushaf, imam: () => imam[this.o.imam].folder }); this.hal = 0; this.giliran = 0; this.bina();
    this.bacaan.addEventListener('ubah', () => this.ikutBacaan()); this.bacaan.addEventListener('ralat', () => this.kata(t('Bacaan imam perlukan internet. Semak sambungan, kemudian cuba lagi.')));
  }

  ubah(x) { Object.assign(this.o, x); this.ingat.tulis('quran', JSON.stringify(this.o)); this.dispatchEvent(new Event('ubah')); }
  get buka() { return !this.akar.hidden; }
  nama(s) { return Bahasa.kini === 'ar' ? this.mushaf.indeks.nama[s - 1] : NAMA[s - 1]; }

  bina() {
    const b = (id, ikon, label, klik) => el('button', { id, html: IKON[ikon], 'aria-label': label, klik });
    this.akar = el('section', { id: 'mushaf', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'qNama', hidden: true },
      el('header', { id: 'qAtas' }, b('qTutup', 'undur', 'Kembali', () => this.tutup()), el('div', { 'data-siap': '' }, el('h2', { id: 'qNama' }), el('p', { id: 'qInfo' })), b('qTanda', 'penanda', 'Tanda halaman ini', () => this.togolTanda()), b('qPilihan', 'gear', 'Tetapan bacaan', () => this.tetapan($('qTetap').hidden))),
      el('div', { id: 'qLuar' }, el('div', { id: 'qTrek', dir: 'ltr', 'data-siap': '' })),
      el('footer', { id: 'qBawah', dir: 'rtl' }, b('qSebelum', 'maju', 'Halaman sebelum', () => this.pergi(this.hal - 1)), el('button', { id: 'qMain', 'data-siap': '', klik: () => this.mainJeda() }), b('qLepas', 'undur', 'Halaman seterusnya', () => this.pergi(this.hal + 1))),
      el('div', { id: 'qTetap', 'data-arah': '', 'data-siap': '', hidden: true }), el('p', { id: 'qKata', role: 'status', 'data-siap': '', hidden: true }));
    document.body.append(this.akar); const $ = id => this.akar.querySelector('#' + id); this.$ = $;
    this.lembar = [0, 1].map(() => { const k = el('canvas', { role: 'img' }), l = el('div', { class: 'qLembar' }, k, el('div', { class: 'qTeks', lang: 'ar', dir: 'rtl' })); l.k = k; $('qTrek').append(l); return l; }); this.kini = this.lembar[0];
    this.leret(); addEventListener('resize', () => this.buka && (this.ukur(), this.lukis(this.kini)));
    addEventListener('keydown', e => { if (!this.buka) return; e.stopPropagation(); if (e.key === 'Escape') { $('qTetap').hidden ? this.tutup() : this.tetapan(false); } else if (e.target.closest?.('select')) return; else if (e.key === 'ArrowLeft') this.pergi(this.hal + 1); else if (e.key === 'ArrowRight') this.pergi(this.hal - 1); else if (e.key === 'Tab') { const f = [...this.akar.querySelectorAll('button:not([disabled]),select')].filter(x => x.offsetParent), a = document.activeElement; if (e.shiftKey && (a === f[0] || !this.akar.contains(a))) { f.at(-1).focus(); e.preventDefault(); } else if (!e.shiftKey && (a === f.at(-1) || !this.akar.contains(a))) { f[0].focus(); e.preventDefault(); } } }, true);
    Bahasa.apabila(() => this.buka && this.info()); document.addEventListener('visibilitychange', () => this.buka && !document.hidden && this.jaga());
  }

  async jaga() { try { this.kunci = await navigator.wakeLock?.request('screen'); } catch { /* tidak disokong */ } }

  async bukaDi(hal, { ayat = -1, surah = 0 } = {}) {
    this.dariSurah = surah ? { hal, surah } : null;
    this.dari = document.activeElement; this.akar.hidden = false; document.body.classList.add('baca'); this.tetapan(false); this.kata(''); this.pilihan = ayat; this.jaga(); this.ukur(); await this.pergi(hal || this.o.hal || 1, { segera: true }); this.$('qTutup').focus({ preventScroll: true }); this.dispatchEvent(new Event('buka'));
  }
  tutup() { if (!this.buka) return; this.bacaan.henti(); this.akar.hidden = true; document.body.classList.remove('baca'); this.kunci?.release?.(); this.kunci = null; this.dari?.focus?.({ preventScroll: true }); this.dispatchEvent(new Event('tutup')); }

  // ---------- halaman ----------
  ukur() { const r = this.$('qLuar').getBoundingClientRect(), tepi = r.width < 600 ? 13 : 30, lebar = Math.min(r.width, 860) - tepi * 2; this.saiz = { lebar, tepi, tinggi: r.height - 14, luar: r.width }; }
  lukis(l) {
    if (!l.p) return; const { lebar, tepi, tinggi } = this.saiz, nisbah = Math.min(devicePixelRatio || 1, 3, Math.sqrt(1.2e7 / (lebar * lebar * 1.9)));
    l.L = this.mushaf.lukis(l.k, l.p, { lebar, tepi, tinggi, nisbah, tajwid: this.o.tajwid, gelap: this.o.gelap, kini: this.bacaan.ayat >= 0 ? this.bacaan.ayat : this.pilihan ?? -1 });
  }
  async isi(l, h) { const p = await this.mushaf.halaman(h); l.p = p; l.h = h; l.k.setAttribute('aria-label', t('Halaman {n}', { n: h })); l.lastChild.textContent = p.map(b => b.teks || '').join('\n'); l.scrollTop = 0; this.lukis(l); }

  async pergi(h, { segera = false } = {}) {
    if (h < 1 || h > HALAMAN) return; if (h === this.hal && !segera) return; const g = ++this.giliran, lama = this.hal, baru = this.lembar.find(l => l !== this.kini);
    try { await this.isi(baru, h); } catch (e) { console.error(e); if (g === this.giliran) this.kata(t('Halaman tidak dapat dimuatkan. Semak sambungan internet.')); this.letak(0, true); return; }
    if (g !== this.giliran) return; const dari = this.kini, arah = Math.sign(h - lama); this.kini = baru; this.hal = h; if (this.bacaan.keadaan === 'diam' && !segera && this.pilihan >= 0) { this.pilihan = -1; }
    this.ubah({ hal: h }); this.info(); this.kata(''); const w = this.saiz.luar, tenang = segera || !lama || matchMedia('(prefers-reduced-motion:reduce)').matches;
    // halaman seterusnya masuk dari kiri, seperti menyelak mushaf
    baru.style.visibility = 'visible'; const x0 = this.tarikan || 0; this.tarikan = 0;
    if (!tenang) { baru.style.transition = dari.style.transition = 'none'; baru.style.transform = `translateX(${x0 - arah * w}px)`; void baru.offsetWidth; baru.style.transition = dari.style.transition = 'transform .28s cubic-bezier(.2,.75,.3,1)'; } else baru.style.transition = dari.style.transition = 'none';
    baru.style.transform = 'none'; dari.style.transform = `translateX(${(arah || 1) * w}px)`; setTimeout(() => { if (this.kini !== dari) dari.style.visibility = 'hidden'; }, tenang ? 0 : 300);
    for (const n of [h + 1, h - 1]) if (n > 0 && n <= HALAMAN) this.mushaf.halaman(n).catch(() => {});
  }
  letak(x, balik) { this.kini.style.transition = balik ? 'transform .2s' : 'none'; this.kini.style.transform = x ? `translateX(${x}px)` : 'none'; this.tarikan = balik ? 0 : x; }

  leret() {
    const T = this.$('qTrek'); let m = null;
    T.addEventListener('pointerdown', e => { if (e.isPrimary && e.button === 0) m = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }; });
    T.addEventListener('pointermove', e => { if (!m || e.pointerId !== m.id) return; const dx = e.clientX - m.x, dy = e.clientY - m.y; if (!m.leret && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) { m.leret = true; T.setPointerCapture(m.id); } if (m.leret) this.letak(dx * ((dx < 0 && this.hal === 1) || (dx > 0 && this.hal === HALAMAN) ? 0.25 : 1)); });
    const tamat = e => { if (!m || e.pointerId !== m.id) return; const { leret, x, y, t: t0 } = m, dx = e.clientX - x; m = null;
      if (leret) { const laju = Math.abs(dx) / Math.max(1, e.timeStamp - t0), h = this.hal + Math.sign(dx); if (e.type === 'pointerup' && (Math.abs(dx) > this.saiz.luar * 0.22 || (laju > 0.4 && Math.abs(dx) > 30)) && h > 0 && h <= HALAMAN) this.pergi(h); else this.letak(0, true); }
      else if (e.type === 'pointerup' && Math.hypot(dx, e.clientY - y) < 10) this.tekan(e); };
    T.addEventListener('pointerup', tamat); T.addEventListener('pointercancel', tamat);
  }
  tekan(e) {
    if (!this.$('qTetap').hidden) return this.tetapan(false); if (!this.kini.L) return; const r = this.kini.k.getBoundingClientRect(), i = this.mushaf.ayatDi(this.kini.L, e.clientX - r.left - this.saiz.tepi, e.clientY - r.top); if (i < 0) return;
    if (this.bacaan.keadaan === 'main') { this.bacaan.main(i); return; } if (this.bacaan.keadaan === 'jeda') this.bacaan.henti(); this.pilihan = this.pilihan === i ? -1 : i; this.lukis(this.kini); this.info();
  }

  // ---------- bacaan ----------
  async mainJeda() {
    const b = this.bacaan; this.kata(''); if (b.keadaan === 'main') return b.jeda(); if (b.keadaan === 'jeda') return b.sambung(); if (!this.kini.p) return;
    b.main(this.pilihan >= 0 ? this.pilihan : this.ayatMula());
  }
  // setiap halaman Mushaf Madinah bermula dengan ayat baharu. Jika dibuka dari senarai surah, mula dari surah itu
  ayatMula() { const m = this.dariSurah; if (m?.hal === this.hal) return this.mushaf.indeks.surah[m.surah - 1][1]; return this.kini.p.find(x => !x.jenis).potong[0][0]; }
  async ikutBacaan() {
    if (!this.buka) return; const i = this.bacaan.ayat; if (i < 0) this.pilihan = -1; this.info(); if (i >= 0) { const ada = this.kini.p?.some(b => !b.jenis && b.potong.some(([a]) => a === i)); if (!ada) { const h = await this.mushaf.halamanAyat(i); if (this.bacaan.ayat === i) await this.pergi(h); return; } } this.lukis(this.kini);
    if (i >= 0) { const r = this.kini.L?.baris.find(({ b }) => !b.jenis && b.potong.some(([a]) => a === i)), k = this.kini; if (r && k.scrollHeight > k.clientHeight + 4) k.scrollTo({ top: Math.max(0, r.atas - k.clientHeight * 0.25), behavior: 'smooth' }); }
  }

  // ---------- paparan ----------
  kata(s) { const k = this.$('qKata'); clearTimeout(this.masa); k.textContent = s; k.hidden = !s; if (s) this.masa = setTimeout(() => { k.hidden = true; }, 6000); }
  info() {
    const M = this.mushaf, h = this.hal, i = this.bacaan.ayat >= 0 ? this.bacaan.ayat : this.pilihan ?? -1, $ = this.$, main = this.bacaan.keadaan === 'main'; if (!M.indeks || !h) return;
    const [s, a] = i >= 0 ? M.surahAyat(i) : [this.surahPapar(), 0]; $('qNama').textContent = this.nama(s); $('qInfo').textContent = `${t('Juzuk {n}', { n: M.juzuk(h) })} · ${t('Halaman {n}', { n: h })}`;
    const ada = this.o.tanda.includes(h); $('qTanda').setAttribute('aria-pressed', ada); $('qSebelum').disabled = h === 1; $('qLepas').disabled = h === HALAMAN;
    $('qMain').innerHTML = IKON[main ? 'henti' : 'main']; $('qMain').append(el('span', { dir: 'auto', teks: main ? t('Ayat {n}', { n: a }) : this.bacaan.keadaan === 'jeda' ? t('Sambung') : a ? t('Dengar ayat {n}', { n: a }) : t('Dengar') })); $('qMain').setAttribute('aria-label', main ? t('Jeda') : t('Dengar'));
    this.akar.classList.toggle('gelap', this.o.gelap); if (!$('qTetap').hidden) this.tetapan(true);
  }
  surahPapar() { return this.kini.p ? this.mushaf.surahAyat(this.ayatMula())[0] : this.dariSurah?.surah ?? this.mushaf.surahHalaman(this.hal); }
  togolTanda() { const h = this.hal, l = this.o.tanda; this.ubah({ tanda: l.includes(h) ? l.filter(x => x !== h) : [...l, h].sort((a, b) => a - b) }); this.info(); this.kata(t(this.o.tanda.includes(h) ? 'Halaman ditanda.' : 'Tanda dibuang.')); }
  tetapan(b) {
    const k = this.$('qTetap'), f = document.activeElement?.dataset?.f; k.hidden = !b; this.$('qPilihan').setAttribute('aria-expanded', b); if (!b) return;
    const seg = (kunci, nama, pilih) => el('div', { class: 'lMedan' }, el('h3', { teks: t(nama) }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t(nama) }, ...pilih.map(([v, n]) => el('button', { role: 'radio', 'data-f': kunci + v, 'aria-checked': String(this.o[kunci] === v), teks: t(n), klik: () => { this.ubah({ [kunci]: v }); this.info(); this.lukis(this.kini); } }))));
    const imam = el('select', { 'aria-label': t('Imam'), 'data-f': 'imam' }, ...Object.entries(this.imam).map(([v, { nama }]) => el('option', { value: v, teks: nama }))); imam.value = this.o.imam; imam.onchange = () => { this.ubah({ imam: imam.value }); const i = this.bacaan.ayat; if (this.bacaan.keadaan === 'main') this.bacaan.main(i); else if (i >= 0) this.bacaan.henti(); };
    const W = this.o.gelap ? WARNA.gelap : WARNA.cerah;
    k.replaceChildren(seg('tajwid', 'Warna tajwid', [[true, 'Buka'], [false, 'Tutup']]), this.o.tajwid && el('ul', { class: 'qPetunjuk' }, ...TAJWID.map(([w, n]) => el('li', {}, el('i', { style: `background:${W[w]}`, 'aria-hidden': 'true' }), el('span', { teks: t(n) })))), seg('gelap', 'Latar', [[false, 'Cerah'], [true, 'Gelap']]), el('div', { class: 'lMedan' }, el('h3', { teks: t('Imam') }), imam), el('p', { class: 'lNota', teks: t('Mushaf Madinah 1441H, Kompleks Raja Fahd. Huruf oleh DigitalKhatt. Bacaan dari EveryAyah, perlukan internet.') })); if (f) k.querySelector(`[data-f="${f}"]`)?.focus({ preventScroll: true });
  }
}
