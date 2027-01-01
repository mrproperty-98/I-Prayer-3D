// Kiraan waktu solat mengikut kaedah negara. Disalin daripada I Prayer; pustaka Adhan (MIT).
import '../../pustaka/adhan.js';

const KIRA = A => {
  const M = A.CalculationMethod, P = A.CalculationParameters;
  const khas = (f, i, t) => { const p = new P('Other', f, i); if (t) p.methodAdjustments = { ...p.methodAdjustments, ...t }; return p; };
  const IND = ['Asia/Jakarta', 'Asia/Pontianak', 'Asia/Makassar', 'Asia/Jayapura'];
  /* kaedah ikut negara, dikenal daripada zon masa telefon */
  function kaedah(tz) {
    tz = tz || '';
    if (tz === 'JAKIM') return ['JAKIM', khas(18, 18, { fajr: 2, sunrise: -1, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 })];
    if (tz === 'Asia/Singapore') return ['MUIS', M.Singapore()]; if (tz === 'Asia/Brunei') return ['Brunei', khas(20, 18, { dhuhr: 2, maghrib: 1, isha: 1 })];
    if (IND.includes(tz)) return ['Kemenag', khas(20, 18, { fajr: 2, sunrise: -2, dhuhr: 2, asr: 2, maghrib: 2, isha: 2 })];
    if (/^Asia\/(Riyadh|Aden|Bahrain)$/.test(tz)) return ['Umm al-Qura', M.UmmAlQura()]; if (/^Asia\/(Dubai|Muscat)$/.test(tz)) return ['Dubai', M.Dubai()];
    if (tz === 'Asia/Qatar') return ['Qatar', M.Qatar()]; if (tz === 'Asia/Kuwait') return ['Kuwait', M.Kuwait()]; if (/^(Europe|Asia)\/Istanbul$|^Turkey$/.test(tz)) return ['Diyanet', M.Turkey()];
    if (/^Asia\/(Karachi|Kolkata|Calcutta|Dhaka|Kabul|Colombo|Kathmandu|Katmandu)$/.test(tz)) return ['Karachi', M.Karachi()]; if (tz === 'Asia/Tehran') return ['Tehran', M.Tehran()];
    if (tz === 'Africa/Casablanca') return ['Maghribi', khas(19, 17, { dhuhr: 5, maghrib: 5 })]; if (tz === 'Africa/Algiers' || tz === 'Africa/Tunis') return ['MWL', khas(18, tz === 'Africa/Tunis' ? 18 : 17)];
    if (/^Africa\//.test(tz)) return ['Egypt', M.Egyptian()]; if (/^America\/|^US\/|^Canada\/|^Pacific\/Honolulu$/.test(tz)) return ['ISNA', M.NorthAmerica()];
    return ['MWL', M.MuslimWorldLeague()];
  }
  /* [subuh, syuruk, zuhur, asar, maghrib, isyak] dalam saat unix */
  function sehari(y, m, d, lat, lon, tz, hanafi) {
    const c = new A.Coordinates(lat, lon), k = kaedah(tz)[1]; k.madhab = hanafi ? A.Madhab.Hanafi : A.Madhab.Shafi; k.highLatitudeRule = A.HighLatitudeRule.recommended(c); k.polarCircleResolution = A.PolarCircleResolution.AqrabYaum;
    const t = new A.PrayerTimes(c, new Date(y, m - 1, d), k), r = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map(x => Math.round(x / 6e4) * 60);
    return r.every(Number.isFinite) ? r : null;
  }
  return { kaedah, sehari };
};

export const Kira = KIRA(globalThis.adhan);
