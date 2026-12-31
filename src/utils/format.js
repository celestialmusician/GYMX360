const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const int = new Intl.NumberFormat('en-IN');

export const money = (n) => inr.format(Number(n) || 0);
export const count = (n) => int.format(n ?? 0);
export const plural = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
export const cx = (...a) => a.filter(Boolean).join(' ');
export const initials = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const bmiOf = (h, w) => {
  const m = Number(h) / 100;
  return m > 0 && Number(w) > 0 ? Math.round((Number(w) / (m * m)) * 10) / 10 : null;
};
export const bmiLabel = (b) =>
  b == null ? '—' : b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy' : b < 30 ? 'Overweight' : 'Obese';

const UNIT = { days: 'day', weeks: 'week', months: 'month', years: 'year' };
export const planLength = (p) => (p ? plural(p.duration, UNIT[p.durationType]) : '—');
export const accessHours = (h) => (h >= 24 ? '24/7 access' : `${h} hrs a day`);
