// Ujian keputusan suara Kira Rakaat dengan skor tiruan: status, sekali setiap ucapan, tertib, dan suara sahaja. Guna: node ujian/uji_suara.mjs
import { PutusanSuara } from '../src/rakaat/putusan.js';
import { Penyelaras, NAMA } from '../src/rakaat/penyelarasan.js';
let lulus = 0, gagal = 0; const semak = (n, ok, info = '') => { ok ? lulus++ : gagal++; console.log((ok ? 'LULUS ' : 'GAGAL ') + n, ok ? '' : info); };
const K = ['lain', 'takbir', 'samia', 'rabbana', 'salam'], J = ['hingar', 'cakap', 'qiam', 'zikir', 'tahiyat'], A = { takbir: .7, samia: .7, rabbana: .7, salam: .7 };
const skor = (u, y) => K.map(k => k === u ? y : k === 'lain' ? 1 - y : 0), jenis = (n, y = .9) => J.map(k => k === n ? y : (1 - y) / 4);
// L: [saat, skor, jenis, dB, kosong?]
function main(L, { jangka } = {}) { const P = new PutusanSuara({ kelas: K, ambang: A, jenis: J }); if (jangka) P.jangka = jangka; let t = 0; const U = [], S = []; for (const [s, k, j, db = -30, kosong = false] of L) for (let i = 0; i < Math.round(s / .16); i++, t += 160) { const u = P.terima({ skor: k, jenis: j, db, kosong }, t); if (u) U.push(u.u); if (S.at(-1) !== P.keadaan) S.push(P.keadaan); } return { P, U, S }; }
const sunyi = skor('lain', 0), H = jenis('hingar'), C = jenis('cakap');

console.log('\nStatus');
{ const { U, S } = main([[3, sunyi, H, -60], [.64, skor('takbir', .95), jenis('qiam'), -25], [3, sunyi, H, -60]]); semak('Ucapan jelas: Mendengar → Dikesan → Mendengar', U.join() === 'takbir' && S.join() === 'mendengar,dikesan,mendengar', S); }
{ const { U, S } = main([[20, sunyi, H, -18]]); semak('Kipas kuat: Terlalu bising, tidak pernah Dikesan', !U.length && S.join() === 'mendengar,bising', S); }
{ const { U, S } = main([[20, sunyi, H, -52]]); semak('Kipas perlahan: kekal Mendengar', !U.length && S.join() === 'mendengar', S); }
{ const { S } = main([[10, sunyi, C, -3]]); semak('Orang berbual dengan kuat: bukan Dikesan (bukan kelantangan)', S.join() === 'mendengar', S); }
{ const { U, S } = main([[3, sunyi, C], [.8, skor('samia', .55), jenis('cakap')], [4, sunyi, H, -60]]); semak('Ucapan tidak jelas: status Kurang jelas, tiada ucapan direka', !U.length && S.join() === 'mendengar,kurang,mendengar', S); }
{ const { S } = main([[3, sunyi, H, -20], [.8, skor('samia', .55), H, -20], [1, sunyi, H, -60]]); semak('Skor sederhana semasa hingar sahaja bukan "Kurang jelas"', !S.includes('kurang'), S); }
{ const { S } = main([[6, sunyi, H, -99, true]]); semak('Tiada isyarat sejak mula: Tiada bunyi mikrofon selepas 4 s', S.join() === 'mendengar,tiada', S); }
{ const { S } = main([[3, sunyi, H, -50], [12, sunyi, H, -99, true]]); semak('Senyap penuh 12 s selepas mikrofon berbunyi: bukan kerosakan', S.join() === 'mendengar', S); }
{ const { S } = main([[3, sunyi, H, -50], [25, sunyi, H, -99, true], [1, sunyi, H, -50]]); semak('Isyarat hilang lama, kemudian kembali', S.join() === 'mendengar,tiada,mendengar', S); }
{ const { P, S } = main([[2, sunyi, H, -60], [6, sunyi, jenis('qiam')]]); semak('Bacaan berterusan dinamakan selepas beberapa saat', P.jenis === 'qiam' && S.join() === 'mendengar,dikesan' && P.lamaJenis > 4000, `${P.jenis} ${S}`); }
{ const { P } = main([[2, sunyi, H, -60], [1, sunyi, jenis('tahiyat')], [2, sunyi, C]]); semak('Satu dua perkataan tidak menukar jenis bacaan', P.jenis === '', P.jenis); }
{ const { U } = main([[1, sunyi, C], [.96, skor('takbir', .9), C], [2, sunyi, C]]); semak('Ucapan panjang dikira sekali', U.length === 1, U); }
{ const q = skor('salam', .8); semak('Ambang ikut tertib: salam di tengah solat ditolak, di hujung diterima', !main([[1, sunyi, C], [.64, q, C]], { jangka: { salam: .95 } }).U.length && main([[1, sunyi, C], [.64, q, C]], { jangka: { salam: .6 } }).U.join() === 'salam'); }

