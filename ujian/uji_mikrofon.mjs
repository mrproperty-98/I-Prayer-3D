// Ujian pemilihan dan pengurusan mikrofon Kira Rakaat dengan peranti tiruan. Guna: node ujian/uji_mikrofon.mjs
import { Mikrofon, kekangan, pilihPeranti } from '../src/rakaat/mikrofon.js';
let lulus = 0, gagal = 0; const semak = (n, ok, info = '') => { ok ? lulus++ : gagal++; console.log((ok ? 'LULUS ' : 'GAGAL ') + n, ok ? '' : info); }, D = (id, label, kind = 'audioinput') => ({ deviceId: id, label, kind }), ralat = n => Object.assign(new Error(n), { name: n }), tidur = ms => new Promise(y => setTimeout(y, ms));
const ANDROID = [D('default', 'Default'), D('s', 'Speakerphone'), D('e', 'Headset earpiece')], BT = [...ANDROID, D('b', 'Bluetooth headset')], USB = [...ANDROID, D('u', 'USB audio')];

console.log('\nPilihan peranti');
semak('Telefon biasa, mikrofon asal: tiada pertukaran', pilihPeranti(ANDROID, { deviceId: 'default', label: 'Default' }) === null);
semak('Bluetooth sedang dipakai: tukar kepada mikrofon telefon', pilihPeranti(BT, { deviceId: 'b', label: 'Bluetooth headset' })?.deviceId === 's');
semak('Mikrofon asal tetapi ada Bluetooth: mikrofon telefon dipilih', pilihPeranti(BT, { deviceId: 'default', label: 'Default' })?.deviceId === 's');
semak('Fon telinga USB sedang dipakai: tukar kepada mikrofon telefon', pilihPeranti(USB, { deviceId: 'u', label: 'USB audio' })?.deviceId === 's');
semak('Hanya peranti luar: kekal', pilihPeranti([D('b', 'AirPods')], { deviceId: 'b', label: 'AirPods' }) === null);
semak('Label kosong (pelayar merahsiakan): kekal', pilihPeranti([D('a', ''), D('b', '')], { deviceId: 'a', label: '' }) === null);
semak('Kamera dan pembesar suara dalam senarai diabaikan', pilihPeranti([D('b', 'Bluetooth headset'), D('k', 'Speakerphone', 'audiooutput')], { deviceId: 'b', label: 'Bluetooth headset' }) === null);
{ const k = kekangan(); semak('Kekangan: mono, penapis gema, penapis hingar dan aras automatik, semuanya pilihan', k.channelCount.ideal === 1 && ['echoCancellation', 'noiseSuppression', 'autoGainControl'].every(x => k[x].ideal === true) && !JSON.stringify(k).includes('exact')); }

console.log('\nBuka, gagal dan dicabut');
function tiruan({ asal = 'default', L = ANDROID, tolak, tanpaPilihan = false, lambat = 0 } = {}) {
  const A = [], M = new EventTarget(); let senarai = L; Object.assign(M, { A, minta: [], ubah(x) { senarai = x; M.dispatchEvent(new Event('devicechange')); }, enumerateDevices: async () => senarai,
    async getUserMedia(c) { M.minta.push(c); if (lambat) await tidur(lambat); const e = tolak?.(c, M.minta.length); if (e) throw ralat(e); const id = c.audio?.deviceId?.exact || asal; if (tanpaPilihan && c.audio?.deviceId) throw ralat('OverconstrainedError'); const d = senarai.find(x => x.deviceId === id) || { label: '' }, t = { kind: 'audio', readyState: 'live', label: d.label, getSettings: () => ({ deviceId: id, echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }), stop() { this.readyState = 'ended'; } }; A.push(t); return { getTracks: () => [t], getAudioTracks: () => [t] }; } });
  Object.defineProperty(globalThis, 'navigator', { value: { mediaDevices: M }, configurable: true }); return M;
}
const hidup = M => M.A.filter(t => t.readyState === 'live').length;
{ const M = tiruan(), m = new Mikrofon(), r = await m.buka(); semak('Mikrofon asal dibuka sekali sahaja', r === 'ok' && M.minta.length === 1 && m.info.nama === 'Default' && !m.info.dipilih && m.hidup, r); m.tutup(); semak('Tutup melepaskan mikrofon', hidup(M) === 0 && !m.hidup); }
{ const M = tiruan({ asal: 'b', L: BT }), m = new Mikrofon(), r = await m.buka(); semak('Bluetooth digantikan, dan aliran Bluetooth dilepaskan', r === 'ok' && m.info.nama === 'Speakerphone' && m.info.dipilih && hidup(M) === 1, JSON.stringify(m.info)); m.tutup(); }
{ const M = tiruan({ asal: 'b', L: BT, tanpaPilihan: true }), m = new Mikrofon(), r = await m.buka(); semak('Pelayar tidak membenarkan pilihan: kekal dengan mikrofon asal', r === 'ok' && m.info.nama === 'Bluetooth headset' && !m.info.dipilih && hidup(M) === 1, JSON.stringify(m.info)); m.tutup(); }
{ const M = tiruan({ tolak: (c, n) => n === 1 && 'OverconstrainedError' }), m = new Mikrofon(); semak('Kekangan tidak disokong: cuba semula dengan mikrofon biasa', await m.buka() === 'ok' && M.minta[1].audio === true); m.tutup(); }
for (const [e, r] of [['NotAllowedError', 'ditolak'], ['NotFoundError', 'tiada'], ['NotReadableError', 'sibuk']]) { tiruan({ tolak: () => e }); const m = new Mikrofon(); semak(`${e}: ${r}`, await m.buka() === r && !m.hidup); }
{ Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true }); semak('Pelayar tanpa mikrofon: tiada', await new Mikrofon().buka() === 'tiada'); }
{ const M = tiruan({ lambat: 30 }), m = new Mikrofon(), p = m.buka(); m.tutup(); semak('Keluar semasa tetingkap kebenaran terbuka: mikrofon tidak kekal hidup', await p === 'batal' && hidup(M) === 0 && !m.hidup); }
{ const M = tiruan(), m = new Mikrofon(); let n = 0; m.addEventListener('terputus', () => n++); await m.buka(); M.A[0].readyState = 'ended'; M.A[0].onended(); semak('Aliran tamat: "terputus" sekali', n === 1 && !m.hidup); }
{ const M = tiruan({ asal: 'u', L: [D('u', 'USB audio'), D('x', 'USB audio 2')] }), m = new Mikrofon(); let n = 0; m.addEventListener('terputus', () => n++); await m.buka(); M.ubah([D('x', 'USB audio 2')]); await tidur(5); semak('Peranti dicabut tanpa aliran tamat: dikesan melalui senarai peranti', n === 1 && hidup(M) === 0, n); }
{ const M = tiruan(), m = new Mikrofon(); let n = 0; m.addEventListener('terputus', () => n++); await m.buka(); M.ubah(BT); await tidur(5); semak('Peranti baharu dipasang: mikrofon sekarang tidak terganggu', n === 0 && m.hidup); m.tutup(); }
{ const M = tiruan(), m = new Mikrofon(), L = []; for (const n of ['bisu', 'bunyi']) m.addEventListener(n, () => L.push(n)); await m.buka(); M.A[0].onmute(); M.A[0].onunmute(); m.tutup(); M.A[0].onmute(); semak('Mikrofon disenyapkan sistem dan hidup semula: dilaporkan, dan berhenti selepas ditutup', L.join() === 'bisu,bunyi', L); }
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
