// iPrayer 3D: titik mula aplikasi.
import { Timer } from 'three';
import { muatJSON } from './teras/muat.js';
import { Pentas } from './teras/pentas.js';
import { Masjid } from './teras/masjid.js';
import { Avatar } from './teras/avatar.js';
import { Pemain } from './teras/pemain.js';
import { Kamera } from './teras/kamera.js';
import { Panel } from './antara_muka/panel.js';

const ingat = { // storan pelayar boleh disekat; jangan sampai app terhenti
  baca(k, l) { try { return localStorage.getItem('iprayer3d.' + k) ?? l; } catch { return l; } },
  tulis(k, v) { try { localStorage.setItem('iprayer3d.' + k, v); } catch { /* tidak mengapa */ } },
};
const gagal = t => { const m = document.getElementById('muat'); if (m) { m.classList.add('gagal'); document.getElementById('muatTeks').textContent = t; } };

async function mula() {
  let pentas;
  try { pentas = new Pentas(document.getElementById('kanvas')); } catch { return gagal('Pelayar ini tidak menyokong paparan 3D (WebGL 2). Cuba Chrome versi terkini.'); }
  const [data, senaraiModel] = await Promise.all([muatJSON('data/posisi.json'), muatJSON('data/model.json')]);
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
  const panel = new Panel({ data, model, pemain, kamera, tukarModel, tukarSuasana: () => suasana(masjid.mod === 'siang' ? 'malam' : 'siang'), ujiModel });

  // muat masjid dan avatar serentak
  const maju = { a: 0, b: 0 }, lapor = () => panel.kemajuan(maju.a * 0.25 + maju.b * 0.7, maju.b > 0.5 ? 'Memuatkan avatar' : 'Memuatkan masjid');
  const pilihan = peta.get(ingat.baca('model')) ?? model.find(m => m.lalai) ?? model[0];
  const [m] = await Promise.all([avatar.muat(pilihan, n => { maju.b = n; lapor(); }), masjid.muat('aset/masjid/', n => { maju.a = n; lapor(); })]);
  const lalai = (j => j >= 7 && j < 19 ? 'siang' : 'malam')(new Date().getHours());
  suasana(ingat.baca('suasana', lalai));
  await avatar.pakai(m); pemain.pergi(data.urutan[0], { segera: true }); panel.modelKini(m); panel.ruang();
  kamera.ke({ ...pemain.kini.kamera, segera: true });

  // gelung lukisan
  const jam = new Timer(); jam.connect(document);
  let lalu = performance.now(), berjalan = true;
  const bingkai = kini => {
    if (!berjalan) return;
    const ms = kini - lalu; lalu = kini; jam.update(kini);
    const dt = Math.min(0.1, jam.getDelta()), masa = jam.getElapsed();
    avatar.kemaskini(pemain.kemaskini(dt), masa);
    masjid.ikut(avatar.titik('Hips'));
    kamera.kemaskini(dt); panel.bingkai();
    pentas.lukis(); pentas.ukur(ms, kini);
  };
  pentas.r.setAnimationLoop(bingkai);
  pentas.kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); panel.maklum('Paparan 3D terhenti seketika. Muat semula halaman jika tidak kembali.', 0); });
  panel.kemajuan(1); requestAnimationFrame(() => panel.siap());

  // untuk ujian automatik dan pembangunan
  window.iprayer3d = { pentas, masjid, avatar, pemain, kamera, panel, suasana, tukarModel, bingkai, henti() { berjalan = false; }, siap: true };
}

mula().catch(e => { console.error(e); gagal('Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.'); });
