// Antara muka: senarai posisi, penerangan, kawalan main, kamera dan ujian model.
import { IKON } from './ikon.js';
import { Bahasa } from '../bahasa/bahasa.js';

const $ = id => document.getElementById(id);
const buat = (tag, sifat = {}, ...anak) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(sifat)) if (k === 'teks') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v);
  e.append(...anak.filter(Boolean)); return e;
};
const KELAJUAN = [1, 0.5, 0.25];
const SUDUT = [['Depan', { az: 0, el: 5 }], ['Sisi kanan', { az: -88, el: 5 }], ['Sisi kiri', { az: 88, el: 5 }], ['Belakang', { az: 180, el: 10 }], ['Atas', { az: 0, el: 74 }]];
const FOKUS = [['Seluruh badan', 'badan'], ['Tangan', 'tangan'], ['Telunjuk', 'jari'], ['Kaki', 'kaki'], ['Kepala', 'kepala']];
const SUDUT_FOKUS = { tangan: { az: 16, el: 18 }, jari: { az: -52, el: 18 }, kaki: { az: -160, el: 18 }, kepala: { az: 10, el: 5 } };

export class Panel {
  constructor({ data, model, pemain, kamera, tukarModel, tukarSuasana, ujiModel, tukarBahasa }) {
    Object.assign(this, { data, model, pemain, kamera, tukarModel, tukarSuasana, ujiModel, tukarBahasa });
    this.bina(); this.dengar();
  }

  bina() {
    for (const [id, i] of Object.entries({ zumMasuk: 'tambah', zumKeluar: 'tolak', bukaKamera: 'kamera', bukaModel: 'kubus', bukaBahasa: 'dunia', undur: 'undur', maju: 'maju', ulang: 'ulang' })) $(id).innerHTML = IKON[i];
    $('laju').textContent = '1×';
    // avatar
    for (const m of this.model) $('jantina').append(buat('button', { role: 'radio', 'data-id': m.id, 'aria-checked': 'false', teks: m.nama }));
    // senarai posisi, dipisahkan antara yang disahkan dan yang masih disemak
    const kumpulan = [['disahkan', 'Disahkan'], ['dalam_semakan', 'Dalam semakan']];
    for (const [k, tajuk] of kumpulan) {
      const p = this.data.posisi.filter(x => x.semakan.status === k); if (!p.length) continue;
      $('senarai').append(buat('div', { class: 'kumpulan', 'data-status': k }, buat('h3', { teks: tajuk }), buat('div', { class: 'baris' }, ...p.map(x =>
        buat('button', { class: 'posisi', 'data-id': x.id }, buat('span', { class: 'gambar' }), buat('span', { class: 'label', teks: x.nama }))))));
    }
    // kamera
    const kotak = (tajuk, isi) => [buat('h3', { teks: tajuk }), buat('div', { class: 'cip' }, ...isi)];
    $('kamera').append(...kotak('Sudut', SUDUT.map(([n, s], i) => buat('button', { teks: n, 'data-sudut': String(i) }))), ...kotak('Fokus', FOKUS.map(([n, f]) => buat('button', { teks: n, 'data-fokus': f }))));
    $('bahasa').append(...Bahasa.senarai.map(([k, n]) => buat('button', { teks: n, lang: k, 'data-bahasa': k })));
    $('model').append(buat('h3', { teks: 'Uji model 3D anda' }), buat('p', { teks: 'Pilih fail GLB dengan rangka humanoid (Mixamo, Unreal, VRM). Gerakan solat dipindahkan ke model itu. Fail kekal dalam telefon anda.' }),
      buat('label', { class: 'fail' }, buat('span', { teks: 'Pilih fail GLB' }), buat('input', { type: 'file', accept: '.glb,.gz,.vrm', id: 'failModel' })));
  }

