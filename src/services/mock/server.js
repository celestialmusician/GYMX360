/**
 * A tiny in-browser backend for the demo. It answers the same requests a real API
 * would, keeps changes in localStorage, and starts fresh each day.
 */
import { addDays, ageOf, daysBetween, fromMin, nowHM, planEnd, today, toMin } from '../../utils/date.js';
import { bmiOf } from '../../utils/format.js';
import { ApiError } from '../api.js';
import { buildSeed, DEMO } from './seed.js';

const KEY = 'gx.mock.v1';
let db;
try {
  db = JSON.parse(localStorage.getItem(KEY));
} catch {
  db = null;
}
if (db?.seededOn !== today()) db = buildSeed();

let saveTimer;
const save = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      /* storage full or blocked: the demo keeps running in memory */
    }
  }, 250);
};
export const resetDemo = () => localStorage.removeItem(KEY);

let notify = () => {};
export const onServerEvent = (fn) => {
  notify = fn;
};

/* ---------- helpers ---------- */
const nextId = (prefix) => `${prefix}${db.seq++}`;
const fail = (message, status = 400) => {
  throw new ApiError(message, status);
};
const find = (list, id, what) => list.find((x) => x.id === id) ?? fail(`That ${what} no longer exists.`, 404);
const planOf = (id) => db.plans.find((p) => p.id === id) ?? null;
const personOf = (role, id) => (role === 'trainer' ? db.trainers : db.members).find((p) => p.id === id);
const minutes = (rec) => {
  const now = toMin(nowHM());
  return rec.visits.reduce((s, v) => {
    if (v.out) return s + Math.max(0, toMin(v.out) - toMin(v.in));
    return rec.date === today() ? s + Math.max(0, now - toMin(v.in)) : s;
  }, 0);
};
const isInside = (rec) => rec.date === today() && !rec.visits.at(-1).out;
const pub = ({ mpin: _mpin, ...rest }) => rest;
const taken = (username, id) =>
  username && [...db.members, ...db.trainers, db.admin].some((p) => p.id !== id && p.username === username);

const memberView = (m) => {
  const daysLeft = daysBetween(today(), m.endDate);
  return {
    ...pub(m), plan: planOf(m.planId), daysLeft, bmi: bmiOf(m.height, m.weight), age: ageOf(m.dob),
    status: daysLeft < 0 ? 'expired' : daysLeft <= 7 ? 'expiring' : 'active',
    balance: Math.max(0, (m.planAmount ?? planOf(m.planId)?.price ?? 0) - m.amountPaid),
  };
};
const trainerView = (t) => ({ ...pub(t), age: ageOf(t.dob), inside: db.attendance.some((a) => a.personId === t.id && isInside(a)) });
const recView = (a) => {
  const p = personOf(a.role, a.personId);
  return p && {
    ...a, minutes: minutes(a), inside: isInside(a),
    person: a.role === 'trainer' ? trainerView(p) : memberView(p),
  };
};
const recsOf = (id) => db.attendance.filter((a) => a.personId === id).sort((a, b) => (a.date < b.date ? 1 : -1));

