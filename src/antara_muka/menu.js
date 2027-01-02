// Menu aksi avatar: muncul apabila avatar di lobi diketuk. Hanya menghubungkan ciri sedia ada:
// tukar avatar (tukarModel), Kompas Kiblat (Pocket Qibla), tasbih dan Kira Rakaat. Tiada logik ciri di sini.
import { IKON, IKONL } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';
import { el } from './lobi.js';

const t = Bahasa.t, $ = id => document.getElementById(id);
const AKSI = [['jantina', 'Tukar jantina', 'Tukar avatar lelaki atau perempuan.', 'profil'], ['kiblat', 'Kompas Kiblat', 'Cari arah kiblat.', 'kompas'], ['tasbih', 'Tasbih', 'Kira zikir harian.', 'tasbih'], ['rakaat', 'Kira Rakaat', 'Kamera atau suara mengira rakaat.', 'rakaat']];
// Kira Rakaat belum diuji pada telefon sebenar: hanya kelihatan melalui pautan ?rakaat=1. Untuk membukanya kepada semua, buang baris penapis ini
const DIUJI = new URLSearchParams(location.search).get('rakaat') === '1', PILIHAN = AKSI.filter(a => a[0] !== 'rakaat' || DIUJI);
const SOROK = ['lAlat', 'lKiri', 'lKanan', 'lMula']; // diganti oleh menu buat sementara. Kepala dan navigasi bawah kekal boleh digunakan

export class MenuAvatar {
  constructor(o) { Object.assign(this, o); this.buka_ = false; // { lobi, ketuk, keadaan(), aksi: { kiblat, tasbih, rakaat, tukarJantina(jantina) → Promise<boolean> } }
    $('aTirai').onclick = () => this.tutup(); const b = $('lAvatar'); b.onclick = () => this.buka(true); b.onfocus = () => { const [x, y] = this.ketuk.skrin(); b.style.left = x + 'px'; b.style.top = y + 'px'; };
    Bahasa.apabila(() => this.buka_ && this.lukis()); }

  get terbuka() { return this.buka_; }

  buka(papanKekunci = false) {
    if (this.buka_ || !this.lobi.aktif || this.lobi.gerak) return; this.buka_ = true; this.papanKekunci = papanKekunci; this.pandangan = 'aksi'; clearTimeout(this.masa);
    const m = $('aMenu'); m.hidden = $('aTirai').hidden = false; this.lukis(); void m.offsetWidth; $('lobi').classList.add('adaMenu'); for (const x of SOROK) $(x).inert = true;
    this.henti = new AbortController(); const o = { signal: this.henti.signal };
    addEventListener('keydown', e => this.kekunci(e), o); addEventListener('resize', () => this.ruang(), o);
    // butang lain (navigasi, waktu solat, tetapan) terus berfungsi: menu ditutup dahulu
    $('lobi').addEventListener('click', e => { if (!m.contains(e.target) && e.target.closest('button')) this.tutup({ fokus: false }); }, { ...o, capture: true });
    (papanKekunci ? m.querySelector('[data-aksi]') : m).focus({ preventScroll: true });
  }

  tutup({ fokus = true, segera = false } = {}) {
    if (!this.buka_) return; this.buka_ = false; this.henti.abort(); $('lobi').classList.remove('adaMenu'); for (const x of SOROK) $(x).inert = false; this.lobi.menu(null, segera);
    const sorok = () => { if (!this.buka_) $('aMenu').hidden = $('aTirai').hidden = true; }; if (segera) sorok(); else this.masa = setTimeout(sorok, 240);
    if (fokus && this.papanKekunci) $('lAvatar').focus({ preventScroll: true });
  }

