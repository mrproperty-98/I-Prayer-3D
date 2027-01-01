// Helaian notifikasi: empat jenis, setiap satu boleh dihidupkan berasingan.
import { el } from './lobi.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { WAKTU } from '../ibadah/waktu.js';
import { FARDU } from '../ibadah/jejak.js';

const t = Bahasa.t;

export class PanelNotifikasi {
  constructor({ noti }) { this.noti = noti; noti.addEventListener('ubah', () => this.panel?.kini === 'notifikasi' && this.panel.isi()); }
  sambung(panel) { this.panel = panel; }
  helaian() {
    const N = this.noti, o = N.o, x = N.halangan, nota = s => el('p', { class: 'lNota', teks: t(s) });
    const baris = (k, nama, info, ...isi) => el('section', { class: 'nBaris' }, el('div', { class: 'wUzur' }, el('div', {}, el('b', { teks: t(nama) }), el('small', { teks: t(info) })), el('button', { class: 'wSuis', role: 'switch', 'data-f': 'n-' + k, 'aria-checked': String(o[k]), 'aria-label': t(nama), disabled: !!x || N.sibuk, klik: () => N.togol(k) }, el('i'))), ...(o[k] ? isi : []));
    const masa = (k, nama) => { const i = el('input', { class: 'lMasuk nJam', type: 'time', 'data-f': 'j-' + k, 'aria-label': t(nama) }); i.value = o[k]; i.onchange = () => N.jam(k, i.value); return el('label', { class: 'nMasa' }, el('span', { teks: t(nama) }), i); };
    return ['Notifikasi', [x === 'pasang' ? el('div', { class: 'nPasang' }, el('b', { teks: t('Di iPhone, notifikasi hanya boleh dihidupkan selepas app ditambah ke Skrin Utama:') }), el('ol', {}, ...['Buka laman ini dalam Safari.', 'Tekan butang Kongsi, kemudian Tambah ke Skrin Utama.', 'Buka iPrayer 3D dari ikon itu, kemudian hidupkan notifikasi di sini.'].map(s => el('li', { teks: t(s) })))) : x ? nota("Pelayar ini tak menyokong notifikasi. Cuba buka dalam Chrome.") : nota('Sampai walaupun app ditutup. Perlu internet.'),
      N.kata && el('p', { class: 'lKata', role: 'status', teks: t(N.kata) }), N.kata.startsWith('Tetapkan tempat') && el('button', { class: 'wPaut', 'data-f': 'keTempat', teks: t('Tetapkan tempat anda'), klik: () => this.panel.buka('waktu', this.panel.dari) }),
      el('div', {}, baris('waktu', 'Masuk waktu solat', 'Tekan notifikasi untuk dengar takbir', el('div', { class: 'lSeg nWaktu' }, ...FARDU.map((w, i) => el('button', { role: 'checkbox', 'data-f': 'w-' + w, 'aria-checked': String(!!(o.w >> i & 1)), teks: t(WAKTU[w]), klik: () => N.pilihWaktu(w) })))),
        baris('ingat', 'Peringatan', '2 kali sehari'), baris('qada', 'Solat yang belum diqada', 'Sebelum tidur, hanya kalau ada yang tertinggal', masa('tidur', 'Waktu tidur')),
        baris('tahajud', 'Bangun tahajud', 'Ini notifikasi, bukan penggera. Pastikan bunyi notifikasi telefon dihidupkan sebelum tidur.', masa('bangun', 'Masa bangun'))),
      nota('Untuk menghantar notifikasi, kami simpan alamat notifikasi pelayar anda, bahasa, zon waktu solat dan pilihan di atas. Nama dan rekod solat anda tak dihantar. Semuanya dipadam bila notifikasi dimatikan.')]];
  }
}
