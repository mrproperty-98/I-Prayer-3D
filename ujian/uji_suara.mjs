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
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
