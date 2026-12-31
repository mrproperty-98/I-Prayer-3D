// Lima bahasa. Teks asal dalam kod ialah bahasa Melayu; data/bahasa.json menukarnya semasa dipaparkan.
// Bacaan Arab dan rumi tidak ditukar.
const URUT = ['en', 'zh', 'ta', 'ar'], SIFAT = ['aria-label'], pendengar = new Set(), asal = new WeakMap(), asalSifat = new WeakMap();
let kamus = null, n = -1;

export const Bahasa = {
  kini: 'ms', senarai: [['ms', 'Bahasa Melayu'], ['en', 'English'], ['zh', '中文'], ['ta', 'தமிழ்'], ['ar', 'العربية']],

  // t('Rakaat {r} daripada {n}', { r: 1, n: 4 }). Nilai teks turut diterjemah
  t(s, isi) {
    if (!s) return s ?? '';
    let k = s.trim();
    if (n >= 0 && kamus && Object.hasOwn(kamus, k)) s = s.replace(k, () => kamus[k][n]);
    return isi ? s.replace(/\{(\w+)\}/g, (_, x) => (typeof isi[x] === 'string' ? Bahasa.t(isi[x]) : isi[x])) : s;
  },

  async pilih(b) {
    if (b !== 'ms' && !URUT.includes(b)) b = 'ms';
    if (b !== 'ms') kamus ||= (await (await fetch('data/bahasa.json')).json()).teks;
    Bahasa.kini = b; n = URUT.indexOf(b);
    document.documentElement.lang = b;
    for (const e of document.querySelectorAll('[data-arah]')) e.dir = b === 'ar' ? 'rtl' : 'ltr';
    semua(document.body); for (const f of pendengar) f(b);
  },

  apabila(f) { pendengar.add(f); },
};

// teks statik dan butang: ditukar sebaik sahaja masuk ke halaman
const langkau = e => !e || e.closest('[data-siap],[lang=ar][dir],script,style');
function teks(x) {
  if (langkau(x.parentElement)) return;
  const r = asal.get(x), m = r && r[1] === x.data ? r[0] : x.data, b = Bahasa.t(m);
  if (b !== x.data) x.data = b;
  if (b !== m) asal.set(x, [m, b]); else asal.delete(x);
}
function sifat(e) {
  if (e.closest('[data-siap]')) return;
  for (const a of SIFAT) {
    const v = e.getAttribute(a); if (!v) continue;
    const r = asalSifat.get(e), m = r && r[1] === v ? r[0] : v, b = Bahasa.t(m);
    if (b !== v) e.setAttribute(a, b);
    if (b !== m) asalSifat.set(e, [m, b]); else asalSifat.delete(e);
  }
}
function semua(akar) {
  if (akar.nodeType === 3) return teks(akar);
  if (akar.nodeType !== 1) return;
  sifat(akar); for (const e of akar.querySelectorAll('[aria-label]')) sifat(e);
  const w = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT); while (w.nextNode()) teks(w.currentNode);
}
new MutationObserver(senarai => {
  if (n < 0) return;
  for (const m of senarai) if (m.type === 'childList') m.addedNodes.forEach(semua); else if (m.type === 'attributes') sifat(m.target); else teks(m.target);
}).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: SIFAT });
