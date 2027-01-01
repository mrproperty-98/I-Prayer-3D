// Uji enjin kompas dengan telefon tiruan (iPhone, iPad, Android) dan banding dengan arah sebenar. Guna: node ujian/uji_kompas.mjs
let T = 0; Object.defineProperty(globalThis, 'performance', { value: { now: () => T }, configurable: true });
globalThis.window = { orientation: 0 }; globalThis.screen = { orientation: { angle: 0 } }; globalThis.addEventListener = globalThis.removeEventListener = () => {};
const { arah, jarak, sudutMagnet, beza, Kompas } = await import('../src/ibadah/kiblat.js'), R = Math.PI / 180, D = 1 / R;
let lulus = 0, gagal = 0; const semak = (n, ok, info = '') => { ok ? lulus++ : gagal++; console.log((ok ? 'LULUS ' : 'GAGAL ') + n, info); };
for (const [n, la, lo, a, k] of [['Kuala Lumpur', 3.139, 101.687, 292.5, 6990], ['Kota Kinabalu', 5.98, 116.07, 290.6, 8500], ['London', 51.507, -.128, 119, 4790], ['Jakarta', -6.2, 106.82, 295.2, 7920], ['New York', 40.713, -74.006, 58.5, 10300]]) semak(`Arah ${n}`, Math.abs(beza(arah(la, lo) - a)) < .6 && Math.abs(jarak(la, lo) - k) < k * .02, `${arah(la, lo).toFixed(1)}°, ${jarak(la, lo).toFixed(0)} km`);
semak('Utara magnet (WMM2025): Kuala Lumpur hampir 0, London timur, New York barat', Math.abs(sudutMagnet(3.14, 101.69, 2027)) < .5 && sudutMagnet(51.5, -.13, 2027) > .5 && sudutMagnet(40.71, -74, 2027) < -11, [[3.14, 101.69], [51.5, -.13], [40.71, -74]].map(x => sudutMagnet(...x, 2027).toFixed(1)).join(', '));
const M = (a, b, g) => { const A = a * R, B = b * R, G = g * R, cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B), cG = Math.cos(G), sG = Math.sin(G); return [cA * cG - sA * sB * sG, -cB * sA, cA * sG + cG * sA * sB, cG * sA + cA * sB * sG, cA * cB, sA * sG - cA * cG * sB, -cB * sG, sB, cB * cG]; };
function jalan([H0, B0, G0], { ios = true, ipad = false, wo = 0, gerak = null } = {}) {
  let sd = 7, ap = 0, e = 999; const rawak = () => (sd = (sd * 16807) % 2147483647) / 2147483647 - .5; Kompas.lepas(); window.orientation = wo; screen.orientation.angle = ipad ? { 0: 90, 90: 0, '-90': 180 }[wo] : (wo + 360) % 360;
  for (let i = 0; i < 600; i++) {
    const t = i / 60, [H, B, G] = gerak ? gerak(t) : [H0, B0, G0], m = M(-H, B, G), atas = Math.atan2(m[1], m[4]) * D, kam = Math.atan2(-m[2], -m[5]) * D, naik = Math.asin(Math.abs(m[7])) * D; T += 16.7;
    if (ios) { const s = naik < 45 ? atas : kam; ap = i ? ap + beza(s - ap) * .15 : s; Kompas.terima({ type: 'deviceorientation', alpha: ((-H + 137) % 360 + 360) % 360, beta: B, gamma: G, webkitCompassHeading: ((ap + rawak() * 4) % 360 + 360) % 360, webkitCompassAccuracy: 12 }); }
    else Kompas.terima({ type: 'deviceorientationabsolute', alpha: ((-H) % 360 + 360) % 360, beta: B, gamma: G, absolute: true });
    const x = Math.sin(wo * R), y = Math.cos(wo * R), au = Math.asin(Math.abs(m[6] * x + m[7] * y)) * D, st = Math.atan2(m[0] * x + m[1] * y, m[3] * x + m[4] * y) * D; e = Math.abs(beza(Kompas.baca() - (au < 33 ? st : kam)));
  }
  return e;
}
for (const [n, p, o] of [['iPhone rata', [292, 5, 0]], ['iPhone dalam tangan', [292, 30, 0]], ['iPhone rata senget', [292, 8, 25]], ['iPhone tegak (kamera)', [292, 85, 0]], ['iPhone tegak senget', [292, 85, 15]], ['iPhone melintang rata', [292, 5, 0], { wo: 90 }], ['iPhone melintang kamera', [292, 3, -80], { wo: 90 }], ['iPad tegak', [292, 8, 0], { ipad: true }], ['iPad melintang kamera', [292, 3, 80], { ipad: true, wo: -90 }], ['Android rata', [292, 8, 25], { ios: false }], ['Android tegak', [292, 85, 10], { ios: false }], ['Android melintang', [292, 5, 0], { ios: false, wo: 90 }], ['Rata kemudian diangkat', [0, 0, 0], { gerak: t => [292, 5 + 90 * Math.max(0, Math.min(1, (t - 3) / 1.5)), 0] }]]) { const e = jalan(p, o); semak(n, e < 2, `ralat ${e.toFixed(1)}°`); }
T += 5000; semak('Bacaan lama tidak dipakai', Kompas.baca() === null);
console.log(`\n${lulus} lulus, ${gagal} gagal`); process.exit(gagal ? 1 : 0);
