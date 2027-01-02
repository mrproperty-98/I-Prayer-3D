// Ujian logik Kira Rakaat, tanpa kamera dan mikrofon. Guna: node ujian/uji_rakaat.mjs
// Bahagian A-C guna titik badan tiruan dan peristiwa tiruan; bahagian D guna titik badan yang dibaca AI daripada avatar 3D (ujian/rakaat-titik.json).
import fs from 'node:fs';
import { Kalibrasi, PengesanPosisi, kelas, sudutLutut, toleh } from '../src/rakaat/posisi.js';
import { Penyelaras } from '../src/rakaat/penyelarasan.js';
import { SOLAT, F } from '../src/rakaat/akal.js';

let lulus = 0, gagal = 0; const semak = (n, ok, info = '') => { ok ? lulus++ : gagal++; console.log((ok ? 'LULUS ' : 'GAGAL ') + n, ok ? '' : info); };
// aras titik badan: kepala, bahu, pinggang, lutut, kaki, lebar bahu (0 = lantai, 1 = kepala semasa berdiri)
const P = { berdiri: [1, .9, .53, .22, 0, .24], takbir: [1, .9, .53, .22, 0, .24, .95], rukuk: [.62, .69, .52, .26, 0, .3], rukukDalam: [.42, .55, .52, .26, 0, .3], rukukSangatDalam: [.33, .48, .52, .26, 0, .3], sujud: [-.05, .15, .42, .05, 0, .4], duduk: [.62, .5, .12, .02, .02, .27], ganjil: [.82, .715, .25, .1, 0, .27], hilang: null };
let R = 1; const rawak = () => (R = R * 16807 % 2147483647) / 2147483647 - .5;
function titik(q, { bising = .012, skor = .55, tiada = [], skala = 1 } = {}) { const k = new Float32Array(51); if (!q) return k.fill(.05); const [h, b, p, l, f, w, tgn] = q, Y = a => .85 - a * .68 * skala + rawak() * bising, S = (i, a, x) => { k[i * 3] = Y(a); k[i * 3 + 1] = .5 + x + rawak() * bising; k[i * 3 + 2] = tiada.includes(i) ? .05 : skor + rawak() * .1; };
  for (let i = 0; i < 5; i++) S(i, h, (i - 2) * .01); S(5, b, w * .34); S(6, b, -w * .34); S(7, (b + p) / 2, .1); S(8, (b + p) / 2, -.1); S(9, tgn ?? p, .08); S(10, tgn ?? p, -.08); S(11, p, .05); S(12, p, -.05); S(13, l, .05); S(14, l, -.05); S(15, f, .05); S(16, f, -.05); return k; }
// L: [posisi, saat, pilihan]. Peralihan dilukis berperingkat supaya badan "bergerak", bukan melompat
function kamera(jenis, L, { dt = 140, mod = 'kamera', gerak = .5, ucap = [], ...o } = {}) {
  const S = new Penyelaras({ jenis, mod }), K = new Kalibrasi(), E = []; let D = null, t = 1000, q = P.berdiri; for (const n of ['mula', 'rakaat', 'tahan']) S.addEventListener(n, e => E.push([n, t, e.detail])); S.nombor = [];
  const U = [...ucap]; const satu = (r, pil) => { while (U.length && U[0].t <= t) S.ucapan(U.shift()); const k = titik(r, { ...o, ...pil }); if (!D) { const ref = K.proses(k, t); if (ref) D = new PengesanPosisi(ref); } else for (const e of D.proses(k, t)) S.gerakan(e); S.detik(t); if (S.mula && S.nombor.at(-1) !== S.rakaat) S.nombor.push(S.rakaat); t += dt; };
  for (const [p, s, pil] of L) { const ke = P[p]; if (ke && q && ke !== q) { const n = Math.max(1, Math.round(gerak * 1000 / dt)); for (let i = 1; i < n; i++) satu(q.slice(0, 6).map((v, j) => v + (ke[j] - v) * i / n), pil); } for (let i = 0; i < Math.round(s * 1000 / dt); i++) satu(ke, pil); q = ke; pil?.semak?.(S, D); }
  return { S, D, E, K, t };
}
const rakaat = (o = {}) => [['berdiri', o.q ?? 6], [o.r || 'rukuk', o.rs ?? 3], ['berdiri', 2], ['sujud', o.s ?? 3], ['duduk', o.d ?? 2], ['sujud', o.s ?? 3]];
const penuh = (n, o) => { const L = [['berdiri', 3], ['takbir', .7]]; for (let r = 1; r <= n; r++) { L.push(...rakaat(o)); if (r === 2 && n > 2) L.push(['duduk', 10]); } L.push(['duduk', 10]); return L; };