function statsOf(id) {
  const recs = recsOf(id);
  const days = [...new Set(recs.map((a) => a.date))].sort();
  let best = 0;
  let run = 0;
  let prev;
  // One rest day is allowed: a streak breaks after two days away.
  for (const d of days) {
    run = prev && daysBetween(prev, d) <= 2 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  const month = today().slice(0, 7);
  const total = recs.reduce((s, a) => s + minutes(a), 0);
  return {
    total: recs.length, month: recs.filter((a) => a.date.startsWith(month)).length,
    streak: prev && daysBetween(prev, today()) <= 2 ? run : 0, best,
    avgMinutes: recs.length ? Math.round(total / recs.length) : 0, lastVisit: recs[0]?.date ?? null,
  };
}

const todayRecs = (role) => db.attendance.filter((a) => a.date === today() && (!role || a.role === role));
const occupancy = () => {
  fillFloor();
  const inside = todayRecs('member').filter(isInside).length;
  return { inside, capacity: db.gym.capacity, percent: db.gym.capacity ? Math.round((inside / db.gym.capacity) * 100) : 0 };
};
const push = (role, personId, title, message) =>
  db.notifications.unshift({ id: nextId('o'), role, personId, title, message, read: false, createdAt: new Date().toISOString() });
const matches = (q, ...vals) => !q || vals.some((v) => String(v ?? '').toLowerCase().includes(q.toLowerCase()));

function scan(role, personId) {
  const p = personOf(role, personId) ?? fail('That person is not registered.', 404);
  let rec = todayRecs(role).find((a) => a.personId === personId);
  const time = nowHM();
  if (rec && isInside(rec)) {
    rec.visits.at(-1).out = time;
    return { event: 'out', name: p.name, time };
  }
  if (role === 'member' && daysBetween(today(), p.endDate) < 0) fail(`${p.name}’s membership has expired. Renew it to check in.`, 403);
  if (rec) rec.visits.push({ in: time, out: null });
  else {
    rec = { id: nextId('a'), role, personId, date: today(), visits: [{ in: time, out: null }] };
    db.attendance.push(rec);
  }
  return { event: 'in', name: p.name, time };
}

const renew = (m, plan, amount) => {
  const start = m.endDate >= today() ? addDays(m.endDate, 1) : today();
  const end = planEnd(start, plan);
  Object.assign(m, { planId: plan.id, planAmount: plan.price, amountPaid: amount, endDate: end });
  if (start === today()) m.startDate = start;
  db.subscriptions.push({ id: nextId('s'), memberId: m.id, planId: plan.id, startDate: start, endDate: end, amount });
};

const code6 = () => String(100000 + Math.floor(Math.random() * 900000));
const session = (role, p) => ({ token: 'mock', role, id: p.id, name: p.name });
let otp = null;

/* ---------- routes ---------- */
const listRoutes = (path, key, { prefix, view = (x) => x, what, inUse, before }) => ({
  [`GET ${path}`]: () => db[key].map(view),
  [`GET ${path}/:id`]: ({ id }) => view(find(db[key], id, what)),
  [`POST ${path}`]: (_, body) => {
    before?.(body);
    const row = { ...body, id: nextId(prefix) };
    db[key].push(row);
    return view(row);
  },
  [`PUT ${path}/:id`]: ({ id }, body) => {
    const row = find(db[key], id, what);
    before?.(body, id);
    return view(Object.assign(row, body, { id }));
  },
  [`DELETE ${path}/:id`]: ({ id }) => {
    const reason = inUse?.(id);
    if (reason) fail(reason, 409);
    db[key] = db[key].filter((x) => x.id !== id);
  },
});
const uniqueName = (key, label) => (body, id) => {
  if (db[key].some((x) => x.id !== id && x.name.toLowerCase() === body.name?.trim().toLowerCase())) fail(`${label} “${body.name}” already exists. Use another name.`);
};
const serial = (list, field, prefix) =>
  prefix + String(Math.max(0, ...list.map((x) => Number(x[field].slice(4)) || 0)) + 1).padStart(4, '0');

const routes = {
  /* auth */
  'POST /auth/login': (_, { username, mpin }) => {
    const u = username.trim().toLowerCase();
    if (u === db.admin.username && mpin === db.admin.mpin) return session('admin', db.admin);
    const t = db.trainers.find((x) => x.username === u && x.mpin === mpin);
    if (t) return session('trainer', t);
    const m = db.members.find((x) => x.username === u && x.mpin === mpin);
    if (m) return session('member', m);
    return fail('That username and MPIN don’t match. Check both and try again.', 401);
  },
  'POST /auth/demo': (_, { role }) => {
    if (role === 'admin') return session(role, db.admin);
    const list = role === 'trainer' ? db.trainers : db.members;
    return session(role, list.find((p) => p.username === DEMO[role].username) ?? list[0]);
  },
  'POST /auth/otp': (_, { username, email }) => {
    const p = [...db.members, ...db.trainers, db.admin].find((x) => x.username === username.trim().toLowerCase() && x.email === email.trim().toLowerCase());
    if (!p) fail('No account matches that username and email. Your gym adds you first, then you can set an MPIN.', 404);
    otp = { code: code6(), id: p.id, verified: false };
    return { demoCode: otp.code };
  },
  'POST /auth/otp/verify': (_, { code }) => {
    if (!otp || otp.code !== code) fail('That code isn’t right. Check the 6 digits, or send a new code.');
    otp.verified = true;
  },
  'POST /auth/mpin': (_, { mpin }) => {
    if (!otp?.verified) fail('Verify the code first.');
    [...db.members, ...db.trainers, db.admin].find((x) => x.id === otp.id).mpin = mpin;
    otp = null;
  },

  /* people */
  ...listRoutes('/trainers', 'trainers', { view: trainerView, what: 'trainer' }),
  ...listRoutes('/members', 'members', { view: memberView, what: 'member' }),
  'GET /members/:id': ({ id }) => ({ ...memberView(find(db.members, id, 'member')), stats: statsOf(id) }),
  'GET /trainers/:id': ({ id }) => ({ ...trainerView(find(db.trainers, id, 'trainer')), stats: statsOf(id) }),
  'POST /members': (_, body) => {
    if (taken(body.username)) fail('That username is taken. Choose another one.');
    const plan = find(db.plans, body.planId, 'plan');
    const start = body.joinDate || today();
    const m = {
      ...body, id: nextId('m'), memberId: serial(db.members, 'memberId', 'MBR-'), biometricId: code6(), mpin: null,
      username: body.username || null, planAmount: plan.price, startDate: start, endDate: planEnd(start, plan),
    };
    db.members.unshift(m);
    db.subscriptions.push({ id: nextId('s'), memberId: m.id, planId: plan.id, startDate: start, endDate: m.endDate, amount: m.amountPaid });
    return memberView(m);
  },
  'PUT /members/:id': ({ id }, body) => {
    if (taken(body.username, id)) fail('That username is taken. Choose another one.');
    return memberView(Object.assign(find(db.members, id, 'member'), body, { id }));
  },
  'DELETE /members/:id': ({ id }) => {
    db.members = db.members.filter((m) => m.id !== id);
    for (const key of ['progress', 'payments', 'subscriptions']) db[key] = db[key].filter((x) => x.memberId !== id);
    for (const key of ['attendance', 'feedback', 'notifications']) db[key] = db[key].filter((x) => x.personId !== id);
  },
  'POST /members/:id/renew': ({ id }, { planId, amount }) => {
    const m = find(db.members, id, 'member');
    const plan = find(db.plans, planId, 'plan');
    renew(m, plan, amount);
    push('member', id, 'Membership renewed', `Your ${plan.name} plan is active.`);
    return memberView(m);
  },
  'POST /trainers': (_, body) => {
    if (taken(body.username)) fail('That username is taken. Choose another one.');
    const t = { ...body, id: nextId('t'), trainerId: serial(db.trainers, 'trainerId', 'TRN-'), biometricId: code6(), mpin: null, username: body.username || null };
    db.trainers.unshift(t);
    return trainerView(t);
  },
  'PUT /trainers/:id': ({ id }, body) => {
    if (taken(body.username, id)) fail('That username is taken. Choose another one.');
    return trainerView(Object.assign(find(db.trainers, id, 'trainer'), body, { id }));
  },
  'DELETE /trainers/:id': ({ id }) => {
    db.trainers = db.trainers.filter((t) => t.id !== id);
    for (const key of ['attendance', 'feedback', 'notifications']) db[key] = db[key].filter((x) => x.personId !== id);
  },

  /* master lists */
  ...listRoutes('/designations', 'designations', {
    prefix: 'd', what: 'designation', before: uniqueName('designations', 'The designation'),
    inUse: (id) => {
      const name = db.designations.find((d) => d.id === id)?.name;
      return db.trainers.some((t) => t.designation === name) && `“${name}” is assigned to a trainer. Change their designation first.`;
    },
  }),
  ...listRoutes('/plans', 'plans', {
    prefix: 'p', what: 'plan', before: uniqueName('plans', 'A plan called'),
    view: (p) => ({ ...p, access: db.accessTypes.find((a) => a.id === p.accessType) ?? null, members: db.members.filter((m) => m.planId === p.id).length }),
    inUse: (id) => {
      const n = db.members.filter((m) => m.planId === id).length;
      return n > 0 && `${n} ${n === 1 ? 'member is' : 'members are'} on this plan. Set it to inactive instead.`;
    },
  }),
  'POST /plans': (_, body) => {
    uniqueName('plans', 'A plan called')(body);
    const p = { ...body, id: nextId('p'), code: serial(db.plans, 'code', 'PLN-') };
    db.plans.push(p);
    return p;
  },
  ...listRoutes('/access-types', 'accessTypes', {
    prefix: 'x', what: 'access type', before: uniqueName('accessTypes', 'The access type'),
    view: (a) => ({ ...a, plans: db.plans.filter((p) => p.accessType === a.id).length }),
    inUse: (id) => db.plans.some((p) => p.accessType === id) && 'A plan uses this access type. Move that plan to another type first.',
  }),

  /* attendance */
  'GET /attendance': ({ date = today(), role = 'member' }) => (fillFloor(), {
    records: db.attendance.filter((a) => a.date === date && a.role === role).map(recView).filter(Boolean)
      .sort((a, b) => (a.visits.at(-1).in < b.visits.at(-1).in ? 1 : -1)),
    occupancy: occupancy(),
    trainersInside: todayRecs('trainer').filter(isInside).length,
  }),
  'GET /attendance/report': ({ from, to, role = 'member', planId, q }) => {
    const groups = new Map();
    db.attendance
      .filter((a) => a.role === role && a.date >= from && a.date <= to).map(recView)
      .filter((a) => a && (!planId || a.person.planId === planId) && matches(q, a.person.name, a.person.memberId, a.person.trainerId, a.person.mobile))
      .forEach((a) => groups.set(a.date, [...(groups.get(a.date) ?? []), a]));
    return [...groups].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([date, records]) => ({
      date, records: records.sort((a, b) => (a.visits[0].in > b.visits[0].in ? 1 : -1)),
      avgMinutes: Math.round(records.reduce((s, a) => s + a.minutes, 0) / records.length),
    }));
  },
  'GET /attendance/mine': (_, __, me) => recsOf(me.id).map((a) => ({ ...a, minutes: minutes(a), inside: isInside(a) })),
  'POST /attendance/scan': (_, { role, personId }) => scan(role, personId),
  'DELETE /attendance/:id': ({ id }) => {
    db.attendance = db.attendance.filter((a) => a.id !== id);
  },

  /* dashboards */
  'GET /dashboard': () => {
    startTurnstile();
    const T = today();
    const mem = db.members.map(memberView);
    const perDay = Array.from({ length: 14 }, (_, i) => {
      const date = addDays(T, i - 13);
      return { date, visits: db.attendance.filter((a) => a.date === date && a.role === 'member').length };
    });
    // Average number of people on the floor in each hour, over the last 28 full days.
    const from = addDays(T, -28);
    const hours = Array(24).fill(0);
    db.attendance.forEach((a) => {
      if (a.role !== 'member' || a.date < from || a.date === T) return;
      a.visits.forEach((v) => {
        for (let h = Math.floor(toMin(v.in) / 60); h <= Math.floor((toMin(v.out) - 1) / 60) && h < 24; h++) hours[h]++;
      });
    });
    fillFloor();
    const recs = todayRecs('member');
    const visits = recs.flatMap((a) => a.visits.map((v) => ({ ...v, a })));
    const events = visits
      .flatMap(({ a, ...v }) => {
        const p = personOf('member', a.personId);
        if (!p) return [];
        const base = { name: p.name, plan: planOf(p.planId)?.name, personId: p.id };
        return [{ ...base, type: 'in', time: v.in, id: `${a.id}${v.in}i` }, ...(v.out ? [{ ...base, type: 'out', time: v.out, id: `${a.id}${v.out}o` }] : [])];
      })
      .sort((a, b) => (a.time < b.time ? 1 : -1)).slice(0, 8);
    return {
      totalMembers: mem.length, active: mem.filter((m) => m.daysLeft >= 0).length, expired: mem.filter((m) => m.daysLeft < 0).length,
      plans: db.plans.filter((p) => p.status === 'active').length,
      checkins: visits.length, checkouts: visits.filter((v) => v.out).length, occupancy: occupancy(), perDay,
      hours: hours.map((n) => Math.round((n / 28) * 10) / 10), events,
      expiring: mem.filter((m) => m.daysLeft <= 7).sort((a, b) => b.daysLeft < 0 || a.daysLeft < 0 ? b.daysLeft - a.daysLeft : a.daysLeft - b.daysLeft),
      pending: db.payments.filter((p) => p.status === 'pending').length, trainers: db.trainers.length,
    };
  },
  'GET /me': (_, __, me) => {
    if (me.role === 'admin') return pub(db.admin);
    const p = personOf(me.role, me.id) ?? fail('This account no longer exists. Sign in again.', 401);
    return { ...(me.role === 'trainer' ? trainerView(p) : memberView(p)), stats: statsOf(p.id) };
  },
  'PUT /me': (_, body, me) => {
    const p = me.role === 'admin' ? db.admin : personOf(me.role, me.id);
    if (taken(body.username, me.id)) fail('That username is taken. Choose another one.');
    return pub(Object.assign(p, body));
  },
  'POST /me/mpin': (_, { current, mpin }, me) => {
    const p = me.role === 'admin' ? db.admin : personOf(me.role, me.id);
    if (p.mpin !== current) fail('The current MPIN is not right.');
    p.mpin = mpin;
  },

  /* payments and subscriptions */
  'GET /payments': (_, __, me) => db.payments
    .filter((p) => me.role === 'admin' || p.memberId === me.id)
    .map((p) => ({ ...p, member: memberView(personOf('member', p.memberId)), plan: planOf(p.planId) }))
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  'POST /payments': (_, { planId, utr }, me) => {
    if (db.payments.some((p) => p.utr === utr)) fail('That transaction ID was already used. Check the number in your UPI app.');
    db.payments.push({ id: nextId('y'), memberId: me.id, planId, utr, status: 'pending', notes: '', createdAt: new Date().toISOString() });
    push('admin', null, 'New payment to review', `${me.name} sent a renewal payment.`);
  },
  'POST /payments/:id/decide': ({ id }, { status, notes }) => {
    const pay = find(db.payments, id, 'payment');
    if (pay.status !== 'pending') fail('This payment was already reviewed.');
    const plan = planOf(pay.planId) ?? fail('The plan for this payment was deleted.');
    Object.assign(pay, { status, notes });
    if (status === 'approved') renew(personOf('member', pay.memberId), plan, plan.price);
    push('member', pay.memberId, status === 'approved' ? 'Payment approved' : 'Payment rejected', status === 'approved' ? `Your ${plan.name} plan is active.` : notes || 'Contact the front desk for help.');
  },
  'GET /subscriptions/mine': (_, __, me) => db.subscriptions
    .filter((s) => s.memberId === me.id)
    .map((s) => ({ ...s, plan: planOf(s.planId), status: s.endDate < today() ? 'expired' : s.startDate > today() ? 'upcoming' : 'active' }))
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1)),

  /* progress */
  'GET /progress': (_, __, me) => db.progress.filter((g) => g.memberId === me.id)
    .map((g) => ({ ...g, bmi: bmiOf(g.height, g.weight) })).sort((a, b) => (a.date < b.date ? 1 : -1)),
  'POST /progress': (_, { date, height, weight }, me) => {
    db.progress = db.progress.filter((g) => !(g.memberId === me.id && g.date === date));
    db.progress.push({ id: nextId('g'), memberId: me.id, date, height, weight });
    const latest = db.progress.filter((g) => g.memberId === me.id).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    Object.assign(personOf('member', me.id), { height: latest.height, weight: latest.weight });
  },
  'DELETE /progress/:id': ({ id }) => {
    db.progress = db.progress.filter((g) => g.id !== id);
  },

  /* messages */
  ...listRoutes('/announcements', 'announcements', { prefix: 'n', what: 'announcement' }),
  'GET /announcements': (_, __, me) => db.announcements.filter((n) => me.role === 'admin' || n.active).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  'POST /announcements': (_, body) => {
    db.announcements.push({ ...body, id: nextId('n'), active: true, createdAt: new Date().toISOString() });
    db.members.forEach((m) => push('member', m.id, 'New announcement', body.title));
    db.trainers.forEach((t) => push('trainer', t.id, 'New announcement', body.title));
  },
  ...listRoutes('/feedback', 'feedback', { prefix: 'f', what: 'feedback' }),
  'GET /feedback': (_, __, me) => db.feedback.filter((f) => me.role === 'admin' || f.personId === me.id)
    .map((f) => ({ ...f, person: personOf(f.role, f.personId)?.name ?? 'Former member' })).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
  'POST /feedback': (_, body, me) => {
    db.feedback.push({ ...body, id: nextId('f'), role: me.role, personId: me.id, resolved: false, createdAt: new Date().toISOString() });
    push('admin', null, `New ${body.type === 'general' ? 'feedback' : body.type}`, `${me.name}: ${body.subject}`);
  },
  'GET /notifications': (_, __, me) => db.notifications.filter((o) => o.role === me.role && (me.role === 'admin' || o.personId === me.id)).slice(0, 12),
  'POST /notifications/read': (_, __, me) => {
    db.notifications.forEach((o) => {
      if (o.role === me.role && (me.role === 'admin' || o.personId === me.id)) o.read = true;
    });
  },

  /* gym */
  'GET /gym': () => db.gym,
  'PUT /gym': (_, body) => Object.assign(db.gym, body),
};

