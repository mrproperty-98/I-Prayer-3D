// Antara muka solat penuh: pilihan sebelum mula, dan paparan bacaan semasa solat.
import { IKON } from './ikon.js';

const $ = id => document.getElementById(id);
const el = (t, s = {}, ...a) => { const e = document.createElement(t); for (const [k, v] of Object.entries(s)) if (k === 'teks') e.textContent = v; else e.setAttribute(k, v); e.append(...a); return e; };

export class PanelSolat {
  constructor({ solat, pemain, data, ingat, panel }) {
    Object.assign(this, { solat, pemain, data, ingat, panel });
    const j = new Date().getHours() + new Date().getMinutes() / 60;
    this.o = { waktu: j < 11 ? 'subuh' : j < 16.4 ? 'zuhur' : j < 19.2 ? 'asar' : j < 20.4 ? 'maghrib' : 'isyak', penuh: ingat.baca('penuh', '0') === '1', ikut: ingat.baca('ikut', '1') === '1', imam: data.imam[ingat.baca('imam', 's')] ? ingat.baca('imam', 's') : 's', jantina: 'lelaki' };
    this.bina(); this.dengar(); this.lukis();
  }

  bina() {
    const seg = (id, label, pilihan) => el('div', { class: 'medan' }, el('h3', { teks: label, id: id + 'L' }), el('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': id + 'L', 'data-k': id }, ...pilihan.map(([v, t]) => el('button', { role: 'radio', 'data-v': v, teks: t }))));
    const imam = el('select', { id: 'imam', 'aria-label': 'Imam untuk ayat al-Quran' }, ...Object.entries(this.data.imam).map(([k, v]) => el('option', { value: k, teks: v.nama })));
    $('solatPilih').append(
      seg('waktu', 'Waktu', Object.entries(this.data.waktu).map(([k, [n]]) => [k, n])),
      seg('penuh', 'Bacaan', [['0', 'Ringkas'], ['1', 'Penuh']]),
      seg('ikut', 'Cara', [['1', 'Ikut selepas suara'], ['0', 'Dengar sahaja']]),
      el('div', { class: 'medan' }, el('h3', { teks: 'Imam untuk ayat al-Quran' }), imam),
      el('p', { class: 'kecil', teks: 'Rakaman dari EveryAyah, perlukan internet.' }));
    $('solatJalan').append(el('p', { id: 'sLangkah' }), el('div', { id: 'sKemajuan' }, el('i')), el('div', { id: 'sBaca', 'aria-live': 'polite' }, el('p', { id: 'sArab', lang: 'ar', dir: 'rtl' }), el('p', { id: 'sRumi' }), el('p', { id: 'sMaksud' })), el('div', { id: 'sGiliran' }, el('span'), el('b', {}, el('i'))));
    $('sMula').innerHTML = ''; $('sTamat').textContent = 'Tamat';
  }

  dengar() {
    $('mod').onclick = e => { const m = e.target.closest('button')?.dataset.mod; if (m) this.mod(m); };
    $('solatPilih').onclick = e => { const b = e.target.closest('.seg button'); if (!b) return; const k = b.parentNode.dataset.k; this.o[k] = k === 'waktu' ? b.dataset.v : b.dataset.v === '1'; if (k !== 'waktu') this.ingat.tulis(k, b.dataset.v); this.lukis(); };
    $('imam').onchange = e => { this.o.imam = e.target.value; this.ingat.tulis('imam', e.target.value); };
    $('sMula').onclick = () => { const s = this.solat.keadaan; if (s === 'jalan') this.solat.jeda(); else if (s === 'jeda') this.solat.sambung(); else this.mula(); };
    $('sTamat').onclick = () => { this.solat.tamat(); this.pemain.pergi('berdiri', { t: 1, main: false }); };
    this.solat.addEventListener('keadaan', () => this.lukis());
    this.solat.addEventListener('langkah', e => { const d = e.detail; $('sLangkah').textContent = `Rakaat ${d.r} daripada ${this.solat.jumlahRakaat(this.o)} · ${d.tajuk}`; $('sKemajuan').firstChild.style.transform = `scaleX(${(d.i + 1) / d.jumlah})`; });
    this.solat.addEventListener('baris', e => this.baris(e.detail));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.solat.jeda(); });
  }

  async mula() {
    this.o.jantina = this.panel.kiniModel?.jantina === 'wanita' ? 'wanita' : 'lelaki';
    try { this.kunci = await navigator.wakeLock?.request('screen'); } catch { /* tidak disokong */ }
    this.solat.mula({ ...this.o });
  }

  mod(m) { if (m !== 'solat' && this.solat.keadaan !== 'sedia') { this.solat.tamat(); this.pemain.pergi('berdiri', { t: 1, main: false }); } document.body.classList.toggle('modSolat', m === 'solat'); for (const b of $('mod').children) b.setAttribute('aria-selected', b.dataset.mod === m); if (m === 'solat') { this.panel.penerangan(false); this.pemain.berturut = this.pemain.ulang = false; this.pemain.henti(); this.panel.keadaan(); } this.lukis(); }

  baris({ teks: [arab, rumi, maksud], fasa, masa }) {
    const a = $('sArab'), tiadaRumi = !rumi; // niat bahasa Melayu: teks utama ialah ayat Melayu itu sendiri
    a.textContent = tiadaRumi ? '' : arab; $('sRumi').textContent = tiadaRumi ? arab : rumi; $('sMaksud').textContent = maksud;
    a.style.fontSize = ''; const p = $('sBaca'); let s = 34; while (p.scrollHeight > p.clientHeight + 1 && s > 20) { s -= 2; a.style.fontSize = s + 'px'; }
    const g = $('sGiliran'), i = g.querySelector('i'); g.dataset.fasa = fasa; g.firstChild.textContent = { dengar: 'Dengar', giliran: 'Giliran anda membaca', baca: 'Baca sekarang' }[fasa];
    i.style.animation = 'none'; if (masa) { void i.offsetWidth; i.style.animation = `isi ${masa}s linear forwards`; }
  }

  lukis() {
    const s = this.solat.keadaan, jalan = s === 'jalan' || s === 'jeda', n = this.data.waktu[this.o.waktu];
    document.body.classList.toggle('solatJalan', jalan); document.body.classList.toggle('solatJeda', s === 'jeda');
    $('jantina').inert = jalan; $('bukaModel').disabled = jalan; $('mod').inert = jalan;
    for (const g of document.querySelectorAll('#solatPilih .seg')) for (const b of g.children) { const v = this.o[g.dataset.k]; b.setAttribute('aria-checked', String(v === true ? '1' : v === false ? '0' : v) === b.dataset.v); }
    $('imam').value = this.o.imam;
    $('solatPilih').hidden = jalan; $('solatJalan').hidden = !jalan; $('sTamat').hidden = !jalan;
    $('sMula').innerHTML = s === 'jalan' ? IKON.henti + 'Jeda' : s === 'jeda' ? IKON.main + 'Sambung' : IKON.main + (s === 'tamat' ? `Ulang solat ${n[0]}` : `Mula solat ${n[0]}`);
    $('sNota').hidden = jalan; $('sNota').textContent = s === 'tamat' ? `Solat ${n[0]} selesai.` : `${n[1]} rakaat, kira-kira ${this.solat.minit(this.o)} minit. ${this.o.penuh ? `Dengan iftitah, surah${this.o.waktu === 'subuh' ? ', qunut' : ''} dan selawat penuh.` : 'Bacaan wajib dan sunat yang pendek.'}${this.data.dalam_semakan?.length ? ` Gerakan ${this.data.dalam_semakan.join(', ')} masih dalam semakan.` : ''}`;
    if (!jalan) { this.kunci?.release?.(); this.kunci = null; }
    this.panel.ruang();
  }
}