console.log('\nSuara sahaja');
const BADAN = new Set(Object.values(NAMA).filter(x => x !== 'Salam'));
function solat(n, { buang = () => false, jns = true, jumlah = 'zuhur' } = {}) { const S = new Penyelaras({ jenis: jumlah, mod: 'suara' }), T = new Set(); let t = 0; const u = (x, s) => { if (!buang(x, t)) S.ucapan({ u: x, t, yakin: .85 }); T.add(S.label); t += s * 1000; }, b = (j, s) => { for (let i = 0; i < s; i++, t += 1000) { if (jns) S.bacaanJenis(j, i * 1000, t); T.add(S.label); } };
  u('takbir', 1); for (let r = 1; r <= n; r++) { b('qiam', 20); u('takbir', 1); b('zikir', 4); u('samia', 2.5); u('rabbana', 3); u('takbir', 1); b('zikir', 4); u('takbir', 4); u('takbir', 1); b('zikir', 4); u('takbir', 1.5); if (r === 2 && n > 2) { b('tahiyat', 12); u('takbir', 1.5); } } b('tahiyat', 20); u('salam', 3); u('salam', 1); return { S, T }; }
{ const { S, T } = solat(4); semak('Empat rakaat dan salam', S.selesai === 4 && S.salam, S.selesai); semak('Tidak pernah mendakwa posisi badan', ![...T].some(x => BADAN.has(x)) && S.posisiPenuh === '', [...T]); semak('Bacaan dinamakan: qiam, zikir, tahiyat, salam', ['Bacaan qiam', 'Zikir rukuk atau sujud', 'Bacaan tahiyat', 'Salam'].every(x => T.has(x)), [...T]); }
{ let n = 0; const buang = x => x === 'takbir' && (n++ % 7 === 6 || n % 7 === 6); const a = solat(4, { buang }).S; n = 0; const b = solat(4, { buang, jns: false }).S; semak('Dua takbir terlepas setiap rakaat: tiada lebihan, dan jenis bacaan tidak memburukkan kiraan', a.selesai <= 4 && a.selesai >= b.selesai, `${a.selesai} ${b.selesai}`); }
{ const { S } = solat(4, { buang: x => x !== 'takbir' }); semak('Tanpa iktidal, bacaan dan takbir sahaja tidak menambah rakaat', S.selesai === 0, S.selesai); }
{ const S = new Penyelaras({ jenis: 'zuhur', mod: 'suara' }); S.ucapan({ u: 'takbir', t: 0 }); for (let i = 0; i < 60; i++) S.bacaanJenis('qiam', i * 1000, i * 1000); semak('Bacaan al-Fatihah sahaja tidak menambah rakaat', S.selesai === 0); }
{ // pepijat: bacaan yang berterusan pernah menuntut rakaat yang sama empat kali dalam satu saat
  const S = new Penyelaras({ jenis: 'zuhur', mod: 'suara' }); S.ucapan({ u: 'takbir', t: 0 }); S.ucapan({ u: 'samia', t: 30000, yakin: .9 }); for (const t of [34, 40, 44]) S.ucapan({ u: 'takbir', t: t * 1000, yakin: .9 }); for (let i = 0; i < 200; i++) S.bacaanJenis('qiam', i * 160, 50000 + i * 160); semak('Satu takbir terlepas: bacaan qiam melengkapkan rakaat itu sekali sahaja', S.selesai === 1, S.selesai); }
{ // 'Assalamualaika ayyuhan nabi' dalam tahiyat awal
  const S = new Penyelaras({ jenis: 'maghrib', mod: 'suara' }); let t = 0; const u = (x, s = 4) => { S.ucapan({ u: x, t, yakin: .9 }); t += s * 1000; }; u('takbir', 20); for (let r = 0; r < 2; r++) { u('takbir'); u('samia'); u('takbir'); u('takbir'); u('takbir'); u('takbir', 20); } const n = S.selesai; u('salam'); u('salam'); semak('Salam kepada Nabi dalam tahiyat awal tidak menamatkan Maghrib', n === 2 && S.selesai === 2 && !S.salam, `${n} ${S.selesai}`); }

