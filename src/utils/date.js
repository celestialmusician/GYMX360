const pad = (n) => String(n).padStart(2, '0');

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => toISO(new Date());
export const nowHM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const addDays = (iso, n) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const daysBetween = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000);

export const planEnd = (startISO, plan) => {
  const d = fromISO(startISO);
  if (plan.durationType === 'days') d.setDate(d.getDate() + plan.duration);
  if (plan.durationType === 'weeks') d.setDate(d.getDate() + plan.duration * 7);
  if (plan.durationType === 'months') {
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + plan.duration);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  }
  if (plan.durationType === 'years') d.setFullYear(d.getFullYear() + plan.duration);
  return toISO(d);
};

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const shortFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const dayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'long' });
const longFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

export const fmtDate = (iso) => (iso ? dateFmt.format(fromISO(iso.slice(0, 10))) : '—');
export const fmtShort = (iso) => (iso ? shortFmt.format(fromISO(iso.slice(0, 10))) : '—');
export const fmtWeekday = (iso) => dayFmt.format(fromISO(iso));
export const fmtLong = (iso) => longFmt.format(fromISO(iso));

export const toMin = (hm) => {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;

export const fmtTime = (hm) => {
  if (!hm) return '—';
  const [h, m] = hm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
};
export const fmtHour = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`;
export const fmtDuration = (min) => {
  if (min == null) return '—';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${pad(m)}m` : `${m}m`;
};

export const fmtAgo = (stamp) => {
  const mins = Math.max(0, Math.round((Date.now() - new Date(stamp)) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)} hr ago`;
  const d = Math.floor(mins / 1440);
  return d < 7 ? `${d} day${d > 1 ? 's' : ''} ago` : fmtDate(stamp);
};

export const ageOf = (dob) => {
  if (!dob) return null;
  const b = fromISO(dob);
  const n = new Date();
  const before = n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate());
  return n.getFullYear() - b.getFullYear() - (before ? 1 : 0);
};
