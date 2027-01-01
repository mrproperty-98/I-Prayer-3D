// Antara muka lobi: navigasi, butang utama dan helaian (misi, ganjaran, pencapaian, pakaian, masjid, tetapan, doa, profil).
import { IKON } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';

const t = Bahasa.t, $ = id => document.getElementById(id);
const el = (tag, s = {}, ...a) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(s)) { if (v === undefined || v === false) continue; if (k === 'teks') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'klik') e.onclick = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...a.filter(Boolean)); return e; };
// plak berbentuk lengkung mihrab
const PLAK = '<svg class="plakat" viewBox="0 0 68 78" preserveAspectRatio="none" aria-hidden="true"><path class="isi" d="M1 73V31C1 17 18 12 34 1C50 12 67 17 67 31V73Q67 77 63 77H5Q1 77 1 73Z"/><path class="garis" d="M5 72V32C5 20 20 16 34 6C48 16 63 20 63 32V72Q63 73 62 73H6Q5 73 5 72Z"/></svg>';
const KIRI = [['misi', 'Misi Harian', 'misi'], ['ganjaran', 'Ganjaran', 'ganjaran'], ['pencapaian', 'Pencapaian', 'pencapaian']];
const KANAN = [['pakaian', 'Pakaian', 'baju'], ['masjid', 'Masjid', 'masjid'], ['tetapan', 'Tetapan', 'gear']];
const BAWAH = [['laman', 'Utama', 'rumah'], ['solat', 'Belajar Solat', 'sejadah'], ['quran', 'Al-Quran', 'quran'], ['doa', 'Doa', 'doa'], ['profil', 'Profil', 'profil']];
const CAHAYA = [['auto', 'Ikut waktu', 'jam'], ['pagi', 'Pagi', 'terbit'], ['tengah', 'Tengah hari', 'matahari'], ['petang', 'Petang', 'terbenam'], ['malam', 'Malam', 'bulan']];
const DOA = [['Doa iftitah', ['if1', 'if2', 'if3', 'if4', 'if5', 'if6']], ['Duduk antara dua sujud', ['d1', 'd2', 'd3']], ['Doa qunut', ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7a', 'q7b', 'q8', 'q9a', 'q9b', 'q10']], ['Selawat', ['s1', 's2', 's3', 's4', 's5', 's6']]];

export class PanelLobi {
  constructor(o) { Object.assign(this, o); this.bina(); this.dengar(); } // { lobi, kemajuan, solat, dataSolat, ingat, model, aksi: { mula, tukarModel, cahaya, tempat, bahasa, mutu } , keadaan() }

  bina() {
    const plak = ([id, nama, i]) => el('button', { class: 'plak', 'data-buka': id }, el('span', { class: 'rupa', html: PLAK + IKON[i] }), el('span', { class: 'nama', teks: nama }));
    $('lKiri').append(...KIRI.map(plak)); $('lKanan').append(...KANAN.map(plak));
    $('lBawah').append(...BAWAH.map(([id, nama, i]) => el('button', { 'data-nav': id, 'aria-current': id === 'laman' ? 'page' : undefined }, el('span', { class: 'rupa', html: IKON[i] }), el('span', { class: 'nama', teks: nama }))));
    $('lCahayaPilih').append(...CAHAYA.map(([id, nama, i]) => el('button', { role: 'radio', 'data-cahaya': id }, el('span', { html: IKON[i], 'aria-hidden': 'true' }), el('span', { teks: nama }))));
    $('lTutup').innerHTML = IKON.tutup;
  }

  dengar() {
    $('lobi').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const { buka, nav } = b.dataset;
      if (buka) this.buka(buka, b); if (nav === 'solat') this.aksi.mula(); else if (nav && nav !== 'laman') this.buka(nav, b); else if (nav) this.tutup();
    });
    $('mulaBelajar').onclick = () => this.aksi.mula(); $('lProfil').onclick = e => this.buka('profil', e.currentTarget);
    $('lCahaya').onclick = () => this.cahaya($('lCahayaPilih').hidden);
    $('lCahayaPilih').onclick = e => { const c = e.target.closest('button')?.dataset.cahaya; if (c) { this.aksi.cahaya(c); this.cahaya(false); $('lCahaya').focus({ preventScroll: true }); } };
    $('lTutup').onclick = $('lTirai').onclick = () => this.tutup();
    $('kanvas').addEventListener('pointerdown', () => this.cahaya(false));
    addEventListener('keydown', e => { if (!this.lobi.aktif) return; if (e.key === 'Escape') { this.cahaya(false); this.tutup(); } if (e.key === 'Tab' && this.kini) { const f = [...$('lHelai').querySelectorAll('button:not([disabled]),input,select')], a = document.activeElement; if (e.shiftKey && a === f[0]) { f.at(-1).focus(); e.preventDefault(); } else if (!e.shiftKey && a === f.at(-1)) { f[0].focus(); e.preventDefault(); } } });
    this.kemajuan.addEventListener('ubah', () => this.lukis()); Bahasa.apabila(() => this.lukis());
    let y0 = null; $('lHelai').addEventListener('touchstart', e => { y0 = e.target.closest('header') ? e.touches[0].clientY : null; }, { passive: true }); $('lHelai').addEventListener('touchend', e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 40) this.tutup(); y0 = null; }, { passive: true });
    addEventListener('resize', () => this.ruang()); new ResizeObserver(() => this.ruang()).observe($('lobi'));
  }

  papar(b) { $('lobi').hidden = !b; if (b) { document.body.classList.add('diLobi'); // dibuang oleh mula.js selepas kamera sampai ke avatar
       this.lukis(); this.ruang(); } else { this.tutup(false); this.cahaya(false); } }
  cahaya(b) { $('lCahayaPilih').hidden = !b; $('lCahaya').setAttribute('aria-expanded', b); }

  // kawasan babak yang tidak dilindungi UI, supaya avatar dan Kaabah sentiasa kelihatan
  ruang() {
    if ($('lobi').hidden) return; const m = $('lMula').getBoundingClientRect(), b = $('lBawah').getBoundingClientRect(), a = $('lAtas').getBoundingClientRect(), k = $('lKiri').getBoundingClientRect(), n = $('lKanan').getBoundingClientRect(), tegak = innerHeight > innerWidth;
    this.lobi.ruang = tegak ? { atas: a.bottom, bawah: innerHeight - m.top + 6, kiri: 0, kanan: 0 } : { atas: Math.min(a.bottom, 30), bawah: innerHeight - Math.min(b.top, innerWidth < 900 ? b.top : m.top) + 6, kiri: k.right, kanan: innerWidth - n.left };
  }

  lukis() {
    const j = this.kemajuan, h = j.tahap(), w = j.menunggu, s = this.keadaan();
    $('lNama').textContent = j.d.nama || t('Tetamu'); $('lTahap').textContent = t('Tahap {n}', { n: h.n }); $('lProfil').setAttribute('aria-label', t('Profil')); $('lGelang').style.setProperty('--k', h.nisbah * 360 + 'deg'); $('lGelang').firstElementChild.textContent = h.n;
    $('lCahaya').innerHTML = IKON[{ pagi: 'terbit', tengah: 'matahari', petang: 'terbenam', malam: 'bulan' }[s.mod]]; for (const b of $('lCahayaPilih').children) b.setAttribute('aria-checked', b.dataset.cahaya === s.cahaya);
    for (const [k, n] of Object.entries(w)) { const b = document.querySelector(`[data-buka=${k}]`); if (b) { n ? b.dataset.titik = n : delete b.dataset.titik; } }
    if (this.kini) this.isi();
  }

  buka(id, dari) { this.kini = id; this.doaBuka = this.ayatBuka = null; this.dari = dari; this.cahaya(false); this.isi(); $('lHelai').hidden = $('lTirai').hidden = false; for (const x of ['lAtas', 'lKiri', 'lKanan', 'lMula', 'lBawah']) $(x).inert = true; $('lIsi').scrollTop = 0; $('lTutup').focus({ preventScroll: true }); this.navKini(); }
  tutup(fokus = true) { if (!this.kini) return; this.hentiDoa(); this.kini = null; $('lHelai').hidden = $('lTirai').hidden = true; for (const x of ['lAtas', 'lKiri', 'lKanan', 'lMula', 'lBawah']) $(x).inert = false; if (fokus) this.dari?.focus({ preventScroll: true }); this.navKini(); }
  navKini() { for (const b of $('lBawah').children) (b.dataset.nav === (this.kini && BAWAH.some(x => x[0] === this.kini) ? this.kini : 'laman')) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); }

  isi() {
    const [tajuk, isi] = this[{ misi: 'hMisi', ganjaran: 'hGanjaran', pencapaian: 'hPencapaian', pakaian: 'hPakaian', masjid: 'hMasjid', tetapan: 'hTetapan', quran: 'hQuran', doa: 'hDoa', profil: 'hProfil' }[this.kini]]();
    const y = $('lIsi').scrollTop; $('lTajuk').textContent = t(tajuk); $('lIsi').replaceChildren(...[].concat(isi).filter(Boolean)); $('lIsi').scrollTop = y;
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
  hPakaian() { return ['Pakaian', this.pilih(this.model.map(m => [m.id, m.nama, m.jantina === 'wanita' ? 'Telekung' : 'Baju Melayu dan songkok', `aset/posisi/${m.jantina === 'wanita' ? 'wanita' : 'lelaki'}/berdiri.webp`]), this.keadaan().model, id => this.aksi.tukarModel(id))]; }
  hMasjid() { return ['Masjid', [el('p', { class: 'lNota', teks: t('Pilih tempat untuk mod Belajar Solat. Lobi kekal di Masjidil Haram.') }), this.pilih([['haram', 'Masjidil Haram', 'Menghadap Kaabah', 'aset/haram/kecil_haram.webp'], ['dewan', 'Dewan solat', 'Masjid 3D dengan mihrab', 'aset/haram/kecil_dewan.webp']], this.keadaan().tempat, id => { this.aksi.tempat(id); this.isi(); })]]; }
  hTetapan() {
    const s = this.keadaan(), seg = (nama, p, k, buat) => el('div', { class: 'lMedan' }, el('h3', { teks: t(nama) }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t(nama) }, ...p.map(([v, n]) => el('button', { role: 'radio', 'aria-checked': String(v === k), teks: t(n), klik: () => { buat(v); this.isi(); } }))));
    return ['Tetapan', [el('div', { class: 'lMedan', 'data-siap': '' }, el('h3', { teks: t('Bahasa') }), el('div', { class: 'lSeg lBahasa', role: 'radiogroup' }, ...Bahasa.senarai.map(([k, n]) => el('button', { role: 'radio', lang: k, 'aria-checked': String(k === Bahasa.kini), teks: n, klik: () => this.aksi.bahasa(k) })))),
      seg('Suasana', CAHAYA.map(([v, n]) => [v, n]), s.cahaya, v => this.aksi.cahaya(v)), seg('Paparan', [['auto', 'Automatik'], ['ringan', 'Ringan']], s.mutu, v => this.aksi.mutu(v)),
      el('p', { class: 'lNota', teks: t('Pilih Ringan jika telefon terasa panas atau tersangkut.') })]];
  }
  hQuran() { return ['Al-Quran', el('p', { class: 'lNota', teks: t('Bahagian al-Quran belum dibuka dalam versi ini.') })]; }
  // tajuk sahaja; tekan untuk buka. Butang mula sentiasa di bawah
  lipat(id, nama, info, isi) { const b = this.doaBuka === id; return el('details', { class: 'lDoa', open: b, 'data-doa': id }, el('summary', { klik: e => { e.preventDefault(); this.hentiDoa(); this.ayatBuka = null; this.doaBuka = b ? null : id; this.isi(); } }, el('b', { teks: t(nama) }), info && el('small', { teks: info })), b && el('div', { 'data-siap': '' }, ...[].concat(isi()).filter(Boolean))); }
  ayat(k) { const b = this.dataSolat.bacaan; return [el('button', { class: 'lTuntut lDengar', html: (this.doaMain ? IKON.henti : IKON.main) + `<span>${t(this.doaMain ? 'Berhenti' : 'Dengar')}</span>`, klik: () => (this.doaMain ? (this.hentiDoa(), this.isi()) : this.mainDoa(k)) }), ...k.map(x => el('div', { class: 'lAyat', 'data-k': x }, el('p', { lang: 'ar', dir: 'rtl', teks: b[x][0] }), el('p', { teks: b[x][1] }), el('small', { teks: t(b[x][2]) })))]; }
  hDoa() {
    const w = this.wirid, D = w.data, o = w.o, pilih = (id, kini, buat, nama, info) => el('button', { class: 'lBaris', role: 'radio', 'aria-checked': String(id === kini), klik: () => { buat(id); this.isi(); } }, el('i', { 'aria-hidden': 'true' }), el('span', {}, el('b', { teks: t(nama) }), info && el('small', { teks: t(info) })));
    const kumpul = [...new Set(D.doa.map(d => d.kumpulan))], dipilih = w.doa;
    return ['Wirid dan doa', [el('p', { class: 'lNota', teks: t('Istighfar, wirid, al-Fatihah, ayat Kursi, kemudian doa.') }), el('div', { class: 'lLipat' },
      this.lipat('susun', 'Susunan doa', t(w.nama), () => el('div', { role: 'radiogroup', class: 'lBarisan', 'aria-label': t('Susunan doa') }, ...D.susunan.map(s => pilih(s.id, o.set, set => w.ubah({ set }), s.nama, s.info)), o.milik && pilih('milik', o.set, set => w.ubah({ set }), 'Susunan anda', null))),
      this.lipat('pilih', 'Pilih doa sendiri', t('{n} doa', { n: dipilih.length }), () => [el('p', { class: 'lNota', teks: t('Tanda doa yang anda mahu. Susunannya diatur sendiri: Allahumma, Rabbi, kemudian Rabbana.') }), ...kumpul.flatMap(g => [el('h3', { teks: t(g) }), ...D.doa.filter(d => d.kumpulan === g).map(d => { const ada = dipilih.includes(d.id), buka = this.ayatBuka === d.id; return el('div', { class: 'lSatu' }, el('div', {}, el('button', { class: 'lTajukDoa', 'aria-expanded': String(buka), klik: () => { this.hentiDoa(); this.ayatBuka = buka ? null : d.id; this.isi(); } }, el('b', { teks: t(d.tajuk) }), el('small', { teks: t(d.sumber) })), el('button', { class: 'lTanda', role: 'checkbox', 'aria-checked': String(ada), 'aria-label': t(d.tajuk), html: IKON.tanda, klik: () => { w.togol(d.id); this.isi(); } })), ...(buka ? this.ayat(d.baris) : [])); })])]),
      this.lipat('hujung', 'Pembuka, penutup dan zikir', null, () => [['Pembuka doa', D.pembuka, 'pb'], ['Penutup doa', D.penutup, 'pn']].flatMap(([n, l, k]) => [el('h3', { teks: t(n) }), el('div', { role: 'radiogroup', class: 'lBarisan', 'aria-label': t(n) }, ...l.map(([x], i) => pilih(i, o[k], v => w.ubah({ [k]: v }), x)))]).concat(el('h3', { teks: t('Bilangan zikir') }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Bilangan zikir') }, ...[10, 33].map(v => el('button', { role: 'radio', 'aria-checked': String(o.kira === v), teks: t('{n} kali', { n: v }), klik: () => { w.ubah({ kira: v }); this.isi(); } }))))),
      this.lipat('solat', 'Doa dalam solat', null, () => DOA.map(([nama, k], i) => el('div', { class: 'lSatu' }, el('div', {}, el('button', { class: 'lTajukDoa', 'aria-expanded': String(this.ayatBuka === i), klik: () => { this.hentiDoa(); this.ayatBuka = this.ayatBuka === i ? null : i; this.isi(); } }, el('b', { teks: t(nama) }))), ...(this.ayatBuka === i ? this.ayat(k) : []))))),
      el('div', { class: 'lBawahHelai' }, el('button', { id: 'mulaWirid', klik: () => { this.aksi.mulaWirid(); } }, el('b', { teks: t('Mula wirid dan doa') }), el('small', { teks: t('kira-kira {m} minit', { m: this.minitWirid() }) })))]];
  }
  hentiDoa() { if (!this.doaMain) return; this.doaMain = 0; this.solat.suara.diam(); }
  async mainDoa(k) {
    const g = this.doaMain = (this.giliran = (this.giliran || 0) + 1), s = this.solat.suara; await s.buka(); this.isi();
    for (const x of k) { const r = await s.main(x, { jantina: this.keadaan().jantina, imam: 's' }); if (this.doaMain !== g) { if (!this.doaMain) s.diam(); return; } for (const e of document.querySelectorAll('.lAyat')) e.classList.toggle('kini', e.dataset.k === x); document.querySelector('.lAyat.kini')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (r.tempoh === null) break; await r.habis; if (this.doaMain !== g) return; await new Promise(y => setTimeout(y, 350)); if (this.doaMain !== g) return; }
    this.doaMain = 0; if (this.kini === 'doa') this.isi();
  }
  hProfil() {
    const j = this.kemajuan, h = j.tahap(), d = j.d, i = el('input', { id: 'lNamaMasuk', maxlength: 24, value: d.nama, placeholder: t('Nama anda'), 'aria-label': t('Nama anda'), autocomplete: 'given-name', enterkeyhint: 'done' }); i.onchange = () => j.namakan(i.value); i.onkeydown = e => { if (e.key === 'Enter') i.blur(); };
    return ['Profil', [el('div', { class: 'lJumlah' }, i, el('small', { teks: `${t('Tahap {n}', { n: h.n })} · ${t('{n} mata', { n: h.mata })}` }), this.bar(h.nisbah)),
      el('dl', { class: 'lAngka' }, ...[['Posisi dipelajari', `${d.posisi.length}/10`], ['Solat penuh selesai', d.solat], ['Hari berturut-turut', d.turut]].map(([n, v]) => el('div', {}, el('dd', { teks: String(v) }), el('dt', { teks: t(n) })))), el('p', { class: 'lNota', teks: t('Rekod ini disimpan dalam telefon ini sahaja.') })]];
  }
}