  kekunci(e) {
    if (e.key === 'Escape') { e.preventDefault(); return this.pandangan === 'jantina' ? this.tukarPandangan('aksi') : this.tutup(); }
    const arah = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!arah || !$('aMenu').contains(document.activeElement)) return;
    const b = [...$('aMenu').querySelectorAll('button:not([disabled])')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(i + arah + b.length) % b.length].focus();
  }

  // babak dikecilkan dan dianjak ke ruang yang tinggal, supaya avatar dan Kaabah kekal kelihatan
  ruang() { if (!this.buka_) return; const m = $('aMenu'), w = innerWidth, h = innerHeight; this.lobi.menu(h > w ? { bawah: h - m.offsetTop + 8 } : { sisi: m.offsetLeft > w / 2 ? 'kanan' : 'kiri', lebar: m.offsetLeft > w / 2 ? w - m.offsetLeft : m.offsetLeft + m.offsetWidth }); }

  tukarPandangan(p) { this.pandangan = p; this.pilihan = this.keadaan().jantina; this.lukis(); $('aMenu').querySelector(p === 'jantina' ? '[aria-checked=true]' : '[data-aksi=jantina]').focus({ preventScroll: true }); }
  pilih(id) { if (id === 'jantina') return this.tukarPandangan('jantina'); this.tutup({ fokus: false }); this.aksi[id](); }

  lukis() {
    const m = $('aMenu'), jantina = this.pandangan === 'jantina', f = m.contains(document.activeElement) ? document.activeElement.dataset.f : null; m.dataset.pandangan = this.pandangan; m.dataset.bil = PILIHAN.length; $('aTajuk').textContent = t(jantina ? 'Tukar jantina' : 'Pilih aksi');
    $('aIsi').replaceChildren(...(jantina ? this.isiJantina() : PILIHAN.map(([id, nama, info, ikon]) => el('button', { class: 'aPilih', 'data-aksi': id, 'data-f': id, klik: () => this.pilih(id) }, el('span', { class: 'aIkon', html: IKONL[ikon], 'aria-hidden': 'true' }), el('span', { class: 'aTeks' }, el('b', { teks: t(nama) }), el('small', { teks: t(info) })), el('span', { class: 'aAnak', html: IKON.maju, 'aria-hidden': 'true' })))));
    $('aBawah').replaceChildren(...(jantina ? [el('button', { class: 'aTutup', 'data-f': 'kembali', teks: t('Kembali'), disabled: this.memuat, klik: () => this.tukarPandangan('aksi') }), el('button', { class: 'aSah', 'data-f': 'sah', disabled: this.memuat, teks: t(this.memuat ? 'Memuatkan avatar' : 'Sahkan'), klik: () => this.sahkan() })] : [el('button', { class: 'aTutup', 'data-f': 'tutup', klik: () => this.tutup() }, el('span', { html: IKON.tutup, 'aria-hidden': 'true' }), el('span', { teks: t('Tutup') }))]));
    if (f) m.querySelector(`[data-f=${f}]`)?.focus({ preventScroll: true }); this.ruang();
  }

  isiJantina() {
    const k = this.keadaan().kepala === 'songkok' ? 'songkok' : 'serban', j = [['lelaki', 'Lelaki', k], ['wanita', 'Perempuan', 'wanita']];
    return [el('div', { class: 'aJantina', role: 'radiogroup', 'aria-label': t('Tukar jantina') }, ...j.map(([id, nama, g]) => el('button', { role: 'radio', 'data-f': id, 'aria-checked': String(this.pilihan === id), disabled: this.memuat, klik: () => { this.pilihan = id; this.lukis(); } }, el('img', { src: `aset/profil/penuh-${g}.webp`, alt: '', width: 240, height: 280 }), el('b', { teks: t(nama) }))))];
  }

  async sahkan() {
    if (this.memuat) return; if (this.pilihan === this.keadaan().jantina) return this.tutup();
    this.memuat = true; this.lukis(); let ok = false; try { ok = await this.aksi.tukarJantina(this.pilihan); } finally { this.memuat = false; } if (this.buka_) ok ? this.tutup() : this.lukis();
  }
}