const compiled = Object.entries(routes).map(([key, fn]) => {
  const [method, path] = key.split(' ');
  const names = [];
  const re = new RegExp(`^${path.replace(/:(\w+)/g, (_, n) => (names.push(n), '([^/]+)'))}$`);
  return { method, re, names, fn, dynamic: names.length };
}).sort((a, b) => a.dynamic - b.dynamic);

const PUBLIC = /^\/auth\//;

export async function handle(method, url, body, me) {
  await new Promise((r) => setTimeout(r, method === 'GET' ? 90 : 260));
  const [path, query] = url.split('?');
  if (!me && !PUBLIC.test(path)) fail('Sign in to continue.', 401);
  for (const { method: m, re, names, fn } of compiled) {
    const hit = m === method && path.match(re);
    if (!hit) continue;
    const params = Object.fromEntries(new URLSearchParams(query));
    names.forEach((n, i) => (params[n] = decodeURIComponent(hit[i + 1])));
    const result = fn(params, body ?? {}, me);
    if (method !== 'GET') save();
    // Copy, so screens can never edit the stored data by accident.
    return result === undefined ? null : structuredClone(result);
  }
  return fail('Not found.', 404);
}

/* The demo should never open on an empty gym in opening hours, so let a few people in first. */
let filled = false;
function fillFloor() {
  if (filled) return;
  filled = true;
  const now = toMin(nowHM());
  if (now < 360 || now >= 1290) return;
  const recs = todayRecs('member');
  const here = recs.filter(isInside).length;
  const absent = db.members.filter((m) => m.endDate >= today() && !recs.some((a) => a.personId === m.id));
  absent.slice(0, Math.max(0, 9 - here)).forEach((m, i) => {
    db.attendance.push({ id: `a${Date.now()}${i}`, role: 'member', personId: m.id, date: today(), visits: [{ in: fromMin(now - 4 - i * 6), out: null }] });
  });
  save();
}

/* Pretend turnstile: a member taps in or out every so often while a dashboard is open. */
let turnstile;
function startTurnstile() {
  if (turnstile) return;
  turnstile = setInterval(() => {
    if (document.hidden) return;
    const { inside, percent } = occupancy();
    const h = new Date().getHours();
    if (h < 5 || h >= 22) return;
    const goIn = percent < 80 && (inside < 5 || Math.random() < 0.55);
    const recs = todayRecs('member');
    const pool = goIn
      ? db.members.filter((m) => m.endDate >= today() && !recs.some((a) => a.personId === m.id))
      : recs.filter((a) => isInside(a) && toMin(nowHM()) - toMin(a.visits.at(-1).in) > 30).map((a) => personOf('member', a.personId));
    const who = pool[Math.floor(Math.random() * pool.length)];
    if (!who) return;
    scan('member', who.id);
    save();
    notify();
  }, 16000);
}
