// Bingkai lobi: gerbang perak berlis emas dengan kekisi geometri di penjuru. SVG statik, dilukis semula hanya apabila saiz skrin berubah.
const b1 = n => Math.round(n * 10) / 10;
export const TAKRIF = `<linearGradient id="pk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FAFAFB"/><stop offset=".55" stop-color="#D3D6DC"/><stop offset="1" stop-color="#9EA3AF"/></linearGradient>
<linearGradient id="em" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E3B4"/><stop offset=".5" stop-color="#CDA85F"/><stop offset="1" stop-color="#8F6F35"/></linearGradient>
<linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3F4C"/><stop offset=".5" stop-color="#252832"/><stop offset="1" stop-color="#17191E"/></linearGradient>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4F5F7"/><stop offset=".35" stop-color="#9DA2AE"/><stop offset=".6" stop-color="#E4D3AC"/><stop offset="1" stop-color="#8B909C"/></linearGradient>`;

export function bingkai(w, h, { tegak, kepala, nav, navKiri, pendek }) {
  const S = Math.max(.72, Math.min(1.7, (tegak ? w / 412 : h / 430))), p = tegak ? 11 * S : 13 * S, m = w / 2, dasar = h - nav;
  // separuh kiri bukaan gerbang, d = anjakan ke dalam. Separuh kanan dicerminkan
  const jalan = d => {
    const P = p + d, atas = tegak ? [[w * (pendek ? .2 : .345) - d * .3, -6], ['C', w * (pendek ? .19 : .33), 15 * S + d, w * (pendek ? .175 : .27), 20 * S + d, w * (pendek ? .15 : .205) + d * .5, 31 * S + d], ['C', w * (pendek ? .14 : .19) + d, 39 * S + d, w * (pendek ? .13 : .17) + d, 40 * S + d, w * (pendek ? .11 : .145) + d, 46 * S + d], ['C', w * .075 + d, 63 * S + d, P, 90 * S, P, 122 * S]]
      : [[w * .30, kepala + d], ['L', w * .2, kepala + d], ['C', w * .12, kepala + d, P + 34 * S, kepala + 14 * S + d, P + 16 * S, kepala + 46 * S], ['C', P + 5 * S, kepala + 66 * S, P, kepala + 82 * S, P, kepala + 104 * S]];
    const t = dasar - (tegak ? 92 : 64) * S, n = navKiri + (tegak ? 46 : 36) * S;
    const bawah = [['L', P, t], ['C', P, t + 20 * S, P + 5 * S, t + 26 * S - d, P + 14 * S, t + 32 * S - d], ['C', P + 34 * S, t + 46 * S - d, n * .62, dasar - 9 * S - d, n, dasar - 7 * S - d]];
    const kiri = [...atas, ...bawah], f = (q, cermin) => q.map((x, i) => b1(i % 2 ? x : cermin ? w - x : x)).join(' ');
    let s = `M${f(kiri[0])}`; const titik = [kiri[0]]; for (const [c, ...q] of kiri.slice(1)) { s += c + f(q); titik.push([c, q]); }
    s += `L${b1(w - n)} ${b1(dasar - 7 * S - d)}`; // turun ke kanan: songsangkan lengkung
    for (let i = titik.length - 1; i > 0; i--) { const [c, q] = titik[i], a = titik[i - 1], e = i === 1 ? a : a[1].slice(-2), r = c === 'C' ? [q[2], q[3], q[0], q[1], ...e] : e; s += c + f(r, true); }
    return tegak ? s : s + 'Z';
  };
  const tiang = (x, k) => { const a = (tegak ? 118 * S : kepala + 100 * S), z = dasar - (tegak ? 92 : 64) * S, L = p + 1, g = y => [0, 5.5, 10].map((o, i) => `<rect x="${b1(x - (i === 1 ? 2.4 : 1) * S)}" y="${b1(y + o * S)}" width="${b1(L + (i === 1 ? 4.8 : 2) * S)}" height="${b1((i === 1 ? 4.4 : 3.4) * S)}" rx="${b1(1.7 * S)}" fill="url(#em)"/>`).join('');
    return `<rect x="${b1(x)}" y="${b1(a)}" width="${b1(L)}" height="${b1(z - a)}" fill="url(#tg${k})"/>${g(a - 6 * S)}${g(z - 9 * S)}`; };
  const luar = `M-20-20H${w + 20}V${h + 20}H-20Z`, D = jalan(0);
  const petak = 30 * S, c = petak / 2, r = petak * .36, bintang = Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * .765 : r; return `${b1(c + q * Math.cos(a))} ${b1(c + q * Math.sin(a))}`; }).join('L');
  const q1 = b1(c - r * .707), q2 = b1(c + r * .707), P_ = b1(petak), garis = `<path d="M${bintang}ZM0 ${b1(c)}H${b1(c - r)}M${b1(c + r)} ${b1(c)}H${P_}M${b1(c)} 0V${b1(c - r)}M${b1(c)} ${b1(c + r)}V${P_}M0 0L${q1} ${q1}M${P_} 0L${q2} ${q1}M0 ${P_}L${q1} ${q2}M${P_} ${P_}L${q2} ${q2}"/>`;
  const kekisi = `<pattern id="kk" width="${P_}" height="${P_}" patternUnits="userSpaceOnUse"><rect width="${P_}" height="${P_}" fill="#2A2E39"/><g fill="none" stroke-linejoin="round"><g stroke="#14161B" stroke-width="${b1(3.4 * S)}" transform="translate(0 ${b1(1.1 * S)})">${garis}</g><g stroke="#9DA2AE" stroke-width="${b1(1.8 * S)}">${garis}</g></g></pattern>`;
  return `<defs>${kekisi}<linearGradient id="tg0"><stop offset="0" stop-color="#8F94A0"/><stop offset=".45" stop-color="#F1F2F5"/><stop offset=".75" stop-color="#C4C7CE"/><stop offset="1" stop-color="#7D828E"/></linearGradient><linearGradient id="tg1" x1="1" x2="0"><stop offset="0" stop-color="#8F94A0"/><stop offset=".45" stop-color="#F1F2F5"/><stop offset=".75" stop-color="#C4C7CE"/><stop offset="1" stop-color="#7D828E"/></linearGradient>
    <linearGradient id="lg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${h}"><stop offset="0" stop-color="#E9EAED"/><stop offset=".12" stop-color="#A4A9B4"/><stop offset=".3" stop-color="#F3F4F6"/><stop offset=".72" stop-color="#B9BDC6"/><stop offset=".9" stop-color="#F1F2F4"/><stop offset="1" stop-color="#9CA1AD"/></linearGradient>
    <linearGradient id="eg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0"><stop offset="0" stop-color="#EBD097"/><stop offset=".22" stop-color="#9F7C40"/><stop offset=".5" stop-color="#E6C98D"/><stop offset=".8" stop-color="#A07D41"/><stop offset="1" stop-color="#EBD097"/></linearGradient></defs>
    <path d="${luar}${D}Z" fill="url(#kk)" fill-rule="evenodd"/>${tegak ? '' : `<path d="M-9-9H${w + 9}V${b1(kepala)}H-9Z" fill="url(#gf)"/>`}
    <g fill="none" stroke-linejoin="round"><path d="${D}" stroke="#3C404B" stroke-width="${b1(14 * S)}"/><path d="${D}" stroke="url(#lg)" stroke-width="${b1(11.5 * S)}"/><path d="${jalan(-2.2 * S)}" stroke="#fff" stroke-opacity=".55" stroke-width="${b1(1.3 * S)}"/><path d="${jalan(5 * S)}" stroke="#4E3E1F" stroke-opacity=".5" stroke-width="${b1(3.8 * S)}"/><path d="${jalan(5 * S)}" stroke="url(#eg)" stroke-width="${b1(2.5 * S)}"/></g>${tiang(0, 0)}${tiang(w - p - 1, 1)}`;
}