console.log('\nA. Logik kamera');
for (const [id, nama, n] of SOLAT) { const { S } = kamera(id, penuh(n)); semak(`${nama}: ${n} rakaat, nombor ${Array.from({ length: n }, (_, i) => i + 1).join(' → ')}`, S.selesai === n && S.nombor.join() === Array.from({ length: n }, (_, i) => i + 1).join(), `${S.selesai} ${S.nombor}`); }
{ const L = [['berdiri', 12]]; const { S } = kamera('subuh', L); semak('Berdiri sahaja tidak memulakan kiraan', !S.mula && S.selesai === 0); }
{ let satu, tahiyat, berdiri; const L = penuh(4); L[6] = ['sujud', 3, { semak: S => { satu = S.selesai; } }]; const i = L.findIndex(x => x[0] === 'duduk' && x[1] === 10); L[i] = ['duduk', 10, { semak: S => { tahiyat = [S.rakaat, S.label]; } }]; L[i + 1] = ['berdiri', 6, { semak: S => { berdiri = S.rakaat; } }]; L[5] = ['sujud', 3, { semak: S => { satu = [S.selesai, S.rakaat, S.label]; } }]; L[6] = ['duduk', 2]; L[7] = ['sujud', 3]; kamera('zuhur', L);
  semak('Sujud pertama tidak menambah rakaat', satu[0] === 0 && satu[1] === 1 && satu[2] === 'Sujud pertama', JSON.stringify(satu)); semak('Tahiyat awal dikenali dan nombor kekal 2', tahiyat.join() === '2,Tahiyat awal', tahiyat); semak('Nombor bertukar 3 selepas berdiri', berdiri === 3, berdiri); }
{ const { S } = kamera('subuh', penuh(2)); semak('Tahiyat akhir dikenali', S.label === 'Tahiyat akhir', S.label); }
for (const r of ['rukukDalam', 'rukukSangatDalam']) { let b = 0; const { S } = kamera('zuhur', penuh(4, { r, rs: 5 }).map(x => x[0] === r ? [...x, { semak: (S, D) => { b += D.kini === 'sujud'; } }] : x)); semak(`${r === 'rukukDalam' ? 'Rukuk dalam' : 'Rukuk sangat dalam'} tidak pernah dibaca sebagai sujud`, S.selesai === 4 && !b, `${S.selesai} ${b}`); }
for (const d of [1, .7, .5, .35]) { const { S } = kamera('subuh', penuh(2, { d })); semak(`Duduk antara dua sujud ${d} s`, S.selesai === 2, S.selesai); }
for (const s of [1.5, 1, .8]) { const { S } = kamera('subuh', penuh(2, { s }), { gerak: .35 }); semak(`Gerakan cepat: sujud ${s} s`, S.selesai === 2, S.selesai); }
for (const dt of [250, 400, 550]) { const { S } = kamera('subuh', penuh(2, { d: 2, s: 3 }), { dt }); semak(`AI perlahan: satu bacaan setiap ${dt} ms`, S.selesai === 2, S.selesai); }
{ const L = penuh(2); L.splice(3, 0, ['sujud', 4], ['berdiri', 5]); const { S } = kamera('subuh', L); semak('Sujud tilawah (sujud tunggal dari berdiri) tidak dikira', S.selesai === 2 && S.nombor.join() === '1,2', `${S.selesai} ${S.nombor}`); }
{ const L = penuh(2); L.push(['sujud', 3], ['duduk', 2], ['sujud', 3], ['duduk', 4]); const { S } = kamera('subuh', L); semak('Sujud sahwi sebelum salam tidak menambah rakaat', S.selesai === 2); }
{ const L = penuh(3); L.splice(15, 1, ['duduk', 6], ['sujud', 3], ['duduk', 2], ['sujud', 3], ['duduk', 4]); const { S } = kamera('maghrib', L); semak('Dua sujud tambahan tanpa berdiri tidak dikira sebagai rakaat baharu', S.selesai === 3 && S.nombor.join() === '1,2,3', `${S.selesai} ${S.nombor}`); }
{ const t = [13, 14, 15, 16], { S } = kamera('subuh', penuh(2).map((x, i) => i ? [...x, { tiada: t }] : x)); semak('Lutut dan kaki terlindung selepas kalibrasi', S.selesai === 2, S.selesai); }
{ const { S } = kamera('subuh', penuh(2).map((x, i) => i && x[0] === 'sujud' ? [...x, { tiada: [0, 1, 2, 3, 4] }] : x)); semak('Kepala tidak dikesan semasa sujud', S.selesai === 2, S.selesai); }
{ const { S, K } = kamera('subuh', [['berdiri', 8, { tiada: [15, 16] }]]); semak('Kaki tidak kelihatan: kalibrasi tidak diterima', !K.ref && K.nampak === 'separuh' && !S.mula); }
{ const L = penuh(2); L.splice(3, 0, ['hilang', 7]); const { S } = kamera('subuh', L); semak('Keluar dari kamera semasa berdiri bukan sujud', S.selesai === 2 && S.nombor.join() === '1,2', `${S.selesai}`); }
{ let st; const { S } = kamera('subuh', [['berdiri', 3], ['takbir', .7], ['berdiri', 3], ['hilang', 6, { semak: (S, D) => { st = D.status; } }]]); semak('Status "badan tidak kelihatan" dipaparkan', st === 'hilang' && S.selesai === 0, st); }
{ const L = []; for (const x of penuh(2)) x[0] === 'sujud' ? L.push(['duduk', .25], ['hilang', 3], ['duduk', .3]) : L.push(x); const { S } = kamera('subuh', L); semak('Badan hilang di bawah bingkai semasa sujud (telefon dekat)', S.selesai === 2, S.selesai); }
{ let st; kamera('subuh', [['berdiri', 3], ['takbir', .7], ['berdiri', 3], ['ganjil', 5, { semak: (S, D) => { st = D.status; } }]]); semak('Posisi luar biasa: status "ragu", tiada posisi direka', st === 'ragu', st); }
{ const { S } = kamera('zuhur', penuh(4), { skor: .24 }); semak('Skor AI rendah: kiraan tidak melebihi yang sebenar', S.selesai <= 4, S.selesai); }
{ let naik = 0; for (let b = 1; b <= 30; b++) { R = b * 977; const { S } = kamera('zuhur', penuh(4), { bising: .05 }); naik += S.selesai > 4 || S.nombor.join() !== '1,2,3,4'; } semak('Zuhur dengan titik bergetar 5%, 30 ulangan', naik === 0, `${naik} salah`); }
{ const { S } = kamera('zuhur', penuh(4)); const a = []; S.betul(-1); a.push(S.rakaat); S.betul(-1); a.push(S.rakaat); S.betul(1); a.push(S.rakaat); S.betul(9); a.push(S.rakaat); S.betul(-9); a.push(S.rakaat); semak('Butang + dan − : kekal antara 1 dan jumlah rakaat', a.join() === '3,2,3,4,1', a); }
{ const L = penuh(4); L[3] = ['rukuk', 3, { semak: S => S.betul(1) }]; const { S } = kamera('zuhur', L); semak('Kiraan bersambung dengan betul selepas pembetulan', S.nombor.slice(0, 3).join() === '1,2,3', S.nombor); }

