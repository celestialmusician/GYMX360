import { addDays, daysBetween, fromISO, fromMin, nowHM, planEnd, today, toMin } from '../../utils/date.js';

/** Small seeded generator, so the demo data is the same on every machine. */
function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Demo logins. Mock data only: nothing here opens a real account. */
export const DEMO = {
  admin: { username: 'admin', mpin: '1234' },
  trainer: { username: 'rahul.menon', mpin: '2468' },
  member: { username: 'aarav.nair', mpin: '1357' },
};

const NAMES = [
  ['Aarav Nair', 'M'], ['Diya Krishnan', 'F'], ['Fathima Rahman', 'F'], ['Rohan Pillai', 'M'], ['Sneha Varma', 'F'],
  ['Arjun Das', 'M'], ['Nithin Joseph', 'M'], ['Meera Suresh', 'F'], ['Kiran Thomas', 'M'], ['Ananya Iyer', 'F'],
  ['Vishnu Prasad', 'M'], ['Lakshmi Menon', 'F'], ['Adil Hameed', 'M'], ['Priya Raj', 'F'], ['Sanjay Kumar', 'M'],
  ['Neha Shetty', 'F'], ['Joel Mathew', 'M'], ['Aisha Basheer', 'F'], ['Gokul Ravi', 'M'], ['Riya George', 'F'],
  ['Harish Babu', 'M'], ['Swathi Mohan', 'F'], ['Faisal Ali', 'M'], ['Anjali Nambiar', 'F'], ['Dev Patel', 'M'],
  ['Keerthi Reddy', 'F'], ['Manu Varghese', 'M'], ['Tara Fernandes', 'F'], ['Imran Sheikh', 'M'], ['Divya Anand', 'F'],
  ['Akhil Sasi', 'M'], ['Zoya Khan', 'F'], ['Naveen Chandran', 'M'], ['Isha Kapoor', 'F'], ['Basil Paul', 'M'],
  ['Revathi Unni', 'F'], ['Siddharth Rao', 'M'], ['Maria Dsouza', 'F'], ['Ashwin Balan', 'M'], ['Pooja Bhat', 'F'],
  ['Rahim Moideen', 'M'], ['Shreya Ghosh', 'F'], ['Tony Sebastian', 'M'], ['Gayathri Dev', 'F'], ['Yash Malhotra', 'M'],
  ['Hanna Yusuf', 'F'], ['Vivek Shenoy', 'M'], ['Amala Jacob', 'F'], ['Karthik Raman', 'M'], ['Nimisha Vijayan', 'F'],
  ['Shahid Anwar', 'M'], ['Leena Abraham', 'F'], ['Pranav Hegde', 'M'], ['Saranya Gopi', 'F'], ['Alan Philip', 'M'],
  ['Ritu Saxena', 'F'], ['Midhun Lal', 'M'], ['Sana Mirza', 'F'], ['Jishnu Ram', 'M'], ['Veena Pai', 'F'],
];
const TRAINERS = [
  ['Rahul Menon', 'Male', 'Head Trainer', 42000, '05:30 - 13:30'],
  ['Sreya Kurian', 'Female', 'Yoga Instructor', 28000, '06:00 - 11:00'],
  ['Amit Rawat', 'Male', 'Fitness Trainer', 30000, '14:00 - 22:00'],
  ['Nadia Rasheed', 'Female', 'Nutrition Coach', 32000, '10:00 - 18:00'],
  ['Vinod Paulose', 'Male', 'Fitness Trainer', 29000, '06:00 - 14:00'],
  ['Carol Pinto', 'Female', 'Zumba Instructor', 24000, '16:00 - 21:00'],
  ['Dr. Suraj Bhaskar', 'Male', 'Physiotherapist', 38000, '15:00 - 20:00'],
];
const GOALS = ['Build muscle', 'Lose weight', 'General fitness', 'Improve stamina', 'Strength training', 'Recover from injury'];
const BLOOD = ['O+', 'O+', 'B+', 'B+', 'A+', 'A+', 'AB+', 'O-', 'A-'];
const AREAS = ['Kaloor', 'Edappally', 'Kakkanad', 'Vyttila', 'Palarivattom', 'Aluva', 'Thrippunithura'];

