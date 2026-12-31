// iPrayer 3D: titik mula aplikasi.
import { muatJSON } from './teras/muat.js';
import { Pentas } from './teras/pentas.js';
import { Masjid } from './teras/masjid.js';
import { Avatar } from './teras/avatar.js';
import { Pemain } from './teras/pemain.js';
import { Kamera } from './teras/kamera.js';
import { Bahasa } from './bahasa/bahasa.js';
import { Panel } from './antara_muka/panel.js';
import { Solat } from './solat/solat.js';
import { PanelSolat } from './antara_muka/solat.js';

const ingat = { // storan pelayar boleh disekat; jangan sampai app terhenti
  baca(k, l) { try { return localStorage.getItem('iprayer3d.' + k) ?? l; } catch { return l; } },
  tulis(k, v) { try { localStorage.setItem('iprayer3d.' + k, v); } catch { /* tidak mengapa */ } },
};
const gagal = t => { const m = document.getElementById('muat'); if (m) { m.classList.add('gagal'); document.getElementById('muatTeks').textContent = t; } };

async function mula() {
  await Bahasa.pilih(ingat.baca('bahasa', 'ms')).catch(() => {});
  let pentas;
  try { pentas = new Pentas(document.getElementById('kanvas')); } catch { return gagal('Pelayar ini tidak menyokong paparan 3D (WebGL 2). Cuba Chrome versi terkini.'); }
  const [data, senaraiModel, dataSolat] = await Promise.all([muatJSON('data/posisi.json'), muatJSON('data/model.json'), muatJSON('data/solat.json')]);
  const model = senaraiModel.model, masjid = new Masjid(pentas), avatar = new Avatar(pentas.babak, data.posisi.map(p => p.klip));
  const pemain = new Pemain(avatar, data.posisi, data.urutan), kamera = new Kamera(pentas, avatar);
  const peta = new Map(model.map(m => [m.id, m]));

  const suasana = mod => { masjid.suasana(mod); panel.suasanaKini(mod); ingat.tulis('suasana', mod); };
  let giliran = 0;
  const tukarModel = async (id, info = peta.get(id)) => {
    const g = ++giliran; panel.sibuk(true);
    try {
      const m = await avatar.muat(info);
      // model tanpa klip dipandu oleh avatar kita yang sama jantina
      const sumber = m.lengkap ? null : await avatar.muat(peta.get(panel.kiniModel?.jantina === 'wanita' ? 'wanita' : 'lelaki') ?? model[0]);
      if (g !== giliran) return;
      await avatar.pakai(m, sumber); pemain.sambungModel(); panel.modelKini(m);
      if (!info.bait) ingat.tulis('model', id);
    } catch (e) { console.error(e); if (g === giliran) panel.maklum(e.message || 'Model tidak dapat dimuatkan. Semak sambungan internet dan cuba lagi.'); if (!avatar.kini) throw e; } finally { if (g === giliran) panel.sibuk(false); }
  };
  const ujiModel = async fail => tukarModel('uji', { id: 'uji-' + fail.name + fail.size, nama: fail.name, jantina: panel.kiniModel?.jantina, bait: await fail.arrayBuffer() });
  const panel = new Panel({ data, model, pemain, kamera, tukarModel, tukarSuasana: () => suasana(masjid.mod === 'siang' ? 'malam' : 'siang'), ujiModel,
    tukarBahasa: b => Bahasa.pilih(b).then(() => ingat.tulis('bahasa', Bahasa.kini), () => panel.maklum('Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.')) });

  const solat = new Solat({ data: dataSolat, pemain, kamera }), panelSolat = new PanelSolat({ solat, pemain, data: dataSolat, ingat, panel });

  // muat masjid dan avatar serentak
  const maju = { a: 0, b: 0 }, lapor = () => panel.kemajuan(maju.a * 0.25 + maju.b * 0.7, maju.b > 0.5 ? 'Memuatkan avatar' : 'Memuatkan masjid');
  const pilihan = peta.get(ingat.baca('model')) ?? model.find(m => m.lalai) ?? model[0];
  const [m] = await Promise.all([avatar.muat(pilihan, n => { maju.b = n; lapor(); }), masjid.muat('aset/masjid/', n => { maju.a = n; lapor(); })]);
  const lalai = (j => j >= 7 && j < 19 ? 'siang' : 'malam')(new Date().getHours());
  // sediakan kedua-dua suasana sekarang supaya pertukaran nanti tidak tersangkut
  const pilih = ingat.baca('suasana', lalai);
  masjid.suasana(pilih === 'siang' ? 'malam' : 'siang'); suasana(pilih);
  await Bahasa.pilih(Bahasa.kini); // terapkan pada butang yang baru dibina
  await avatar.pakai(m); pemain.pergi(data.urutan[0], { segera: true }); panel.modelKini(m); panel.ruang();
  kamera.ke({ ...pemain.kini.kamera, segera: true });

  // gelung lukisan
  const mudah = +ingat.baca('mutu', pentas.mutu); if (mudah > pentas.mutu) { pentas.mutu = Math.min(3, mudah); pentas.pasangMutu(); }
  pentas.selepasMutu = q => ingat.tulis('mutu', q);
  const meter = new URLSearchParams(location.search).has('ukur') ? Object.assign(document.body.appendChild(document.createElement('output')), { id: 'meter' }) : null;
  let lalu = performance.now(), masa = 0, berjalan = true, n = 0;
  const bingkai = kini => {
    if (!berjalan || document.hidden || !pentas.giliran(kini)) return;
    const dt = Math.min(0.1, Math.max(0, (kini - lalu) / 1000)); lalu = kini; masa += dt;
    const t0 = performance.now();
    solat.kemaskini(dt); avatar.kemaskini(pemain.kemaskini(dt), masa);
    masjid.ikut(avatar.titik('Hips'));
    kamera.kemaskini(dt);
    if (n++ % 6 === 0) panel.bingkai(); // panel tidak perlu dilukis semula setiap bingkai
    pentas.lukis();
    if (meter && n % 30 === 0) { const q = pentas.rentak; meter.textContent = `${q.fps} bingkai/s · skrin ${q.hz} Hz ÷${q.langkau} · lewat ${Math.round((q.nisbahLewat || 0) * 100)}% · CPU ${(performance.now() - t0).toFixed(1)} ms · mutu ${pentas.mutu} · ${Math.round(pentas.lebar * pentas.nisbah)}×${Math.round(pentas.tinggi * pentas.nisbah)}`; }
  };
  await pentas.r.compileAsync(pentas.babak, pentas.kamera).catch(() => {});
  pentas.lukis();
  pentas.r.setAnimationLoop(bingkai);
  pentas.kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); panel.maklum('Paparan 3D terhenti seketika. Muat semula halaman jika tidak kembali.', 0); });
  panel.kemajuan(1); requestAnimationFrame(() => panel.siap());
  // ambil avatar satu lagi ke cache pelayar semasa lapang, supaya tukar avatar lebih cepat
  if (!navigator.connection?.saveData) setTimeout(() => { for (const x of model) if (x.id !== m.info.id) fetch(x.url, { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); }, 6000);

  // untuk ujian automatik dan pembangunan
  window.iprayer3d = { Bahasa, pentas, masjid, avatar, pemain, kamera, panel, solat, panelSolat, suasana, tukarModel, bingkai, henti() { berjalan = false; }, siap: true };
}

mula().catch(e => { console.error(e); gagal('Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.'); });
