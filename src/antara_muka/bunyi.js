// Helaian bunyi dalam Tetapan, dan suis bunyi di lobi.
import { el } from './lobi.js';
import { IKONL } from './ikon.js';
import { LAGU } from '../lobi/bunyi.js';
import { Bahasa } from '../bahasa/bahasa.js';

const t = Bahasa.t, $ = id => document.getElementById(id);
const LAPIS = [['jemaah', 'Dengung Jemaah'], ['burung', 'Bunyi Burung'], ['langkah', 'Langkah Kaki'], ['budak', 'Suasana Kanak-kanak'], ['angin', 'Bunyi Angin']];

export class PanelBunyi {
  constructor({ bunyi }) { this.bunyi = bunyi; bunyi.addEventListener('ubah', () => this.suis()); Bahasa.apabila(() => this.suis()); }
  sambung(panel) { this.panel = panel; $('lBunyi').onclick = () => { this.bunyi.ubah({ senyap: !this.bunyi.o.senyap }); this.panel.kini === 'bunyi' && this.panel.isi(); }; this.suis(); }
  suis() { const b = $('lBunyi'), hidup = !this.bunyi.o.senyap; b.innerHTML = IKONL[hidup ? 'bunyi' : 'senyap']; b.setAttribute('aria-pressed', String(hidup)); b.setAttribute('aria-label', t('Bunyi')); }

  helaian() {
    const B = this.bunyi, o = B.o, lukis = () => this.panel.isi();
    const togol = (k, nama, info, hidup, buat) => el('div', { class: 'wUzur' }, el('div', {}, el('b', { teks: t(nama) }), info && el('small', { teks: t(info) })), el('button', { class: 'wSuis', role: 'switch', 'data-f': 's-' + k, 'aria-checked': String(hidup), 'aria-label': t(nama), klik: () => { buat(); lukis(); } }, el('i')));
    const aras = (k, nama, mati) => { // gerakan gelangsar terus kedengaran; helaian tidak dilukis semula supaya jari tidak terlepas
      const i = el('input', { type: 'range', min: 0, max: 100, step: 1, 'data-f': 'a-' + k, 'aria-label': t(nama), disabled: mati }), n = el('output', {}), papar = () => { i.style.setProperty('--k', i.value + '%'); n.textContent = i.value + '%'; i.setAttribute('aria-valuetext', i.value + '%'); }; i.value = o[k]; papar(); i.oninput = () => { papar(); B.ubah({ [k]: +i.value }); };
      return el('label', { class: 'bAras' + (mati ? ' mati' : '') }, el('span', { teks: t(nama) }), n, i);
    };
    const s = o.senyap;
    return ['Bunyi', [el('section', { class: 'nBaris' }, togol('senyap', 'Senyapkan semua', null, s, () => B.ubah({ senyap: !s })), aras('utama', 'Kelantangan Utama', s)),
      el('section', { class: 'nBaris' }, togol('muzik', 'Muzik Latar', 'Muzik instrumental yang tenang', o.mainMuzik, () => B.ubah({ mainMuzik: !o.mainMuzik })),
        el('div', { class: 'lSeg', role: 'radiogroup', 'aria-label': t('Pilihan lagu') }, ...LAGU.map(([k, n]) => el('button', { role: 'radio', 'data-f': 'l-' + k, 'aria-checked': String(o.lagu === k), disabled: s || !o.mainMuzik, teks: t(n), klik: () => { B.ubah({ lagu: k }); lukis(); } }))), aras('muzik', 'Kelantangan muzik', s || !o.mainMuzik)),
      el('section', { class: 'nBaris' }, togol('alam', 'Bunyi Persekitaran', 'Suasana di dataran masjid', o.mainAlam, () => B.ubah({ mainAlam: !o.mainAlam })), aras('alam', 'Kelantangan persekitaran', s || !o.mainAlam), ...LAPIS.map(([k, n]) => aras(k, n, s || !o.mainAlam))),
      el('p', { class: 'lNota', teks: t('Bunyi suasana diperlahankan semasa Belajar Solat, dan berhenti semasa bacaan, al-Quran atau azan dimainkan.') }),
      el('button', { class: 'wPaut wKiri', 'data-f': 'asal', teks: t('Kembali ke tetapan asal'), klik: () => { B.asal(); lukis(); } })]];
  }
}