console.log('\nIktidal samar');
{ const L = { takbir: .7, samia: .6, rabbana: .6, salam: .95, lemah: true }, samar = [.8, skor('samia', .5), C], tk = [.64, skor('takbir', .95), C];
  const uji = x => { const P = new PutusanSuara({ kelas: K, ambang: A, jenis: J }); P.jangka = L; let t = 0; const U = []; for (const [s, k, j] of x) for (let i = 0; i < Math.round(s / .16); i++, t += 160) { const u = P.terima({ skor: k, jenis: j, db: -30, kosong: false }, t); if (u) U.push(u); } return U; };
  semak('Disahkan oleh takbir yang jelas selepasnya', uji([[2, sunyi, C], samar, [4, sunyi, C], tk, [1, sunyi, C]])[0]?.sebelum?.u === 'samia'); semak('Tanpa takbir: diabaikan', !uji([[2, sunyi, C], samar, [30, sunyi, C]]).length); semak('Takbir terlalu lewat: diabaikan', !uji([[2, sunyi, C], samar, [14, sunyi, C], tk, [1, sunyi, C]])[0]?.sebelum); }
{ const S = new Penyelaras({ jenis: 'subuh', mod: 'suara' }), u = (x, s, y = .9) => S.ucapan({ u: x, t: s * 1000, yakin: y }); u('takbir', 0); u('samia', 10, .45); u('takbir', 14); u('takbir', 24); for (let i = 0; i < 8; i++) S.bacaanJenis('qiam', 6000 + i * 1000, 26000 + i * 1000); u('takbir', 36); u('samia', 45); semak('Salah dengar semasa qiam digantikan oleh iktidal sebenar, tidak dikira', S.selesai === 0, S.selesai); for (const t of [49, 55, 60, 66]) u('takbir', t); semak('Kemudian rakaat itu dikira seperti biasa', S.selesai === 1, S.selesai); }
{ // tekanan: ucapan terlepas secara rawak dan salah dengar ditambah
  let x = 7; const r = () => (x = x * 16807 % 2147483647) / 2147483647; let lebih = 0, tepat = 0, N = 400; for (let k = 0; k < N; k++) { const S = new Penyelaras({ jenis: 'zuhur', mod: 'suara' }); let t = 0; const u = (a, s) => { if (r() > .12) S.ucapan({ u: a, t, yakin: .75 + r() * .25 }); t += s * 1000; }, b = (j, s) => { for (let i = 0; i < s * 5; i++, t += 200) { S.bacaanJenis(r() < .03 ? '' : j, i * 200, t); if (r() < .002) S.ucapan({ u: r() < .5 ? 'takbir' : 'salam', t, yakin: .75 }); } };
    u('takbir', 1); for (let q = 1; q <= 4; q++) { b('qiam', 25); u('takbir', 1); b('zikir', 5); u('samia', 2.5); u('rabbana', 3); u('takbir', 1); b('zikir', 5); u('takbir', 1); b('zikir', 5); u('takbir', 1); b('zikir', 5); u('takbir', 1.5); if (q === 2) { b('tahiyat', 20); u('takbir', 1.5); } if (q < 4 && S.selesai > q) lebih++; } tepat += S.selesai === 4; }
  semak(`400 solat rawak, 12% ucapan terlepas dan salah dengar ditambah: tidak pernah mendahului (${tepat} tepat)`, lebih === 0, lebih); }
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
