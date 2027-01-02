// iPrayer 3D: titik mula aplikasi.
import { muatJSON } from './teras/muat.js';
import { Pentas } from './teras/pentas.js';
import { Masjid } from './teras/masjid.js';
import { Haram } from './teras/haram.js';
import { Jemaah } from './teras/jemaah.js';
import { Tempat, ikutWaktu } from './teras/tempat.js';
import { Avatar } from './teras/avatar.js';
import { Pemain } from './teras/pemain.js';
import { Kamera } from './teras/kamera.js';
import { Bahasa } from './bahasa/bahasa.js';
import { Panel } from './antara_muka/panel.js';
import { Wirid } from './solat/wirid.js';
import { Solat } from './solat/solat.js';
import { PanelSolat } from './antara_muka/solat.js';
import { Lobi } from './lobi/lobi.js';
import { Burung } from './lobi/burung.js';
import { Bunyi } from './lobi/bunyi.js';
import { PanelBunyi } from './antara_muka/bunyi.js';
import { Kemajuan } from './lobi/kemajuan.js';
import { PanelLobi } from './antara_muka/lobi.js';
import { MenuAvatar } from './antara_muka/menu.js';
import { Ketuk } from './lobi/ketuk.js';
import { PanelWaktu } from './antara_muka/waktu.js';
import { PanelPoket, MATA } from './antara_muka/poket.js';
import { Lokasi } from './ibadah/lokasi.js';
import { Poket } from './poket/poket.js';
import { PanelRakaat } from './antara_muka/rakaat.js';
import { PanelTasbih } from './antara_muka/tasbih.js';
import { PanelNotifikasi } from './antara_muka/notifikasi.js';
import { Tasbih } from './ibadah/tasbih.js';
import { Notifikasi } from './ibadah/notifikasi.js';
import { Waktu, WAKTU } from './ibadah/waktu.js';
import { JejakSolat } from './ibadah/jejak.js';
import { Azan } from './ibadah/azan.js';
import { Pembaca } from './quran/pembaca.js';
import { IKON } from './antara_muka/ikon.js';

const ingat = { // storan pelayar boleh disekat; jangan sampai app terhenti
  baca(k, l) { try { return localStorage.getItem('iprayer3d.' + k) ?? l; } catch { return l; } },
  tulis(k, v) { try { localStorage.setItem('iprayer3d.' + k, v); } catch { /* tidak mengapa */ } },
};
const gagal = t => { const m = document.getElementById('muat'); if (m) { m.classList.add('gagal'); document.getElementById('muatTeks').textContent = t; } };

