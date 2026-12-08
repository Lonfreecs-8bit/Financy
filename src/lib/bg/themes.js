// Fonds générés : chaque blob = [couleur, rayon relatif, x, y, amplitude, vitesse]
export const THEMES = [
  {
    id: 'abysse', name: 'Abysse', accent: '#7FA8FF', base: '#03040A',
    blobs: [['#1E46C8', 0.75, 0.25, 0.7, 0.18, 0.6], ['#2F6BFF', 0.5, 0.15, 0.95, 0.12, 0.9], ['#DCE6FF', 0.35, 0.02, 1.02, 0.06, 0.5], ['#0A1E70', 0.6, 0.85, 0.15, 0.15, 0.7], ['#C9D8FF', 0.28, 1.0, -0.05, 0.05, 0.4]]
  },
  {
    id: 'aurore', name: 'Aurore', accent: '#B79CFF', base: '#040208',
    blobs: [['#5A12F0', 0.7, 0.5, 1.05, 0.2, 0.5], ['#7B3BFF', 0.55, 0.15, 0.95, 0.15, 0.8], ['#E6DCFF', 0.35, 0.55, 1.15, 0.1, 0.6], ['#3A0AA8', 0.5, 0.85, 0.95, 0.18, 0.7]]
  },
  {
    id: 'filament', name: 'Filament', accent: '#6BE4FF', base: '#03060B', lines: true,
    blobs: [['#C7D4E6', 0.55, 0.45, -0.05, 0.15, 0.4], ['#5C6F8F', 0.45, 0.85, 0.1, 0.12, 0.6], ['#0F2A3D', 0.6, 0.2, 0.7, 0.15, 0.5]]
  },
  {
    id: 'spectre', name: 'Spectre', accent: '#FFB86B', base: '#06060A',
    blobs: [['#E5482A', 0.6, 0.5, 0.75, 0.12, 0.5], ['#FFC93A', 0.45, 0.7, 0.45, 0.12, 0.6], ['#FFF4C8', 0.3, 0.82, 0.3, 0.08, 0.7], ['#2BC8FF', 0.45, 0.95, 0.4, 0.1, 0.5], ['#1F3DD6', 0.45, 1.0, 0.9, 0.1, 0.4]]
  },
  {
    id: 'prisme', name: 'Prisme', accent: '#FF8FD0', base: '#030308', streaks: true,
    blobs: [['#FF3FA8', 0.4, 0.35, 0.55, 0.15, 0.6], ['#2E8BFF', 0.45, 0.55, 0.7, 0.15, 0.5], ['#B23BFF', 0.4, 0.25, 0.85, 0.12, 0.7], ['#2BE8C0', 0.25, 0.7, 0.35, 0.1, 0.8]]
  }
];

export const PINTEREST = [
  { id: 'pin-1', name: 'Bleu profond', src: 'backgrounds/pinterest/p1.jpg', accent: '#7FA8FF' },
  { id: 'pin-2', name: 'Maille', src: 'backgrounds/pinterest/p2.jpg', accent: '#6BC8FF' },
  { id: 'pin-3', name: 'Fumée', src: 'backgrounds/pinterest/p3.webp', accent: '#6BE4FF' },
  { id: 'pin-4', name: 'Ultraviolet', src: 'backgrounds/pinterest/p4.jpg', accent: '#B79CFF' },
  { id: 'pin-5', name: 'Arc', src: 'backgrounds/pinterest/p5.jpg', accent: '#FFB86B' },
  { id: 'pin-6', name: 'Irisé', src: 'backgrounds/pinterest/p6.jpg', accent: '#FF8FD0' },
  { id: 'pin-7', name: 'Vitesse', src: 'backgrounds/pinterest/p7.jpg', accent: '#8F9BFF' }
];

/** Teinte dominante d'une image (accent des fonds importés). */
export async function dominantAccent(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = 24;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, 24, 24);
  const d = ctx.getImageData(0, 0, 24, 24).data;
  let best = null, bestScore = -1;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const score = (max - min) * (max / 255);
    if (score > bestScore) { bestScore = score; best = [r, g, b]; }
  }
  if (!best || bestScore < 30) return '#9DB4FF';
  // Éclaircir pour la lisibilité sur fond sombre
  const lift = (v) => Math.round(v + (255 - v) * 0.45);
  return `rgb(${lift(best[0])},${lift(best[1])},${lift(best[2])})`;
}

/** Image redimensionnée (2560 px max) en WebP. */
export async function compressImage(file) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  const scale = Math.min(1, 2560 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * scale);
  c.height = Math.round(img.height * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(url);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/webp', 0.8));
}
