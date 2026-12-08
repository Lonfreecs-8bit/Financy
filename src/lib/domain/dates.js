// Dates manipulées en chaînes 'AAAA-MM-JJ' (heure locale), jamais en UTC.
export const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => iso(new Date());
export const addDays = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const daysInMonth = (y, m0) => new Date(y, m0 + 1, 0).getDate();
/** Nombre de jours de a à b inclus. */
export const daysInclusive = (a, b) => Math.round((parse(b) - parse(a)) / 86400000) + 1;
export const clampDay = (y, m0, day) => Math.min(day, daysInMonth(y, m0));

const dayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const shortFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
export const fmtDay = (s) => dayFmt.format(parse(s));
export const fmtShort = (s) => shortFmt.format(parse(s));
export const fmtMonth = (s) => monthFmt.format(parse(s));
export const fmtNumeric = (s) => {
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
};
export function relDay(s, ref = today()) {
  const n = daysInclusive(ref, s) - 1;
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  if (n > 1 && n < 7) return `dans ${n} jours`;
  return fmtShort(s);
}