async function mula() {
  await Bahasa.pilih(ingat.baca('bahasa', 'ms')).catch(() => {});
  let pentas;
  try { pentas = new Pentas(document.getElementById('kanvas')); } catch { return gagal('Pelayar ini tidak menyokong paparan 3D (WebGL 2). Cuba Chrome versi terkini.'); }
  const [data, senaraiModel, dataSolat, dataWirid] = await Promise.all(['posisi', 'model', 'solat', 'wirid'].map(n => muatJSON(`data/${n}.json`)));
  Object.assign(dataSolat.bacaan, dataWirid.bacaan); dataSolat.kursi = dataWirid.kursi; const wirid = new Wirid(dataWirid, ingat, dataSolat.bacaan);
  const model = senaraiModel.model, masjid = new Masjid(pentas), haram = new Haram(pentas), tempat = new Tempat({ haram, masjid }), avatar = new Avatar(pentas.babak, data.posisi.map(p => p.klip));
  const pemain = new Pemain(avatar, data.posisi, data.urutan), kamera = new Kamera(pentas, avatar), jemaah = new Jemaah(pentas, haram), lobi = new Lobi({ pentas, avatar, pemain, kamera, jemaah }), kemajuan = new Kemajuan(ingat);
  avatar.kepala = ingat.baca('kepala') === 'songkok' ? 'songkok' : 'serban';
  const peta = new Map(model.map(m => [m.id, m])), waktu = new Waktu(ingat), jejakSolat = new JejakSolat(ingat), cahayaKini = () => ikutWaktu(new Date(), waktu.sehari()?.t);

  // suasana: 'auto' ikut jam telefon, atau pilihan tetap. Tetapan lama (siang/malam) masih difahami
  let cahaya = ingat.baca('cahaya') ?? { siang: 'tengah', malam: 'malam' }[ingat.baca('suasana')] ?? 'auto';
  const suasana = (mod, p) => { if (mod === 'siang') mod = 'tengah'; pentas.abai(2600); tempat.suasana(mod, p); panel.suasanaKini(tempat.siang ? 'siang' : 'malam'); panelLobi?.lukis(); };
  const pilihCahaya = c => { cahaya = c; ingat.tulis('cahaya', c); suasana(c === 'auto' ? cahayaKini() : c); };
  let giliran = 0;
  const tukarModel = async (id, info = peta.get(id)) => {
    const g = ++giliran; panel.sibuk(true); pentas.abai(6000);
    try {
      const m = await avatar.muat(info);
      // model tanpa klip dipandu oleh avatar kita yang sama jantina
      const sumber = m.lengkap ? null : await avatar.muat(peta.get(panel.kiniModel?.jantina === 'wanita' ? 'wanita' : 'lelaki') ?? model[0]);
      if (g !== giliran) return;
      await avatar.pakai(m, sumber); if (lobi.aktif) { pemain.aksi = null; lobi.pose(true); } else pemain.sambungModel(); panel.modelKini(m); panelLobi.lukis();
      if (!info.bait) ingat.tulis('model', id);
    } catch (e) { console.error(e); if (g === giliran) panel.maklum(e.message || 'Model tidak dapat dimuatkan. Semak sambungan internet dan cuba lagi.'); if (!avatar.kini) throw e; } finally { if (g === giliran) panel.sibuk(false); }
  };
  const ujiModel = async fail => tukarModel('uji', { id: 'uji-' + fail.name + fail.size, nama: fail.name, jantina: panel.kiniModel?.jantina, bait: await fail.arrayBuffer() });
  const panel = new Panel({ data, model, pemain, kamera, tukarModel, tukarSuasana: () => pilihCahaya(tempat.siang ? 'malam' : 'tengah'), ujiModel,
    tukarBahasa: b => Bahasa.pilih(b).then(() => ingat.tulis('bahasa', Bahasa.kini), () => panel.maklum('Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.')) });

  const solat = new Solat({ data: dataSolat, pemain, kamera }); let bermula = null, ditanda = false, dahulu = 'sedia';
  // jejak solat: hanya solat yang dibaca bersama sampai selesai, dan waktunya sama dengan waktu sebenar semasa ia bermula
  solat.addEventListener('keadaan', () => { const s = solat.keadaan, p = solat.pilihan; if (s === 'jalan' && dahulu !== 'jeda') { bermula = waktu.kini()?.w ?? null; ditanda = false; } if (s === 'tamat' && dahulu !== 'tamat' && !p.wirid && p.ikut && p.waktu === bermula) { ditanda = true; jejakSolat.tanda(p.waktu); } dahulu = s; });
  const panelSolat = new PanelSolat({ solat, pemain, data: dataSolat, ingat, panel, wirid, aksi: { keLobi: () => keLobi(), waktuKini: () => waktu.agak() ?? waktu.seterusnya()?.w ?? 'zuhur', ditanda: () => ditanda } });

  const pembaca = new Pembaca({ ingat, imam: dataSolat.imam }), azan = new Azan({ ingat, waktu, sibuk: () => ['jalan', 'jeda'].includes(solat.keadaan) || !!panelRakaat?.mengira });
  const panelWaktu = new PanelWaktu({ waktu, jejak: jejakSolat, azan, jantina: () => (panel.kiniModel?.jantina === 'wanita' ? 'wanita' : 'lelaki'), aksi: { senyap: () => { pembaca.bacaan.henti(); panelLobi?.hentiDoa(); }, solat: w => bukaSolat(w) } });

  const poket = new Poket({ pentas, avatar, pemain, lobi }), lokasi = new Lokasi(waktu), panelPoket = new PanelPoket({ lokasi, waktu, panelWaktu, poket, pentas, aksi: { keluar: () => tutupPoket() } }), tasbih = new Tasbih(ingat), noti = new Notifikasi({ ingat, waktu, jejak: jejakSolat, nama: () => kemajuan.d.nama || '', bahasa: () => Bahasa.kini }); Bahasa.apabila(() => noti.segar());

  // ---------- Kira Rakaat: ciri berasingan. Lobi, avatar dan solat 3D direhatkan semasa ia dibuka, kemudian disambung seperti sebelumnya ----------
  const panelRakaat = new PanelRakaat({ waktu, jejak: jejakSolat, ingat, aksi: { buka: () => { azan.henti(); pembaca.bacaan.henti(); document.getElementById('lobi').inert = true; }, mula: () => azan.henti(), tutup: () => { document.getElementById('lobi').inert = false; pentas.abai(3000); document.getElementById('lAvatar').focus({ preventScroll: true }); } } });

  // ---------- suasana hidup: burung di langit dan bunyi ----------
  const burung = new Burung(pentas, haram, lobi);
  const bunyi = new Bunyi({ ingat, suasana: () => tempat.mod, mod: () => (['jalan', 'jeda'].includes(solat.keadaan) || azan.kini || panelLobi?.doaMain || panelRakaat.aktif || pembaca.buka || pembaca.bacaan.keadaan !== 'diam' ? 'senyap' : poket.aktif ? 'kompas' : !lobi.aktif ? 'belajar' : panelLobi?.kini === 'tasbih' ? 'tasbih' : 'lobi') });
  burung.addEventListener('lalu', e => bunyi.burungLalu(e.detail));
  for (const [s, k] of [[solat, 'keadaan'], [azan, 'ubah'], [pembaca.bacaan, 'ubah'], [lobi, 'masuk']]) s.addEventListener(k, () => bunyi.detik()); // beralih serta-merta, tidak menunggu semakan berkala

  // ---------- lobi ----------
  let panelLobi = null, pilihTempat = ingat.baca('tempat', 'haram') === 'dewan' ? 'dewan' : 'haram';
  const tabir = document.getElementById('tabir'), rehat = ms => new Promise(y => setTimeout(y, ms));
  const tukarTempat = async t => { // dewan solat dimuat hanya apabila dipilih
    if (tempat.kini === t) return; tabir.className = ''; tabir.hidden = false; await rehat(300);
    try { await tempat.pilih(t); suasana(tempat.mod, { segera: true }); } catch (e) { console.error(e); panel.maklum('Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.'); } finally { tabir.classList.add('buka'); setTimeout(() => { tabir.hidden = true; }, 500); }
  };
  const mulaBelajar = async () => {
    if (!lobi.aktif || lobi.gerak) return; pentas.abai(3500); panelLobi.papar(false); if (!await lobi.keluar(data.posisi[0].kamera)) return;
    if (pilihTempat !== 'haram') await tukarTempat(pilihTempat);
    pemain.pergi(data.urutan[0]); panel.ruang(); panel.keadaan(); document.body.classList.remove('diLobi');
  };
  // terus dari lobi: avatar sudah duduk, jadi kamera mendekat dan wirid bermula
  const mulaWirid = async () => {
    if (!lobi.aktif || lobi.gerak) return; pentas.abai(3500); solat.suara.buka(); panelLobi.papar(false); if (!await lobi.keluar({ az: -34, el: 8 }, { bangun: false })) return;
    if (pilihTempat !== 'haram') { jemaah.papar(false); await tukarTempat(pilihTempat); }
    panelSolat.mod('solat'); panelSolat.mulaWirid('doa'); panel.ruang(); document.body.classList.remove('diLobi');
  };
  // Pocket Qibla: antara muka lobi disorok, avatar mengeluarkan kompas, jemaah berehat semasa kompas dipakai
  const bukaPoket = async () => {
    if (!lobi.aktif || lobi.gerak || poket.aktif) return; pentas.abai(5000); lobi.cuti = true; lobi.seretKe = lobi.seret = 0; panelLobi.papar(false); panelPoket.papar();
    await poket.buka(MATA[Bahasa.kini] || MATA.ms, { segera: matchMedia('(prefers-reduced-motion:reduce)').matches }); if (poket.fasa === 'guna') jemaah.papar(false);
  };
  const tutupPoket = async () => {
    if (!poket.aktif || poket.fasa === 'tutup') return; panelPoket.sorok(); pentas.abai(4000); jemaah.papar(true);
    if (poket.fasa === 'buka') { tabir.className = ''; tabir.hidden = false; await rehat(300); poket.buang(); lobi.pose(true); tabir.classList.add('buka'); setTimeout(() => { tabir.hidden = true; }, 500); } else await poket.tutup(); // ditutup sebelum kompas sempat keluar: terus kembali
    lobi.cuti = false; panelLobi.papar(true); document.querySelector('[data-buka=kiblat]').focus({ preventScroll: true });
  };
  // dari kad masuk waktu: terus ke Solat penuh dengan waktu itu dipilih. Pengguna masih menekan Mula sendiri
  const bukaSolat = async w => { pembaca.tutup(); if (poket.aktif) await tutupPoket(); if (lobi.aktif) await mulaBelajar(); panelSolat.mod('solat'); panelSolat.o.waktu = w; panelSolat.lukis(); panel.ruang(); };
  const keLobi = async () => {
    if (lobi.aktif || lobi.gerak) return; pentas.abai(3500); if (solat.keadaan !== 'sedia') solat.tamat(); panelSolat.mod('posisi'); panel.tutup(); panel.penerangan(false); pemain.berturut = pemain.ulang = false;
    if (tempat.kini !== 'haram') { await tukarTempat('haram'); lobi.masuk({ segera: true }); } else lobi.masuk(); panelLobi.papar(true);
  };
  const kembali = document.getElementById('kembali'); kembali.innerHTML = IKON.undur + '<span>iPrayer<b>3D</b></span>'; kembali.onclick = keLobi;
  panelLobi = new PanelLobi({ pembaca, waktu: panelWaktu, tasbih: new PanelTasbih({ tasbih, bacaan: dataSolat.bacaan }), notifikasi: new PanelNotifikasi({ noti }), bunyi: new PanelBunyi({ bunyi }), lobi, kemajuan, solat, dataSolat, ingat, model, wirid, minitWirid: () => panelSolat.minitWirid(), keadaan: () => ({ mod: tempat.mod, cahaya, tempat: pilihTempat, model: panel.kiniModel?.id, jantina: panel.kiniModel?.jantina === 'wanita' ? 'wanita' : 'lelaki', mutu: ingat.baca('ringan') ? 'ringan' : 'auto', kepala: avatar.kepala }),
    aksi: { siangMalam: () => pilihCahaya(tempat.siang ? 'malam' : ((c => (c === 'malam' ? 'tengah' : c))(cahayaKini()))), kepala: k => { ingat.tulis('kepala', k); avatar.tutupKepala(k); pentas.abai(1500); panelLobi.lukis(); }, kiblat: () => bukaPoket(), mula: mulaBelajar, mulaWirid, bacaQuran: (h, x) => pembaca.bukaDi(h, x), tukarModel, cahaya: pilihCahaya, bahasa: panel.tukarBahasa, tempat: t => { pilihTempat = t; ingat.tulis('tempat', t); }, mutu: v => { const r = v === 'ringan'; ingat.tulis('ringan', r ? '1' : ''); ingat.tulis('mutu2', r ? 3 : 0); pentas.siling = r ? 3 : 0; pentas.tukarMutu(r ? Math.max(3, pentas.mutu) : pentas.mutuAsal); } } });
  // ketuk avatar di lobi: menu aksi yang menyambung kepada ciri sedia ada
  const ketuk = new Ketuk({ pentas, avatar, bila: () => lobi.aktif && !lobi.gerak && !lobi.cuti && !panelLobi.kini && !menu.terbuka && !pembaca.buka && !panelRakaat.aktif, apabila: () => menu.buka() });
  const menu = panelLobi.menu = new MenuAvatar({ lobi, ketuk, keadaan: panelLobi.keadaan, aksi: { kiblat: async () => { await rehat(480); bukaPoket(); }, tasbih: () => panelLobi.buka('tasbih', document.querySelector('[data-buka=tasbih]')), rakaat: () => panelRakaat.buka(), tukarJantina: async j => { const m = model.find(x => x.jantina === j); await tukarModel(m.id); return panel.kiniModel?.id === m.id; } } });
  // jejak belajar: hanya apa yang benar-benar dibuat di mod belajar
  pemain.addEventListener('keadaan', () => { if (pemain.tamat && !pemain.modSolat && !lobi.aktif && pemain.kini) kemajuan.tontonPosisi(pemain.kini.id); });
  for (const i of ['baca', 'tarik']) document.getElementById(i).addEventListener('click', () => { if (document.body.classList.contains('buka')) kemajuan.bacaPenerangan(); });
  solat.addEventListener('keadaan', () => { if (solat.keadaan === 'tamat') solat.pilihan.wirid ? kemajuan.siapWirid() : kemajuan.siapSolat(solat.pilihan.waktu);
    jemaah.papar(lobi.aktif || tempat.kini === 'haram' && solat.keadaan !== 'sedia' && !!solat.pilihan?.wirid); }); // jemaah kekal menemani semasa wirid

  // muat Masjidil Haram dan avatar serentak
  const maju = { a: 0, b: 0 }, lapor = () => panel.kemajuan(maju.a * 0.25 + maju.b * 0.7, maju.b > 0.5 ? 'Memuatkan avatar' : 'Memuatkan Masjidil Haram');
  const pilihan = peta.get(ingat.baca('model')) ?? model.find(m => m.lalai) ?? model[0], terus = location.hash === '#belajar'; // pautan terus ke mod belajar
  const [m] = await Promise.all([avatar.muat(pilihan, n => { maju.b = n; lapor(); }), haram.muat('aset/haram/', n => { maju.a = n; lapor(); })]); haram.depan = terus ? 1 : 0;
  tempat.mod = cahaya === 'auto' ? cahayaKini() : cahaya; await tempat.pilih(terus ? pilihTempat : 'haram'); suasana(tempat.mod, { segera: true });
  await Bahasa.pilih(Bahasa.kini); // terapkan pada butang yang baru dibina
  await avatar.pakai(m);
  if (terus) { pemain.pergi(data.urutan[0], { segera: true }); panel.modelKini(m); panel.ruang(); kamera.ke({ ...pemain.kini.kamera, segera: true }); } else { lobi.masuk({ segera: true }); panel.modelKini(m); panelLobi.papar(true); }

  // gelung lukisan
  // mutu yang dipelajari untuk peranti ini. "Ringan" ditetapkan oleh pengguna dan tidak naik semula
  const mudah = ingat.baca('ringan') ? 3 : +ingat.baca('mutu2', pentas.mutu); if (mudah > pentas.mutu) { pentas.mutu = Math.min(4, mudah); pentas.pasangMutu(); }
  if (ingat.baca('ringan')) pentas.siling = 3;
  pentas.selepasMutu = q => { if (!ingat.baca('ringan')) ingat.tulis('mutu2', q); }; pentas.abai(4000);
  if (pentas.kad === 'tiada' && !matchMedia('(pointer:coarse)').matches) setTimeout(() => panel.maklum('Pelayar ini melukis 3D tanpa kad grafik, jadi pergerakan mungkin perlahan. Hidupkan "graphics acceleration" dalam tetapan pelayar, kemudian buka semula pelayar.', 12000), 1500);
  const meter = new URLSearchParams(location.search).has('ukur') ? Object.assign(document.body.appendChild(document.createElement('output')), { id: 'meter' }) : null;
  const jimat = matchMedia('(pointer:coarse)').matches; let sela = false, lalu = performance.now(), masa = 0, berjalan = true, n = 0;
  const bingkai = kini => {
    if (!berjalan || document.hidden || pembaca.buka || panelRakaat.aktif || !pentas.giliran(kini)) return;
    if ((jimat || pentas.mutu >= 2) && (poket.aktif ? poket.diam : lobi.tenang) && !haram.peralihan && (sela = !sela)) return; // lobi yang tenang: 30 bingkai/s pada telefon dan laptop biasa
    const dt = Math.min(0.1, Math.max(0, (kini - lalu) / 1000)); lalu = kini; masa += dt; if (panelPoket.kamera) return panelPoket.lukisKamera(kini);
    const t0 = performance.now();
    solat.kemaskini(dt); avatar.kemaskini(pemain.kemaskini(dt), masa);
    haram.sasarDepan = lobi.aktif ? 0 : 1; tempat.kemaskini(dt, poket.dekat ? Math.max(3, pentas.mutu) : pentas.mutu); tempat.ikut(avatar.titik('Hips'));
    if (!(poket.aktif && poket.kemaskini(dt, panelPoket.kemaskini(dt, kini))) && !lobi.kemaskini(dt)) kamera.kemaskini(dt);
    jemaah.cermin = panel.kiniModel?.jantina === 'wanita' ? -1 : 1; jemaah.kemaskini(dt, pentas.mutu);
    burung.kemaskini(dt, { aktif: lobi.aktif && !poket.aktif, mod: tempat.mod, mutu: pentas.mutu });
    if (n++ % 6 === 0) panel.bingkai(); // panel tidak perlu dilukis semula setiap bingkai
    pentas.lukis();
    if (meter && n % 30 === 0) { const q = pentas.rentak; meter.textContent = `${q.fps} bingkai/s · skrin ${q.hz} Hz ÷${q.langkau} · lewat ${Math.round((q.nisbahLewat || 0) * 100)}% · CPU ${(performance.now() - t0).toFixed(1)} ms · mutu ${pentas.mutu} · ${Math.round(pentas.lebar * pentas.nisbah)}×${Math.round(pentas.tinggi * pentas.nisbah)}`; }
  };
  await pentas.r.compileAsync(pentas.babak, pentas.kamera).catch(() => {});
  pentas.lukis();
  pentas.r.setAnimationLoop(bingkai);
  pentas.kanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); panel.maklum('Paparan 3D terhenti seketika. Muat semula halaman jika tidak kembali.', 0); });
  panel.kemajuan(1); requestAnimationFrame(() => panel.siap());
  // jemaah latar dimuat selepas lobi kelihatan, kemudian muncul perlahan-lahan
  const muatJemaah = () => jemaah.muat().then(() => pentas.abai(1500)).catch(e => console.warn('Jemaah latar tidak dimuat:', e.message));
  if (terus) lobi.addEventListener('masuk', muatJemaah, { once: true }); else muatJemaah();
  // suasana automatik disemak setiap minit
  const semakCahaya = () => { if (cahaya === 'auto' && !document.hidden && cahayaKini() !== tempat.mod) suasana(cahayaKini()); }; setInterval(semakCahaya, 60000); waktu.addEventListener('ubah', semakCahaya); waktu.muat();
  // ambil avatar satu lagi ke cache pelayar semasa lapang, supaya tukar avatar lebih cepat
  if (!navigator.connection?.saveData) setTimeout(() => { for (const x of model) if (x.id !== m.info.id) fetch(x.url, { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => {}); }, 6000);

  // dari notifikasi: kad azan, atau senarai qada
  const dariNoti = d => { if (['jalan', 'jeda'].includes(solat.keadaan) || panelRakaat.aktif) return; if (WAKTU[d.azan] && d.azan !== 'syuruk') panelWaktu.masuk({ w: d.azan, nama: WAKTU[d.azan], t: +d.m || Date.now() }); else if (d.buka === 'qada') { pembaca.tutup(); if (lobi.aktif) panelWaktu.bukaTab('qada'); } };
  navigator.serviceWorker?.addEventListener('message', e => dariNoti(e.data || {}));
  const soal = new URLSearchParams(location.search); if (soal.has('azan') || soal.has('buka')) { history.replaceState(null, '', location.pathname); setTimeout(() => dariNoti({ azan: soal.get('azan'), m: soal.get('m'), buka: soal.get('buka') }), 700); }

  // untuk ujian automatik dan pembangunan
  window.iprayer3d = { panelRakaat, burung, bunyi, menu, ketuk, Bahasa, pembaca, pentas, masjid, haram, tempat, jemaah, lobi, kemajuan, wirid, panelSolat, waktu, jejakSolat, azan, panelWaktu, poket, panelPoket, lokasi, bukaPoket, tutupPoket, tasbih, noti, dariNoti, bukaSolat, mulaWirid, panelLobi, mulaBelajar, keLobi, avatar, pemain, kamera, panel, solat, panelSolat, suasana, tukarModel, bingkai, henti() { berjalan = false; }, siap: true };
}

mula().catch(e => { console.error(e); gagal('Aplikasi tidak dapat dimuatkan. Semak sambungan internet, kemudian muat semula halaman.'); });
