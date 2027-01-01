// Bina data mushaf: setiap huruf sudah disusun dan diwarnakan di sini, jadi app hanya melukis bentuknya.
// Dengan cara ini rupa ayat sama pada semua pelayar. (Safari menggugurkan titik dan baris jika teks dilukis terus dengan fon.)
// Guna: node --max-old-space-size=4000 alat/quran/bina.mjs <klon DigitalKhatt/digitalkhatt-js> <semakan.json daripada ambil.py>
import { readFileSync as baca, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { enjin } from './enjin.mjs';

const [DK, SEMAK] = process.argv.slice(2), A = DK + '/apps/site-angular/src/app/services/madina/', K = new URL('../../data/quran/', import.meta.url).pathname;
const korpus = JSON.parse(baca(A + 'corpus.json')), susun = JSON.parse(baca(A + 'v4.json')), ayat = JSON.parse(baca(SEMAK)), W = korpus.words, T = 16400;
const pasti = (b, t) => { if (!b) throw new Error(t); };

// ---------- teks: 7 tanda waqaf diselaraskan dengan KFGQPC 1441H, kemudian setiap perkataan disemak ----------
const UBAH = { '3:78': [22, '', '\u06d6'], '3:80': [6, '\u06d7', '\u06da'], '3:144': [23, '\u06d7', '\u06da'], '3:176': [10, '\u06d7', '\u06da'], '4:141': [28, '\u06d7', '\u06da'], '6:128': [30, '\u06d7', '\u06da'], '19:38': [4, '\u06d6', ''] };
const milik = []; let n = 0; { let k = []; W.forEach((w, i) => { milik[i] = n; if (w[0] === '\u06dd') { ayat[n].ix = k; k = []; n++; } else if (w !== '۞' && w !== '۩') k.push(i); }); } pasti(n === 6236, 'bilangan ayat');
const nomborAyat = new Map(ayat.map((a, i) => [a[0], i]));
for (const [kunci, [p, a, b]] of Object.entries(UBAH)) { const i = ayat[nomborAyat.get(kunci)].ix[p], l = W[i]; W[i] = a ? l.replace(a, b) : l + b; pasti(W[i] !== l, kunci); }
// perbezaan yang tinggal hanyalah cara mengekod tanda yang sama
const KOD = [[/[\u034f\u200c-\u200f\u00a0\u06e4\u0640]/g, ''], [/\u0652/g, '\u06df'], [/\u06e1/g, '\u0652'], [/\u0657/g, '\u08f0'], [/\u0656/g, '\u08f2'], [/\u065e/g, '\u08f1'], [/\u0655/g, '\u0654'], [/\u06ea/g, '\u065c'], [/\u0621/g, '\u0654']];
const rata = (s, qpc) => { s = s.normalize('NFD').replace(/\u0627\u0654\u0653|\u0623\u0653/g, '\u0654\u0627\u064e'); for (const [a, b] of qpc ? KOD : [KOD[0], KOD[6], KOD[8]]) s = s.replace(a, b); return [...s].sort().join(''); };
let bezaKod = 0; for (const [kunci, , , , , w, ] of ayat) {
  const a = w.filter(x => x[4] !== 'end').flatMap(x => x[0].replace(/[۞۩]/g, '').split(/\s+/).filter(Boolean)), b = ayat[nomborAyat.get(kunci)].ix.flatMap(i => W[i].replace(/[۞۩]/g, '').split(' ').filter(Boolean)); pasti(a.length === b.length, kunci);
  a.forEach((x, i) => { if (rata(x, true) !== rata(b[i])) { bezaKod++; console.log('beza kod', kunci, x, b[i]); } });
} pasti(bezaKod <= 2, 'teks tidak sama dengan KFGQPC'); // 17:7 dan 52:37: huruf kecil yang sama, kod berlainan

// ---------- susun dan warnakan ----------
const WARNA = { '': 0, '#b4b4b4': 1, '#00a650': 2, '#00adef': 3, '#006694': 4, '#c38a08': 5, '#f47216': 6, '#ec008c': 7, '#8c0000': 8 }, lukis = await enjin(DK + '/packages/text-component/assets');
const bentuk = new Map(), idBentuk = j => { const k = j.k ??= (() => { let x = 0, y = 0, o = ''; for (let i = 0; i < j.d.length;) { const p = j.d[i++]; o += p.toLowerCase(); if (p === 'Z') continue; const m = p === 'C' ? 6 : 2, q = j.d.slice(i, i += m).map(Math.round), r = q.map((v, t) => v - (t % 2 ? y : x)); [x, y] = q.slice(-2); o += r.map((v, t) => (t && v >= 0 ? ' ' : '') + v).join(''); } return o; })(); if (!bentuk.has(k)) bentuk.set(k, bentuk.size); return bentuk.get(k); };
const hujung = ({ jejak: { d } }) => d.length > 1300 && Math.abs(d[1] - 431.91) < .01 && Math.abs(d[2] - 885.435) < .01; // bulatan nombor ayat
const bas = (() => { const [b] = lukis([{ text: korpus.basmalas[0] + ' \u06dd١', target: 0 }]), i = b.huruf.findIndex(hujung), kiri = Math.min(...b.huruf.slice(0, i).map(h => h.x)); return { lebar: -kiri, huruf: b.huruf.slice(0, i) }; })();
const halaman = susun.pages.map((p, h) => {
  const isi = p.filter(b => typeof b[0] === 'number'), siap = lukis(isi.map(([s, e, l]) => ({ text: W.slice(s - 1, e).join(' '), target: l || T }))); let q = 0;
  return p.map(([s, e, l]) => {
    if (s === 'surah_name') { const [b] = lukis([{ text: korpus.titles[e - 1], target: 0 }], false); return { jenis: 1, n: e, ...b }; }
    if (s === 'basmallah') return { jenis: 2, n: e, ...bas };
    const b = siap[q++], teks = W.slice(s - 1, e).join(' '), potong = []; let a = milik[s - 1], dari = 0; // potong: [ayat, tepi kanan, tepi kiri]
    for (const [i, x] of b.huruf.entries()) if (hujung(x)) { const kiri = Math.round(-x.x); potong.push([a++, dari, kiri]); dari = kiri; }
    pasti(potong.length === (teks.match(/\u06dd/g) || []).length, `ayat hilang, halaman ${h + 1}`); if (W[e - 1][0] !== '\u06dd') potong.push([a, dari, Math.round(b.lebar)]); pasti(potong.at(-1)[0] === milik[e - 1], 'ayat akhir');
    return { jenis: 0, teks, sasar: l || T, potong, ...b };
  });
});
pasti(halaman.length === 604, 'halaman');
// 2:245 dan 7:69: sad dengan sin kecil di atas dibaca sin, jadi sad kelabu seperti dalam mushaf cetak, bukan warna tafkhim
{ const sin = idBentuk(lukis([{ text: 'ص\u06dc', target: 0 }])[0].huruf.at(-1).jejak); let n = 0; for (const p of halaman) for (const b of p) b.huruf.forEach((g, i) => { if (g.warna === '#006694' && b.huruf[i + 1] && b.huruf[i + 1].y < 400 && idBentuk(b.huruf[i + 1].jejak) === sin && b.huruf[i + 1].y > 0) { g.warna = '#b4b4b4'; n++; } }); pasti(n === 2, `sad dibaca sin: ${n}`); }

// ---------- tulis ----------
for (const f of readdirSync(K)) if (f !== 'LESEN.txt') unlinkSync(K + f);
const mampat = (nama, d) => { const b = gzipSync(d, { level: 9 }); writeFileSync(K + nama, b); return b.length; }; let jumlah = 0, huruf = 0;
const JILID = 20; for (let j = 0; j * JILID < 604; j++) {
  const H = halaman.slice(j * JILID, (j + 1) * JILID), id = [], x = [], y = [], w = [];
  const kepala = H.map(p => p.map(b => { let lalu = 0; for (const g of b.huruf) { const k = idBentuk(g.jejak), px = Math.round(g.x); pasti(g.warna in WARNA || g.warna === undefined, g.warna); id.push(k); x.push(px - lalu); y.push(Math.round(g.y)); w.push(WARNA[g.warna ?? '']); lalu = px; huruf++; }
    return b.jenis ? [b.jenis, b.huruf.length, Math.round(b.lebar), b.n] : [0, b.huruf.length, Math.round(b.lebar), b.sasar, b.potong, b.teks]; }));
  const k = Buffer.from(JSON.stringify(kepala)), pad = k.length % 2, s = Buffer.alloc(8 + k.length + pad + id.length * 7); s.writeUInt32LE(k.length, 0); s.writeUInt32LE(id.length, 4); k.copy(s, 8); let o = 8 + k.length + pad;
  for (const v of id) o = s.writeUInt16LE(v, o); for (const l of [x, y]) for (const v of l) o = s.writeInt16LE(v, o); for (const v of w) o = s.writeUInt8(v, o);
  jumlah += mampat(`jilid-${String(j + 1).padStart(2, '0')}-1.bin.gz`, s);
}
jumlah += mampat('bentuk-1.json.gz', JSON.stringify([...bentuk.keys()]));
const mula = a => halaman.findIndex(p => p.some(b => b.jenis === 0 && b.potong.some(([v]) => v === a))) + 1, surah = [], juzuk = [];
ayat.forEach((a, i) => { const [s, v] = a[0].split(':').map(Number); if (v === 1) surah.push([halaman.findIndex(p => p.some(b => b.jenis === 1 && b.n === s)) + 1, i, 0]); surah[s - 1][2] = v; if (!i || ayat[i - 1][1] !== a[1]) juzuk.push([mula(i), i]); });
writeFileSync(K + 'indeks.json', JSON.stringify({ sumber: 'Teks dan susunan halaman: Mushaf Madinah 1441H (KFGQPC) melalui DigitalKhatt. Jangan sunting.', surah, juzuk, nama: korpus.titles.map(t => t.replace(/[\u034f]/g, '').normalize('NFC').replace(/[\u064b-\u065f\u0670]/g, '').replace(/^سورة /, '')) }));
console.log(bentuk.size, 'bentuk,', huruf, 'huruf,', surah.length, 'surah,', juzuk.length, 'juzuk,', Math.round(jumlah / 1024), 'KB');
