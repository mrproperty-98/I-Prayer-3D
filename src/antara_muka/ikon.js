const s = (d, isi = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${isi}<path d="${d}"/></svg>`;
export const IKON = {
  main: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5.2v13.6c0 .9 1 1.4 1.700 .9l10-6.800c.7-.4.7-1.400 0-1.800l-10-6.800C9 3.800 8 4.300 8 5.200z"/></svg>',
  henti: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="6" y="4.500" width="4.200" height="15" rx="1.400"/><rect x="13.800" y="4.500" width="4.200" height="15" rx="1.400"/></svg>',
  semula: s('M4.500 12a7.500 7.500 0 1 0 2.300-5.400M4.500 4v4h4'),
  ulang: s('M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4'),
  undur: s('M15 6l-6 6 6 6'), maju: s('M9 6l6 6-6 6'),
  tambah: s('M12 5v14M5 12h14'), tolak: s('M5 12h14'),
  matahari: s('M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', '<circle cx="12" cy="12" r="4"/>'),
  bulan: s('M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z'),
  kamera: s('M4 8.500h3l1.500-2.500h7L17 8.500h3v10H4z', '<circle cx="12" cy="13" r="3.200"/>'),
  dunia: s('M3.500 12h17M12 3.500c2.600 2.300 3.800 5.200 3.800 8.500s-1.200 6.200-3.800 8.500c-2.600-2.300-3.800-5.200-3.800-8.500s1.200-6.200 3.800-8.500z', '<circle cx="12" cy="12" r="8.500"/>'),
  kubus: s('M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500'),
};