console.log('\nA2. Posisi penuh');
{ // salam: pusingan kepala. x = anjakan hidung, dibahagi lebar bahu
  const pusing = (P, x) => { const k = titik(P, { bising: .002 }), w = Math.abs(k[16] - k[19]); k[1] += x * w; return k; }, lihat = L => { const S = new Penyelaras({ jenis: 'subuh', mod: 'kamera' }), D = new PengesanPosisi({ atas: .17, kaki: .85, bahu: .16, x: .5, pinggang: .53 }), E = []; let t = 0; S.mulakan('ujian', 0); S.selesai = 2; for (const [q, s, x = 0] of L) for (let i = 0; i < s * 7; i++, t += 143) for (const e of D.proses(pusing(P[q], x), t)) { S.gerakan(e); if (e.p === 'salam') E.push(e.sisi); } return { S, E }; };
  let r = lihat([['duduk', 6], ['duduk', 2, -.4], ['duduk', 1], ['duduk', 2, .4]]); semak('Salam: kanan kemudian kiri dikenali sekali setiap satu', r.E.join() === 'kanan,kiri' && r.S.posisiPenuh === 'salam' && r.S.label === 'Salam', `${r.E} ${r.S.posisiPenuh}`);
  r = lihat([['duduk', 6], ['duduk', .3, -.4], ['duduk', 3]]); semak('Menoleh sekelip mata bukan salam', !r.E.length && r.S.posisiPenuh === 'akhir', r.E); r = lihat([['duduk', 6, .12], ['duduk', 3, .17]]); semak('Telefon agak ke tepi: bukan salam', !r.E.length, r.E);
  r = lihat([['duduk', 6], ['duduk', 2, -.4]]); r.S.selesai = 0; r.S.salam = false; r.S.gerakan({ p: 'salam', sisi: 'kanan', t: 9e3 }); semak('Menoleh bukan pada tahiyat akhir diabaikan', !r.S.salam);
  const q = titik(P.duduk, { bising: 0 }); semak('Sudut lutut: berdiri lurus, duduk terlipat', sudutLutut(titik(P.berdiri, { bising: 0 })) > 170 && toleh(q) !== null && sudutLutut(titik(P.berdiri, { tiada: [13, 14] })) === null);
  const ref = { atas: .17, kaki: .85 }, lurus = titik([.55, .5, .36, .2, 0, .3], { bising: 0 }); semak('Kaki lurus tidak dibaca sebagai duduk', kelas(lurus, ref).p !== 'duduk', kelas(lurus, ref).p); }
{ const { S } = kamera('subuh', [['berdiri', 3], ['takbir', .7], ['berdiri', 5], ['rukuk', 3], ['berdiri', 2]]); semak('Berdiri selepas rukuk ialah Iktidal, bukan Qiam', S.label === 'Iktidal', S.label); }
{ const { S } = kamera('subuh', [['berdiri', 3], ['takbir', .7], ['berdiri', 5], ['duduk', 6]]); semak('Duduk di luar tertib dinamakan Duduk sahaja, bukan tahiyat atau duduk antara dua sujud', S.label === 'Duduk' && S.selesai === 0, S.label); }