const userOf = (name) => name.toLowerCase().replace(/^dr\. /, '').replace(/[^a-z ]/g, '').replace(/ /g, '.');
const stamp = (dayOffset, hm) => {
  const d = fromISO(addDays(today(), dayOffset));
  const [h, m] = hm.split(':').map(Number);
  d.setHours(h, m);
  return new Date(Math.min(d.getTime(), Date.now() - 60000)).toISOString();
};

export function buildSeed() {
  const r = rng(360);
  const int = (a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const code = () => String(int(100000, 999999));
  const T = today();

  const accessTypes = [
    { id: 'general', name: 'General', description: 'The gym floor and a locker.', features: ['Full gym floor', 'Locker'] },
    { id: 'premium', name: 'Premium', description: 'Adds cardio and group classes.', features: ['Full gym floor', 'Locker', 'Cardio zone', 'Group classes'] },
    { id: 'vip', name: 'VIP', description: 'Everything, at any hour.', features: ['Full gym floor', 'Locker', 'Cardio zone', 'Steam and sauna', 'Personal trainer'] },
  ];
  const plan = (n, name, description, duration, durationType, price, accessType, dailyHours, status = 'active') => ({
    id: `p${n}`, code: `PLN-${String(n).padStart(4, '0')}`, name, description, duration, durationType, price, accessType, dailyHours, status,
  });
  const plans = [
    plan(1, 'Monthly', 'Month to month, for a steady routine.', 1, 'months', 1499, 'general', 3),
    plan(2, 'Student Monthly', 'Off-peak floor access with a valid student ID.', 1, 'months', 999, 'general', 2),
    plan(3, 'Quarterly', 'Three months with cardio and group classes.', 3, 'months', 3999, 'premium', 4),
    plan(4, 'Half-Yearly', 'Six months for a full training block.', 6, 'months', 6999, 'premium', 5),
    plan(5, 'Annual VIP', 'A full year, any hour, with a personal trainer.', 1, 'years', 14999, 'vip', 24),
    plan(6, 'Weekend Pass', 'Seven days to try the gym.', 1, 'weeks', 499, 'general', 2, 'draft'),
  ];
  const byId = Object.fromEntries(plans.map((p) => [p.id, p]));

  const members = NAMES.map(([name, gender], i) => {
    const p = byId[i === 0 ? 'p4' : pick(['p1', 'p1', 'p2', 'p3', 'p3', 'p4', 'p4', 'p5'])];
    const join = addDays(T, -int(20, 520));
    const len = daysBetween(join, planEnd(join, p));
    // Most plans are current, some end this week, a few have lapsed.
    const roll = r();
    let left = i === 0 ? 74 : roll < 0.14 ? -int(1, 24) : roll < 0.28 ? int(0, 7) : int(8, Math.max(9, len - 2));
    left = Math.min(left, len - 1);
    let start = addDays(T, left - len);
    if (start < join && left >= 0 && daysBetween(start, T) < 0) start = T;
    const height = gender === 'F' ? int(150, 172) : int(163, 188);
    const weight = Math.round(height * height * (gender === 'F' ? 0.00205 : 0.00222) + int(-6, 14));
    return {
      id: `m${i + 1}`, memberId: `MBR-${String(i + 1).padStart(4, '0')}`, biometricId: code(), name, gender,
      dob: `${int(1974, 2006)}-${String(int(1, 12)).padStart(2, '0')}-${String(int(1, 28)).padStart(2, '0')}`,
      blood: pick(BLOOD), mobile: `+9190000${String(10000 + i * 37)}`, email: `${userOf(name)}@example.com`,
      address: `${pick(AREAS)}, Kochi`, height, weight, goal: pick(GOALS),
      medical: r() < 0.12 ? pick(['Mild asthma', 'Old knee injury', 'Lower back pain']) : '',
      username: userOf(name), mpin: i === 0 ? DEMO.member.mpin : '0000',
      planId: p.id, amountPaid: r() < 0.12 ? Math.round(p.price / 2) : p.price,
      joinDate: join < start ? join : start, startDate: start, endDate: addDays(T, left),
    };
  });

  const trainers = TRAINERS.map(([name, gender, designation, salary, hours], i) => ({
    id: `t${i + 1}`, trainerId: `TRN-${String(i + 1).padStart(4, '0')}`, biometricId: code(), name, gender,
    dob: `${int(1982, 1997)}-0${int(1, 9)}-${int(10, 28)}`, blood: pick(BLOOD), mobile: `+9180000${String(20000 + i * 53)}`,
    email: `${userOf(name)}@example.com`, address: `${pick(AREAS)}, Kochi`, designation, salary, hours,
    working: i === 5 || i === 6 ? 'Part Time' : 'Permanent', joinDate: addDays(T, -int(200, 1400)),
    username: userOf(name), mpin: i === 0 ? DEMO.trainer.mpin : '0000',
  }));

  // Attendance: 120 days, with the early morning and evening rush a real gym has.
  const attendance = [];
  const now = toMin(nowHM());
  let n = 1;
  const habit = members.map((_, i) => ({ rate: i === 0 ? 0.74 : 0.2 + r() * 0.55, morning: i === 0 || r() < 0.48 }));
  const closeOpen = (visits, isToday) =>
    isToday
      ? visits.filter((v) => toMin(v.in) <= now).map((v) => (toMin(v.out) > now ? { in: v.in, out: null } : v))
      : visits;

  for (let back = 119; back >= 0; back--) {
    const date = addDays(T, -back);
    const dow = fromISO(date).getDay();
    const factor = dow === 0 ? 0.45 : dow === 6 ? 0.8 : dow === 1 ? 1.15 : 1;
    members.forEach((m, i) => {
      const { rate, morning } = habit[i];
      if (date < m.joinDate || date > m.endDate || r() > rate * factor) return;
      const peak = r() < 0.84 ? (morning ? 6.6 : 18.4) : 12.5;
      const start = Math.round((peak + (r() + r() + r() - 1.5) * 2) * 60);
      const visits = [{ in: fromMin(start), out: fromMin(Math.min(start + int(45, 115), 1435)) }];
      if (r() < 0.05 && start < 700) visits.push({ in: fromMin(start + 600), out: fromMin(start + 650) });
      const shown = closeOpen(visits, back === 0);
      if (shown.length) attendance.push({ id: `a${n++}`, role: 'member', personId: m.id, date, visits: shown });
    });
    trainers.forEach((t) => {
      if (dow === 0 || date < t.joinDate || r() < 0.07) return;
      const [a, b] = t.hours.split(' - ').map(toMin);
      const shown = closeOpen([{ in: fromMin(a + int(-12, 9)), out: fromMin(b + int(-5, 25)) }], back === 0);
      if (shown.length) attendance.push({ id: `a${n++}`, role: 'trainer', personId: t.id, date, visits: shown });
    });
  }

  const me = members[0];
  Object.assign(me, { height: 176, weight: 76, goal: 'Lose weight', dob: '1998-08-14' });
  const progress = Array.from({ length: 11 }, (_, i) => {
    const weight = Math.round((me.weight + 7.4 - i * 0.74 + (r() - 0.5) * 0.9) * 10) / 10;
    return { id: `g${i + 1}`, memberId: me.id, date: addDays(T, -(10 - i) * 14 - 3), height: me.height, weight };
  });
  me.weight = progress.at(-1).weight;

  const utr = () => String(int(100000, 999999)) + String(int(100000, 999999));
  const pay = (i, mi, planId, day, hm, status, notes = '') => ({
    id: `y${i}`, memberId: members[mi].id, planId, utr: utr(), status, notes, createdAt: stamp(day, hm),
  });
  const payments = [
    pay(1, 3, 'p3', 0, '07:42', 'pending'), pay(2, 7, 'p1', 0, '06:15', 'pending'), pay(3, 14, 'p5', -1, '19:28', 'pending'),
    pay(4, 21, 'p4', -2, '11:05', 'pending'), pay(5, 9, 'p3', -4, '18:10', 'approved'),
    pay(6, 26, 'p1', -6, '09:31', 'rejected', 'The transaction ID does not match the screenshot.'),
    pay(7, 0, 'p4', -108, '08:20', 'approved'),
  ];
  const subscriptions = members.map((m, i) => ({
    id: `s${i + 1}`, memberId: m.id, planId: m.planId, startDate: m.startDate, endDate: m.endDate, amount: m.amountPaid,
  }));
  subscriptions.push(
    { id: 's901', memberId: 'm1', planId: 'p3', startDate: addDays(me.startDate, -93), endDate: addDays(me.startDate, -1), amount: 3999 },
    { id: 's902', memberId: 'm1', planId: 'p1', startDate: addDays(me.startDate, -125), endDate: addDays(me.startDate, -94), amount: 1499 },
  );
  me.joinDate = addDays(me.startDate, -125);

  const announcements = [
    { id: 'n1', title: 'New rowing machines on the cardio floor', content: 'Four rowers are ready to use beside the treadmills. Ask any trainer for a quick form check before your first session.', active: true, createdAt: stamp(-1, '09:00') },
    { id: 'n2', title: 'Sunday hours: 6 am to 8 pm', content: 'The floor opens at 6 am and closes at 8 pm every Sunday. VIP members keep 24/7 access through the side entrance.', active: true, createdAt: stamp(-5, '17:30') },
    { id: 'n3', title: 'Locker maintenance finished', content: 'All lockers in the men’s and women’s changing rooms are open again. Please clear personal locks each evening.', active: false, createdAt: stamp(-16, '12:10') },
  ];
  const fb = (i, role, personId, type, subject, message, resolved, day) => ({
    id: `f${i}`, role, personId, type, subject, message, resolved, createdAt: stamp(day, '18:20'),
  });
  const feedback = [
    fb(1, 'member', 'm5', 'complaint', 'Steam room is not heating', 'It has been lukewarm since Monday evening. Could someone check the unit?', false, -1),
    fb(2, 'member', 'm13', 'suggestion', 'More 20 kg plates near the racks', 'In the evening rush we often wait for a pair of 20s. Two more pairs would help.', false, -2),
    fb(3, 'trainer', 't3', 'suggestion', 'Move the evening HIIT class to 7 pm', 'Most of the class arrives after office hours and misses the warm-up.', false, -4),
    fb(4, 'member', 'm1', 'general', 'Great help from Rahul', 'He fixed my squat form in one session. Thank you.', true, -9),
    fb(5, 'member', 'm18', 'complaint', 'Music too loud in the yoga room', 'The floor speakers carry into the 7 am yoga session.', true, -13),
  ];
  const note = (i, role, personId, title, message, day, read = false) => ({ id: `o${i}`, role, personId, title, message, read, createdAt: stamp(day, '08:05') });
  const notifications = [
    note(1, 'admin', null, '4 payments to review', 'Members have sent renewal payments that need your approval.', 0),
    note(2, 'admin', null, 'New complaint', 'Sneha Varma reported that the steam room is not heating.', -1),
    note(3, 'admin', null, 'Biometric device is online', 'The main entrance reader reconnected after a restart.', -3, true),
    note(4, 'member', 'm1', 'New announcement', 'New rowing machines on the cardio floor.', -1),
    note(5, 'member', 'm1', 'Payment approved', 'Your Half-Yearly plan is active.', -108, true),
    note(6, 'trainer', 't1', 'New announcement', 'New rowing machines on the cardio floor.', -1),
    note(7, 'trainer', 't1', 'Shift reminder', 'You are on the opening shift tomorrow, from 5:30 am.', -2, true),
  ];

  return {
    seededOn: T, seq: 1000, accessTypes, plans, members, trainers, attendance, progress, payments, subscriptions, announcements, feedback, notifications,
    designations: ['Head Trainer', 'Fitness Trainer', 'Yoga Instructor', 'Zumba Instructor', 'Nutrition Coach', 'Physiotherapist'].map((name, i) => ({ id: `d${i + 1}`, name })),
    admin: { id: 'admin', name: 'Gym Admin', username: DEMO.admin.username, mpin: DEMO.admin.mpin, email: 'admin@example.com', mobile: '+919000000001', designation: 'Owner' },
    gym: {
      name: 'GYMX360 Arena', address: '2nd Floor, Marine Drive, Kochi', contact: '+919000000000', altContact: '', email: 'arena@example.com',
      capacity: 60, upi: 'gymx360arena@example', accountName: 'GYMX360 Arena',
      payNote: 'Pay with any UPI app, then enter the transaction ID below.',
      schedule: [
        { id: 1, days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], open: true, start: '05:00', end: '22:00' },
        { id: 2, days: ['Sun'], open: true, start: '06:00', end: '20:00' },
      ],
    },
  };
}
