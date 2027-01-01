// Helaian tasbih: satu butang besar untuk mengira, biji tasbih mengelilinginya.
import { el } from './lobi.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { ZIKIR } from '../ibadah/tasbih.js';

const t = Bahasa.t, $ = id => document.getElementById(id);

export class PanelTasbih {
  constructor({ tasbih, bacaan }) { Object.assign(this, { tasbih, bacaan }); this.akhir = ''; }
  sambung(panel) { this.panel = panel; }
  async buka() { this.batal = null; try { this.kunci = await navigator.wakeLock?.request('screen'); } catch { /* tidak disokong */ } }
  tutup() { this.kunci?.release?.(); this.kunci = null; }

  biji() { // 33 biji; sasaran 100 berkongsi biji yang sama
    let h = ''; for (let i = 0; i < 33; i++) { const a = (i + .5) / 33 * 2 * Math.PI, x = 150 + Math.sin(a) * 134, y = 150 - Math.cos(a) * 134; h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9.2"/>`; }
    return `<svg viewBox="0 0 300 300" aria-hidden="true"><circle class="tali" cx="150" cy="150" r="134"/><g id="tBiji">${h}</g></svg>`;
  }
  helaian() {
    const T = this.tasbih, o = T.o, b = this.bacaan, pilih = el('div', { class: 'lSeg tPilih', role: 'radiogroup', 'aria-label': t('Zikir') }, ...Object.entries(ZIKIR).map(([k, [n]]) => el('button', { role: 'radio', 'data-f': 'z-' + k, 'aria-checked': String(o.pilih === k), teks: t(n), klik: () => { this.batal = null; T.pilih(k); this.panel.isi(); } })));
    const baca = T.kunci.length ? T.kunci.map(k => el('div', {}, el('p', { lang: 'ar', dir: 'rtl', teks: b[k][0] }), el('p', { dir: 'auto', teks: b[k][1] }), el('small', { teks: t(b[k][2]) }))) : [el('small', { teks: t('Kira apa-apa zikir yang anda baca.') })];
    const butang = T.selesai ? el('div', { class: 'tSiap' }, el('b', { teks: t('Alhamdulillah, selesai') }), el('small', { teks: t('Tutup dengan tahlil di atas.') }), el('button', { class: 'lTuntut', 'data-f': 'lagi', teks: t('Mula semula'), klik: () => { T.semula(); this.panel.isi(); } }))
      : el('button', { id: 'tKira', 'data-f': 'kira', html: this.biji(), klik: () => this.kira() }, el('span', {}, el('b', { id: 'tNombor' }), el('small', { id: 'tSasar' })));
    queueMicrotask(() => this.lukis());
    return ['Tasbih', [pilih, el('div', { class: 'tBaca' + (T.selesai ? ' padat' : '') }, ...baca), butang,
      el('div', { class: 'tAlat' }, el('button', { class: 'wPaut', id: 'tUndur', 'data-f': 'undur', teks: t('Undur satu'), klik: () => { const k = T.kunci[0]; T.undur(); T.kunci[0] !== k ? this.panel.isi() : this.lukis(); } }), el('p', { id: 'tJumlah' }), this.batal ? el('button', { class: 'wPaut', 'data-f': 'semula', teks: t('Batal'), klik: () => { this.batal(); this.batal = null; this.panel.isi(); } }) : T.selesai ? el('span') : el('button', { class: 'wPaut', id: 'tSemula', 'data-f': 'semula', teks: t('Mula semula'), klik: () => { this.batal = T.semula(); this.panel.isi(); } })),
      !T.berangkai && el('div', { class: 'lMedan' }, el('h3', { teks: t('Sasaran') }), el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Sasaran') }, ...[[33, '33'], [100, '100'], [0, t('Tiada had')]].map(([n, x]) => el('button', { role: 'radio', 'data-f': 's-' + n, 'aria-checked': String(o.sasar === n), teks: x, klik: () => { T.tetapSasar(n); this.panel.isi(); } })))),
      el('div', { class: 'wUzur' }, el('div', {}, el('b', { teks: t('Getaran') }), el('small', { teks: t('vibrate' in navigator ? 'Bergetar setiap kiraan, dan lebih lama bila cukup.' : 'Telefon ini tak menyokong getaran dalam pelayar.') })), 'vibrate' in navigator && el('button', { class: 'wSuis', role: 'switch', 'data-f': 'getar', 'aria-checked': String(o.getar), 'aria-label': t('Getaran'), klik: () => { T.getar(!o.getar); this.panel.isi(); } }, el('i')))]];
  }
  kira() {
    const T = this.tasbih, k = T.kunci[0], r = T.kira(); if (T.o.getar) navigator.vibrate?.(r === 'kira' ? 14 : r === 'selesai' ? [60, 70, 60, 70, 160] : [60, 60, 90]);
    if (this.batal || r === 'selesai' || T.kunci[0] !== k) { this.batal = null; this.panel.isi(); } else this.lukis(r === 'cukup');
  }
  // hanya nombor dan biji berubah, supaya kiraan laju tidak tersangkut
  lukis(cukup) {
    const T = this.tasbih, o = T.o, b = $('tKira'); if ($('tUndur')) { $('tUndur').disabled = !T.bolehUndur; if ($('tSemula')) $('tSemula').disabled = T.kosong; $('tJumlah').textContent = t('Hari ini {n}', { n: T.jumlah }); } if (!b) return;
    const n = cukup ? T.sasar : o.n, s = T.sasar, penuh = s ? Math.floor(n / s * 33 + 1e-6) : n % 33 || (n ? 33 : 0); $('tNombor').textContent = n; $('tSasar').textContent = s ? T.berangkai ? t('daripada {n}', { n: s }) : o.pusing ? `${t('daripada {n}', { n: s })} · ${t('pusingan {n}', { n: o.pusing + (cukup ? 0 : 1) })}` : t('daripada {n}', { n: s }) : t('Tekan untuk kira');
    [...$('tBiji').children].forEach((e, i) => e.classList.toggle('ada', i < penuh)); b.setAttribute('aria-label', `${t('Kira zikir')}, ${n}${s ? ` / ${s}` : ''}`);
    b.classList.remove('tekan'); void b.offsetWidth; if (n) b.classList.add('tekan');
  }
}