console.log('\nB. Logik suara');
// skrip ucapan: q = qiam. Satu rakaat: takbir (rukuk), samia, rabbana, takbir ×4
function ucapan(n, { buang = () => false, tambah = [], lama = 1 } = {}) { const U = []; let t = 5; const u = (x, s) => { U.push({ u: x, t: t * 1000, yakin: .85 }); t += s * lama; }; u('takbir', 20); for (let r = 1; r <= n; r++) { u('takbir', 5); u('samia', 2.5); u('rabbana', 3); u('takbir', 5); u('takbir', 4); u('takbir', 5); u('takbir', r === 2 && n > 2 ? 20 : 15); if (r === 2 && n > 2) u('takbir', 12); } t += 15; u('salam', 3); u('salam', 3); return [...U.filter((x, i) => !buang(x, i)), ...tambah].sort((a, b) => a.t - b.t); }
function dengar(jenis, U, mod = 'suara') { const S = new Penyelaras({ jenis, mod }); S.nombor = []; for (const e of U) { S.detik(e.t); S.ucapan(e); if (S.mula && S.nombor.at(-1) !== S.rakaat) S.nombor.push(S.rakaat); } return S; }
for (const [id, nama, n] of SOLAT) { const S = dengar(id, ucapan(n)); semak(`${nama}: suara sahaja`, S.selesai === n && S.nombor.join() === Array.from({ length: n }, (_, i) => i + 1).join(), `${S.selesai} ${S.nombor}`); }
semak('Takbir berulang 12 kali tanpa iktidal: tiada rakaat ditambah', dengar('zuhur', Array.from({ length: 12 }, (_, i) => ({ u: 'takbir', t: i * 4000, yakin: .9 }))).selesai === 0);
semak('Ucapan sebelum takbir pertama diabaikan', !dengar('zuhur', [{ u: 'samia', t: 1, yakin: .9 }, { u: 'salam', t: 3000, yakin: .9 }]).mula);
{ let k = 0; for (const u of ['samia', 'rabbana']) k += dengar('zuhur', ucapan(4, { buang: x => x.u === u })).selesai === 4; semak('Hanya satu daripada Sami’Allah atau Rabbana didengar: masih betul', k === 2, k); }
for (const [nama, ke] of [['pertama', 3], ['kedua', 4], ['ketiga', 5], ['keempat', 6]]) { let i = 0; const S = dengar('zuhur', ucapan(4, { buang: (x, n) => n === ke + 1 })); semak(`Satu takbir terlepas (${nama} selepas iktidal): dibetulkan pada rakaat seterusnya, tidak berganda`, S.selesai === 4, `${S.selesai} ${S.nombor}`); }
semak('Gema: setiap ucapan dikesan dua kali dalam 0.6 s', dengar('zuhur', ucapan(4).flatMap(x => [x, { ...x, t: x.t + 600 }])).selesai === 4);
{ const S = dengar('subuh', ucapan(2, { tambah: [{ u: 'salam', t: 12000, yakin: .9 }] })); semak('Salam di tengah solat (orang lain bercakap) tidak menamatkan kiraan', S.selesai === 2); }
{ const S = dengar('subuh', ucapan(2, { tambah: [7, 11, 15].map(s => ({ u: 'takbir', t: s * 1000, yakin: .9 })) })); semak('Takbir orang lain semasa berdiri tidak mengubah kiraan', S.selesai === 2 && S.nombor.join() === '1,2', `${S.selesai} ${S.nombor}`); }

