// Montants stockés en centimes entiers.
const fmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const fmt0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export const euros = (cents, { round = false, sign = false } = {}) => {
  const s = (round ? fmt0 : fmt).format(cents / 100);
  return sign && cents > 0 ? `+${s}` : s;
};
/** "12,5" | "12.50" -> 1250 ; renvoie NaN si invalide. */
export const toCents = (str) => {
  if (typeof str === 'number') return Math.round(str * 100);
  const clean = String(str).replace(/\s/g, '').replace(',', '.');
  if (!/^\d*\.?\d{0,2}$/.test(clean) || clean === '' || clean === '.') return NaN;
  return Math.round(parseFloat(clean) * 100);
};
export const centsToInput = (c) => (c / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');
