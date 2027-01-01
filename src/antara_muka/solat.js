// Antara muka solat penuh: pilihan sebelum mula, dan paparan bacaan semasa solat.
import { IKON } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';

const t = Bahasa.t;
const $ = id => document.getElementById(id);
const el = (tag, s = {}, ...a) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(s)) if (k === 'teks') e.textContent = v; else e.setAttribute(k, v); e.append(...a); return e; };

export class PanelSolat {
  constructor({ solat, pemain, data, ingat, panel, wirid, aksi }) {
    Object.assign(this, { solat, pemain, data, ingat, panel, wirid, aksi }); // aksi: { keLobi, waktuKini(), ditanda() }
    this.o = { waktu: aksi.waktuKini(), penuh: ingat.baca('penuh', '0') === '1', ikut: ingat.baca('ikut', '1') === '1', imam: data.imam[ingat.baca('imam', 's')] ? ingat.baca('imam', 's') : 's', jantina: 'lelaki' };
    for (const [r, l] of [[1, 'k'], [2, 'i']]) this.o['surah' + r] = data.surah[ingat.baca('surah' + r)] ? ingat.baca('surah' + r) : l;
    this.bina(); this.dengar(); this.lukis();
  }

  bina() {
    const seg = (id, label, pilihan) => el('div', { class: 'medan' }, el('h3', { teks: label, id: id + 'L' }), el('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': id + 'L', 'data-k': id }, ...pilihan.map(([v, t]) => el('button', { role: 'radio', 'data-v': v, teks: t }))));
    const imam = el('select', { id: 'imam', 'aria-label': 'Imam untuk ayat al-Quran' }, ...Object.entries(this.data.imam).map(([k, v]) => el('option', { value: k, teks: v.nama })));
    const surah = r => el('label', { class: 'medan' }, el('h3', { teks: `Surah rakaat ${r}` }), el('select', { id: 'surah' + r, 'data-siap': '' }, ...Object.entries(this.data.surah).map(([k, [n]]) => el('option', { value: k, teks: n }))));
    $('solatPilih').append(
      seg('waktu', 'Waktu', Object.entries(this.data.waktu).map(([k, [n]]) => [k, n])),
      seg('penuh', 'Bacaan', [['0', 'Ringkas'], ['1', 'Penuh']]),
      el('div', { id: 'surahPilih' }, surah(1), surah(2)),
      seg('ikut', 'Cara', [['1', 'Ikut selepas suara'], ['0', 'Dengar sahaja']]),
      el('div', { class: 'medan' }, el('h3', { teks: 'Imam untuk ayat al-Quran' }), imam),
      el('p', { class: 'kecil', teks: 'Rakaman dari EveryAyah, perlukan internet.' }));
    $('solatJalan').append(el('p', { id: 'sLangkah', 'data-siap': '' }), el('div', { id: 'sKemajuan' }, el('i')), el('div', { id: 'sBaca', 'aria-live': 'polite', 'data-siap': '' }, el('p', { id: 'sArab', lang: 'ar', dir: 'rtl' }), el('p', { id: 'sRumi', dir: 'auto' }), el('p', { id: 'sMaksud' })), el('div', { id: 'sGiliran' }, el('span'), el('b', {}, el('i'))));
    $('sMula').dataset.siap = $('sNota').dataset.siap = ''; $('sTamat').textContent = 'Tamat';
  }

  dengar() {
    $('mod').onclick = e => { const m = e.target.closest('button')?.dataset.mod; if (m) this.mod(m); };
    $('solatPilih').onclick = e => { const b = e.target.closest('.seg button'); if (!b) return; const k = b.parentNode.dataset.k; this.o[k] = k === 'waktu' ? b.dataset.v : b.dataset.v === '1'; if (k === 'waktu') this.dipilih = true; else this.ingat.tulis(k, b.dataset.v); this.lukis(); };
    $('imam').onchange = e => { this.o.imam = e.target.value; this.ingat.tulis('imam', e.target.value); };
    $('surahPilih').onchange = e => { this.o[e.target.id] = e.target.value; this.ingat.tulis(e.target.id, e.target.value); this.lukis(); };
    $('sMula').onclick = () => { const s = this.solat.keadaan; if (s === 'jalan') this.solat.jeda(); else if (s === 'jeda') this.solat.sambung(); else if (s === 'tamat') this.diWirid ? this.aksi.keLobi() : this.mulaWirid('salam'); else this.mula(); };
    $('sTamat').onclick = () => {
      if (this.solat.keadaan === 'tamat') return this.diWirid ? this.mulaWirid('salam') : this.mula(); // ulang
      if (this.diWirid) return this.aksi.keLobi();
      this.solat.tamat(); this.pemain.pergi('berdiri', { t: 1, main: false });
    };
    this.solat.addEventListener('keadaan', () => this.lukis());
    this.solat.addEventListener('langkah', e => { const d = this.langkahKini = e.detail; $('sLangkah').textContent = `${d.kumpulan ? t(d.kumpulan) : t('Rakaat {r} daripada {n}', { r: d.r, n: this.solat.jumlahRakaat(this.o) })} · ${t(d.tajuk)}`; $('sKemajuan').firstChild.style.transform = `scaleX(${(d.i + 1) / d.jumlah})`; });
    this.solat.addEventListener('baris', e => this.baris(e.detail));
    Bahasa.apabila(() => { this.lukis(); if (this.solat.keadaan === 'jalan' || this.solat.keadaan === 'jeda') { this.solat.siar('langkah', this.langkahKini); if (this.barisKini) $('sMaksud').textContent = t(this.barisKini.teks[2]); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.solat.jeda(); });
  }

  get diWirid() { return !!this.solat.pilihan?.wirid; }

  // duduk: 'salam' jika tangan sudah di paha, 'doa' jika sedang menadah tangan
  async mulaWirid(duduk) { await this.mula({ wirid: this.wirid.urutan(), duduk }); }

  async mula(tambah = {}) {
    this.o.jantina = this.panel.kiniModel?.jantina === 'wanita' ? 'wanita' : 'lelaki';
    try { this.kunci = await navigator.wakeLock?.request('screen'); } catch { /* tidak disokong */ }
    this.solat.mula({ ...this.o, ...tambah, bahasa: Bahasa.kini });
  }

  mod(m) { if (m !== 'solat' && this.solat.keadaan !== 'sedia') { this.solat.tamat(); this.pemain.pergi('berdiri', { t: 1, main: false }); } document.body.classList.toggle('modSolat', m === 'solat'); for (const b of $('mod').children) b.setAttribute('aria-selected', b.dataset.mod === m); if (m === 'solat') { if (!this.dipilih && this.solat.keadaan === 'sedia') this.o.waktu = this.aksi.waktuKini(); this.panel.penerangan(false); this.pemain.berturut = this.pemain.ulang = false; this.pemain.henti(); this.panel.keadaan(); } this.lukis(); }

  minitWirid() { return this.solat.minit({ ...this.o, wirid: this.wirid.urutan() }); }

  baris(d) {
    this.barisKini = d; const { teks: [arab, rumi, maksud], fasa, masa, kira, kali } = d;
    const a = $('sArab'), tiadaRumi = !rumi && d.k?.startsWith('niat_'); // niat bahasa Melayu: teks utama ialah ayat Melayu itu sendiri
    a.textContent = tiadaRumi ? '' : arab; $('sRumi').textContent = tiadaRumi ? arab : rumi; $('sMaksud').textContent = t(maksud);
    const g = $('sGiliran'), i = g.querySelector('i'); g.dataset.fasa = fasa; g.firstChild.textContent = { dengar: 'Dengar', giliran: 'Giliran anda membaca', baca: 'Baca sekarang', kira: kira && `${kira} / ${kali}` }[fasa]; g.firstChild.toggleAttribute('data-siap', fasa === 'kira');
    // bacaan panjang pada telefon kecil: kecilkan Arab dahulu, kemudian rapatkan, akhir sekali tinggikan ruang. Tiada teks yang terpotong
    const p = $('sBaca'), lebih = () => p.scrollHeight > p.clientHeight + 1, kecil = had => { while (lebih() && s > had) { s -= 2; a.style.fontSize = s + 'px'; } }; let s = 34;
    a.style.fontSize = p.style.height = ''; p.classList.remove('padat'); kecil(24); if (lebih()) { p.classList.add('padat'); kecil(20); } if (lebih()) p.style.height = p.scrollHeight + 'px';
    i.style.animation = 'none'; i.style.transform = fasa === 'kira' ? `scaleX(${kira / kali})` : ''; if (masa) { void i.offsetWidth; i.style.animation = `isi ${masa}s linear forwards`; }
  }

  lukis() {
    const s = this.solat.keadaan, jalan = s === 'jalan' || s === 'jeda', n = this.data.waktu[this.o.waktu], tamat = s === 'tamat', w = this.diWirid && s !== 'sedia';
    document.body.classList.toggle('solatJalan', jalan); document.body.classList.toggle('solatJeda', s === 'jeda'); document.body.classList.toggle('solatTamat', tamat);
    $('jantina').inert = jalan; $('bukaModel').disabled = jalan; $('mod').inert = jalan;
    for (const g of document.querySelectorAll('#solatPilih .seg')) for (const b of g.children) { const v = this.o[g.dataset.k]; b.setAttribute('aria-checked', String(v === true ? '1' : v === false ? '0' : v) === b.dataset.v); }
    $('imam').value = this.o.imam; $('surahPilih').hidden = !this.o.penuh; for (const r of ['surah1', 'surah2']) { for (const o of $(r).options) o.textContent = t('Surah ' + this.data.surah[o.value][0]).replace(/^(Surah|ஸூரா|سورة) /, ''); $(r).value = this.o[r]; }
    $('solatPilih').hidden = jalan || tamat; $('solatJalan').hidden = !jalan; $('sTamat').hidden = !jalan && !tamat; $('sTamat').textContent = t(tamat ? 'Ulang' : 'Tamat'); $('sTamat').dataset.siap = '';
    $('sMula').innerHTML = s === 'jalan' ? IKON.henti + t('Jeda') : s === 'jeda' ? IKON.main + t('Sambung') : tamat ? (w ? IKON.rumah + t('Kembali ke lobi') : IKON.doa + t('Wirid dan doa')) : IKON.main + t('Mula solat {w}', { w: n[0] });
    $('sNota').hidden = jalan; $('sNota').textContent = tamat ? (w ? `${t('Alhamdulillah, selesai')}. ${t('Semoga Allah terima ibadah dan doa anda.')}` : `${t('Solat {w} selesai.', { w: n[0] })} ${this.aksi.ditanda() ? t('Ditanda dalam jejak solat hari ini.') + ' ' : ''}${t('Teruskan dengan {s}, kira-kira {m} minit.', { s: t(this.wirid.nama), m: this.minitWirid() })}`) : [t('{r} rakaat, kira-kira {m} minit.', { r: n[1], m: this.solat.minit({ ...this.o, bahasa: Bahasa.kini }) }), t(!this.o.penuh ? 'Bacaan wajib dan sunat yang pendek.' : this.o.waktu === 'subuh' ? 'Dengan iftitah, surah, qunut dan selawat penuh.' : 'Dengan iftitah, surah dan selawat penuh.'), ...(this.data.dalam_semakan || []).map(x => t('Gerakan {x} masih dalam semakan.', { x }))].join(' ');
    if (!jalan) { this.kunci?.release?.(); this.kunci = this.barisKini = null; for (const x of ['sLangkah', 'sArab', 'sRumi', 'sMaksud']) $(x).textContent = ''; }
    this.panel.ruang();
  }
}