  dengar() {
    const p = this.pemain;
    $('jantina').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id) this.tukarModel(id); };
    $('senarai').onclick = e => { const id = e.target.closest('.posisi')?.dataset.id; if (id) { p.berturut = false; this.keadaan(); p.pergi(id); } };
    $('suasana').onclick = () => this.tukarSuasana();
    $('main').onclick = () => p.togol();
    $('undur').onclick = () => p.langkah(-1); $('maju').onclick = () => p.langkah(1);
    $('ulang').onclick = () => { p.ulang = !p.ulang; if (p.ulang && p.kemajuan >= 1 && !p.berturut) p.mulaSemula(); this.keadaan(); };
    $('berturut').onclick = () => { p.berturut = !p.berturut; if (p.berturut) p.main_ ? (p.siapTahan = 1) : p.main(); this.keadaan(); };
    $('laju').onclick = () => { p.laju = KELAJUAN[(KELAJUAN.indexOf(p.laju) + 1) % KELAJUAN.length]; this.keadaan(); };
    $('garis').oninput = e => p.cari(e.target.value / 1000);
    $('zumMasuk').onclick = () => this.kamera.zum(0.8); $('zumKeluar').onclick = () => this.kamera.zum(1.25);
    const timbul = (b, k) => { $(b).onclick = () => { const buka = $(k).hidden; this.tutup(); $(k).hidden = !buka; $(b).setAttribute('aria-expanded', buka); }; };
    timbul('bukaKamera', 'kamera'); timbul('bukaModel', 'model'); timbul('bukaBahasa', 'bahasa');
    $('bahasa').onclick = e => { const b = e.target.dataset.bahasa; if (b) { this.tutup(); this.tukarBahasa(b); } };
    Bahasa.apabila(() => { if (p.kini) { this.posisi(p.kini, false); this.keadaan(); } for (const b of $('bahasa').children) b.setAttribute('aria-pressed', b.dataset.bahasa === Bahasa.kini); });
    $('kamera').onclick = e => {
      const d = e.target.dataset; if (d.sudut) this.kamera.ke({ ...SUDUT[d.sudut][1], fokus: 'badan' });
      if (d.fokus) this.kamera.ke({ ...(SUDUT_FOKUS[d.fokus] || p.kini.kamera), fokus: d.fokus });
      if (d.sudut || d.fokus) this.tutup();
    };
    $('failModel').onchange = async e => { const f = e.target.files[0]; if (f) { this.tutup(); await this.ujiModel(f); e.target.value = ''; } };
    const buka = () => this.penerangan(!document.body.classList.contains('buka'));
    $('tarik').onclick = buka; $('baca').onclick = buka;
    // seret pemegang panel ke atas atau ke bawah
    let y0 = null; $('panel').addEventListener('touchstart', e => { y0 = e.target.closest('#tarik,#tajuk') ? e.touches[0].clientY : null; }, { passive: true });
    $('panel').addEventListener('touchend', e => { if (y0 === null) return; const d = e.changedTouches[0].clientY - y0; if (Math.abs(d) > 30) this.penerangan(d < 0); y0 = null; }, { passive: true });
    $('kanvas').addEventListener('pointerdown', () => this.tutup());
    p.addEventListener('posisi', e => this.posisi(e.detail)); p.addEventListener('keadaan', () => this.keadaan());
    addEventListener('keydown', e => {
      if (e.target.matches('input,select') || document.body.classList.contains('modSolat')) return;
      const k = { ' ': () => p.togol(), ArrowRight: () => p.langkah(1), ArrowLeft: () => p.langkah(-1), r: () => p.mulaSemula(), Escape: () => { this.tutup(); this.penerangan(false); } }[e.key];
      if (k && !(e.key === ' ' && e.target.matches('button'))) { e.preventDefault(); k(); }
    });
    new ResizeObserver(() => this.ruang()).observe($('panel')); addEventListener('resize', () => this.ruang());
  }

  tutup() { for (const [b, k] of [['bukaKamera', 'kamera'], ['bukaModel', 'model'], ['bukaBahasa', 'bahasa']]) { $(k).hidden = true; $(b).setAttribute('aria-expanded', 'false'); } }
  penerangan(b) { document.body.classList.toggle('buka', b); for (const i of ['tarik', 'baca']) $(i).setAttribute('aria-expanded', b); $('baca').textContent = b ? 'Tutup' : 'Penerangan'; if (b) $('butiran').scrollTop = 0; }

  // beritahu kamera kawasan mana yang dilindungi panel
  ruang() {
    const lebar = innerWidth, r = $('panel').getBoundingClientRect(), luas = matchMedia('(min-width:900px),(orientation:landscape) and (max-height:560px)').matches;
    if (luas) this.kamera.ruang({ kiri: 0, kanan: lebar - r.left, atas: 0, bawah: 0 }); else this.kamera.ruang({ kiri: 0, kanan: 0, atas: 56, bawah: innerHeight - r.top });
  }

  posisi(p, gerakKamera = true) {
    const t = Bahasa.t;
    $('nama').textContent = p.nama; $('ringkas').textContent = p.ringkas;
    const s = p.semakan, sah = s.status === 'disahkan', jantina = this.kiniModel?.jantina;
    $('butiran').replaceChildren(...[
      buat('p', { class: 'lencana', 'data-status': s.status }, buat('b', { teks: sah ? 'Disahkan' : 'Dalam semakan' }), document.createTextNode(' ' + this.data.status[s.status])),
      buat('p', { class: 'hukum', 'data-siap': '', teks: [p.nama2, p.hukum].filter(Boolean).map(x => t(x)).join(' · ') }),
      buat('ol', {}, ...p.langkah.map(x => buat('li', { teks: x }))),
      p.lelaki && jantina !== 'wanita' && buat('p', { class: 'beza' }, buat('b', { teks: 'Lelaki. ' }), document.createTextNode(p.lelaki)),
      p.wanita && jantina !== 'lelaki' && buat('p', { class: 'beza' }, buat('b', { teks: 'Wanita. ' }), document.createTextNode(p.wanita)),
      buat('p', { class: 'rujukan', 'data-siap': '' }, document.createTextNode(t('Rujukan:') + ' '), buat('a', { href: this.data.sumber[0].url, target: '_blank', rel: 'noopener', teks: p.rujukan.sumber }), document.createTextNode(`, ${t('muka surat')} ${p.rujukan.muka.replace('hingga', t('hingga'))}.`))].filter(Boolean));
    for (const g of document.querySelectorAll('.gambar')) g.style.backgroundImage = `url(aset/posisi/${jantina === 'wanita' ? 'wanita' : 'lelaki'}/${g.parentNode.dataset.id}.webp)`;
    for (const b of document.querySelectorAll('.posisi')) { const kini = b.dataset.id === p.id; if (kini) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); if (kini) { const w = $('senarai'); if (w.scrollWidth > w.clientWidth) w.scrollTo({ left: b.getBoundingClientRect().left - w.getBoundingClientRect().left + w.scrollLeft - w.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); else b.scrollIntoView({ block: 'nearest' }); } }
    if (gerakKamera && !document.body.classList.contains('solatJalan')) this.kamera.ke({ ...p.kamera, fokus: 'badan' });
  }

  keadaan() {
    const p = this.pemain, jalan = p.main_ && !p.tamat || p.main_ && (p.berturut || p.ulang);
    const tamat = p.tamat && !jalan;
    $('main').innerHTML = jalan ? IKON.henti : tamat ? IKON.semula : IKON.main; $('main').setAttribute('aria-label', jalan ? 'Berhenti' : tamat ? 'Main semula' : 'Main');
    $('ulang').setAttribute('aria-pressed', p.ulang); $('berturut').setAttribute('aria-pressed', p.berturut);
    $('laju').textContent = p.laju + '×'; $('laju').setAttribute('aria-label', Bahasa.t('Kelajuan {n} kali', { n: p.laju })); $('laju').classList.toggle('hidup', p.laju !== 1);
  }

  bingkai() { const g = $('garis'); if (document.activeElement !== g || this.pemain.main_) { const v = Math.round(this.pemain.kemajuan * 1000); if (+g.value !== v) g.value = v; } g.style.setProperty('--k', this.pemain.kemajuan * 100 + '%'); }

  modelKini(m) {
    this.kiniModel = m.info;
    for (const b of $('jantina').children) b.setAttribute('aria-checked', b.dataset.id === m.info.id);
    document.body.dataset.avatar = m.info.jantina === 'wanita' ? 'wanita' : 'lelaki';
    if (this.pemain.kini) this.posisi(this.pemain.kini);
  }

  suasanaKini(mod) { document.body.className = document.body.className.replace(/siang|malam/, mod); $('suasana').innerHTML = mod === 'siang' ? IKON.bulan : IKON.matahari; $('suasana').setAttribute('aria-label', mod === 'siang' ? 'Tukar ke malam' : 'Tukar ke siang'); }

  kemajuan(n, teks) { const m = $('muat'); m.querySelector('i').style.transform = `scaleX(${n})`; if (teks) $('muatTeks').textContent = teks; }
  siap() { $('muat').classList.add('siap'); setTimeout(() => $('muat').remove(), 700); this.ruang(); }
  maklum(teks, ms = 6000) { const m = $('makluman'); m.textContent = teks; m.hidden = false; clearTimeout(this.tM); if (ms) this.tM = setTimeout(() => { m.hidden = true; }, ms); }
  sibuk(b) { document.body.classList.toggle('sibuk', b); }
}