console.log('\nC. Dua pengesan');
// masa ucapan disusun supaya sepadan dengan gerakan kamera() di atas
function serentak(n, { lewat = 0, buang = () => false } = {}) { const U = []; let t = 4; const u = x => U.push({ u: x, t: (t + lewat) * 1000, yakin: .85 }); u('takbir'); t += .7 + .5; for (let r = 1; r <= n; r++) { t += 6; u('takbir'); t += 3.5; u('samia'); t += 1.4; u('rabbana'); t += 1.1; u('takbir'); t += 3.5; u('takbir'); t += 2.5; u('takbir'); t += 3.5; u('takbir'); if (r === 2 && n > 2) { t += 10.5; u('takbir'); } t += .5; } return U.filter((x, i) => !buang(x, i)); }
const dua = (id, n, o = {}, L = penuh(n)) => kamera(id, L, { mod: 'dua', ucap: serentak(n, o), ...o });
for (const [id, nama, n] of SOLAT.slice(0, 5)) for (const lewat of [-1, 0, 1.2]) { const { S, E } = dua(id, n, { lewat }); semak(`${nama}: suara ${lewat < 0 ? 'awal 1 s' : lewat ? 'lewat 1.2 s' : 'serentak'}, tiada kiraan berganda`, S.selesai === n && E.filter(e => e[0] === 'rakaat').length === n && S.nombor.join() === Array.from({ length: n }, (_, i) => i + 1).join(), `${S.selesai} ${S.nombor}`); }
{ const { S } = dua('zuhur', 4, { buang: () => true }); semak('Solat senyap (tiada ucapan): kamera mengira sendiri', S.selesai === 4, S.selesai); }
{ const S = dengar('zuhur', ucapan(4), 'dua'); S; const S2 = new Penyelaras({ jenis: 'zuhur', mod: 'dua' }); S2.status({ kamera: false }); for (const e of ucapan(4)) S2.ucapan(e); semak('Kamera gagal: suara meneruskan kiraan', S2.selesai === 4, S2.selesai); }
{ const S2 = kamera('zuhur', penuh(4).map((x, i) => i === 2 ? [...x, { semak: S => S.status({ suara: false }) }] : x), { mod: 'dua' }).S; semak('Mikrofon gagal di tengah solat: kamera meneruskan kiraan', S2.selesai === 4, S2.selesai); }
{ const { S, E } = dua('subuh', 2, { buang: (x, i) => x.u === 'takbir' && i > 3 }); semak('Bercanggah (suara tidak mendengar takbir sujud): ditahan dahulu, kemudian disahkan kamera', S.selesai === 2 && E.some(e => e[0] === 'tahan'), `${S.selesai} ${E.map(e => e[0])}`); }
{ const S = new Penyelaras({ jenis: 'subuh', mod: 'dua' }); let t = 0; S.ucapan({ u: 'takbir', t, yakin: .9 }); S.gerakan({ p: 'berdiri', t }); S.gerakan({ p: 'rukuk', t: 9000 }); for (const [u, s] of [['samia', 12], ['takbir', 15], ['takbir', 19], ['takbir', 23], ['takbir', 27]]) S.ucapan({ u, t: s * 1000, yakin: .9 }); semak('Suara mendakwa rakaat selesai tetapi kamera masih melihat rukuk: ditahan', S.selesai === 0 && !!S.tahan); S.status({ kamera: false }); semak('Kamera kemudian gagal: tuntutan suara diterima', S.selesai === 1); }
{ const S = new Penyelaras({ jenis: 'subuh', mod: 'dua' }); S.ucapan({ u: 'takbir', t: 0, yakin: .9 }); const A = [...[['rukuk', 5], ['berdiri', 8], ['sujud', 11], ['duduk', 15], ['sujud', 18], ['duduk', 22], ['berdiri', 24]].map(([p, s]) => ({ p, t: s * 1000, yakin: .9 })), ...[['samia', 8.4], ['takbir', 11.2], ['takbir', 14.8], ['takbir', 18.3], ['takbir', 22.3], ['takbir', 23.6]].map(([u, s]) => ({ u, t: s * 1000, yakin: .9 }))].sort((a, b) => a.t - b.t); for (const e of A) e.p ? S.gerakan(e) : S.ucapan(e); semak('Gerakan yang sama daripada dua pengesan dikira sekali', S.selesai === 1, S.selesai); }

if (fs.existsSync(new URL('rakaat-titik.json', import.meta.url))) {
  console.log('\nD. Titik badan sebenar daripada AI (avatar 3D, kamera telefon tiruan)'); const D = JSON.parse(fs.readFileSync(new URL('rakaat-titik.json', import.meta.url)));
  for (const { nama, jenis, p, b, n } of D.siri) {
    const q = Buffer.from(b, 'base64'), K = new Kalibrasi(), S = new Penyelaras({ jenis, mod: 'kamera' }); let G = null, silap = 0, t = 0; S.nombor = [];
    const SAH = []; let lihat = null; const baca = i => { const k = new Float32Array(51); for (let j = 0; j < 51; j++) k[j] = q.readInt16LE((i * 51 + j) * 2) / 16000; return k; };
    for (let i = 0; i < n + 8; i++, t += D.dt) { const f = Math.max(0, i - 8), k = baca(i < 8 ? i % 3 : f); if (!G) { const r = K.proses(k, t); if (r) G = new PengesanPosisi(r); continue; } for (const e of G.proses(k, t)) { S.gerakan(e); if (e.p === 'sujud' && p[f] === 'r') silap++; } S.detik(t); if (S.mula && S.posisiPenuh !== lihat) SAH.push(lihat = S.posisiPenuh); if (S.mula && S.nombor.at(-1) !== S.rakaat) S.nombor.push(S.rakaat); }
    const jangka = []; for (let r = 1; r <= S.jumlah; r++) jangka.push('qiam', 'rukuk', 'iktidal', 'sujud1', 'duduk', 'sujud2', ...(r === S.jumlah ? ['akhir', 'salam'] : r === 2 ? ['awal'] : []));
    semak(`${nama}: kelapan-lapan posisi dalam tertib yang betul`, SAH.join() === jangka.join(), SAH.join(' '));
    semak(`${nama}: rakaat betul, rukuk tidak dibaca sujud`, S.selesai === S.jumlah && !silap && S.nombor.length === S.jumlah, `selesai ${S.selesai}/${S.jumlah}, silap ${silap}, ${S.nombor}`);
  }
}
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
