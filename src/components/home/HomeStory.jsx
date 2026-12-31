import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Button, Reveal } from '@/components/common/ui.jsx';
import { HOME, useAuth } from '@/context/AuthContext.jsx';
import { useInView } from '@/hooks/useInView.js';
import { fmtHour } from '@/utils/date.js';
import { cx } from '@/utils/format.js';
import Circuit from './Circuit.jsx';
import Station, { pic, TourContext } from './Station.jsx';
import { createTour } from './tour.js';
import { isWeak, wantsStill } from './device.js';

/* ---------- The day: the same room in four lights ---------- */
const HOURS = [1, 1, 0, 1, 2, 14, 31, 38, 27, 15, 11, 9, 8, 7, 8, 12, 24, 36, 44, 41, 26, 11, 3, 2];
const PEAK = Math.max(...HOURS);
const DAY = [
  [0, 'Doors locked, still open', 'VIP members let themselves in with a fingerprint. Nobody has to sit at the desk.'],
  [5, 'The morning rush', 'Everyone scans at the gate, and you see who is on the floor as they arrive.'],
  [9, 'Desk work, done quickly', 'Approve last night’s UPI renewals. Each approval extends the plan by itself.'],
  [12, 'The quiet hours', 'Time for reports: compare days, find the slow hours, export any range to a spreadsheet.'],
  [16, 'The evening peak', 'Watch the floor fill live, and get a warning before you pass capacity.'],
  [21, 'Last set', 'Check who is still inside, then export the day’s attendance and lock up.'],
];
/* How strongly each picture shows, by hour. Night is underneath the others. */
const LIGHT = {
  dawn: { 5: 0.6, 6: 1, 7: 1, 8: 1, 9: 1, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1, 16: 1 },
  day: { 8: 0.35, 9: 0.8, 10: 1, 11: 1, 12: 1, 13: 1, 14: 1, 15: 1, 16: 1 },
  dusk: { 16: 0.45, 17: 1, 18: 1, 19: 1, 20: 1, 21: 0.55 },
};
function TheDay() {
  const [ref, seen] = useInView({ threshold: 0.4 });
  const [hour, setHour] = useState(6);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!seen || !auto || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setHour((h) => (h + 1) % 24), 1500);
    return () => clearInterval(t);
  }, [seen, auto]);
  const pick = (h) => { setAuto(false); setHour(h); };
  const [, title, text] = DAY.findLast(([from]) => hour >= from);
  return (
    <Station
      n={5} side="low" spot={0.55} className={cx('day', auto && 'is-auto')}
      pics={[<img key="night" {...pic('room-night')} />, ...Object.entries(LIGHT).map(([name, at]) => <img key={name} {...pic(`room-${name}`)} style={{ opacity: at[hour] ?? 0 }} />)]}
    >
      <div className="day-in" ref={ref}>
        <h2 className="display">Drag through the day.</h2>
        <div className="day-now">
          <p className="day-count"><b className="display num">{HOURS[hour]}</b><span>on the floor at {fmtHour(hour)}</span></p>
          <div className="day-text" key={title}><h3>{title}</h3><p>{text}</p></div>
        </div>
        <div className="day-bars">
          {HOURS.map((n, h) => <i key={h} className={cx(h === hour && 'is-on')} style={{ '--v': Math.max(0.04, n / PEAK) }} />)}
          <input type="range" min="0" max="23" value={hour} aria-label="Hour of the day" aria-valuetext={`${fmtHour(hour)}, ${HOURS[hour]} people`} onChange={(e) => pick(Number(e.target.value))} onPointerDown={() => setAuto(false)} />
        </div>
        <p className="day-scale small" aria-hidden="true"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>11 pm</span></p>
      </div>
    </Station>
  );
}

/* ---------- Roles ---------- */
const ROLES = [
  ['admin', 'Owner', 'room-dusk', '46%', 'Know the floor without standing on it.', ['Who is inside, against your capacity', 'Renewals due this week', 'Payments, plans, trainers and reports']],
  ['trainer', 'Trainer', 'coach', '70%', 'Your shift, your hours, your record.', ['Check-in and check-out history', 'Gym announcements as they’re posted', 'A direct line to the owner']],
  ['member', 'Member', 'grip', '50%', 'Every visit adds weight to the bar.', ['A bar that loads as you train each month', 'Weight and BMI over time', 'Renewals from the phone']],
];
function Roles() {
  const { signIn } = useAuth();
  const nav = useNavigate();
  const [at, setAt] = useState(0);
  const [busy, setBusy] = useState('');
  const enter = async (role) => {
    setBusy(role);
    try {
      const { auth } = await import('@/services/index.js');
      const s = await auth.demo(role);
      signIn(s);
      nav(HOME[s.role]);
    } catch {
      nav('/login');
    }
  };
  return (
    <section className="roles">
      <div className="wrap"><Reveal as="h2" className="display">Whose gym is it today?</Reveal></div>
      <div className="roles-row">
        {ROLES.map(([role, name, img, pos, line, points], i) => (
          <article key={role} className={cx('role', i === at && 'is-open')} onPointerEnter={(e) => e.pointerType === 'mouse' && setAt(i)}>
            <div className="role-pic"><img {...pic(img, '(max-width: 900px) 100vw, 60vw')} style={{ objectPosition: pos }} /></div>
            <div className="role-in">
              <h3 className="display"><button type="button" aria-expanded={i === at} aria-controls={`role-${role}`} onClick={() => setAt(i)}>{name}</button></h3>
              <div className="role-more" id={`role-${role}`} inert={i !== at}>
                <div>
                  <p>{line}</p>
                  <ul>{points.map((p) => <li key={p}>{p}</li>)}</ul>
                  <Button variant="lime" loading={busy === role} disabled={!!busy} onClick={() => enter(role)} iconEnd={ArrowRight}>Open as {name.toLowerCase()}</Button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** Two training partners. The one at the back comes first, so the other overlaps him. */
const PAIR = [['back', { s: 491, l: 900, h: 1265 }], ['front', { s: 480, l: 880, h: 1305 }]];

function Cta() {
  return (
    <section className="cta">
      <div className="wrap">
        <div className="cta-copy">
          <Reveal as="h2" className="display">Go on. Show it off.</Reveal>
          <Reveal as="p" delay={90}>The demo is a full sample gym: members, plans, payments and a busy evening. Nothing to install.</Reveal>
          <Reveal delay={170} className="cta-row"><Button size="lg" className="btn-navy" to="/login" iconEnd={ArrowRight}>Try the demo</Button><Button size="lg" className="btn-navyline" variant="outline" to="/contact">Talk to us</Button></Reveal>
        </div>
        <Reveal className="cta-duo">
          {PAIR.map(([name, w]) => (
            <img key={name} className={`duo-${name}`} src={`/media/gym/duo-${name}.webp`} srcSet={`/media/gym/duo-${name}-s.webp ${w.s}w, /media/gym/duo-${name}.webp ${w.l}w`} sizes="(max-width: 900px) and (orientation: portrait) 54vw, min(33vw, 480px)" alt="" width={w.l} height={w.h} loading="lazy" decoding="async" />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/** The areas behind the hero, and the camera that walks between them. `stage` and `root` are elements of the page. */
export function Areas({ root, stage }) {
  const view = stage.querySelector('.tour-view');
  const [near, setNear] = useState(1);
  const at = useMemo(() => ({ view, near }), [view, near]);
  useEffect(() => createTour({
    root, stage, view,
    views: [...view.querySelectorAll('.film-view, .area')], stops: [...root.querySelectorAll('.hero, .stop')], shades: [...stage.querySelectorAll('.tour-shade')],
    still: wantsStill(), light: isWeak(),
    onAt: (i) => {
      setNear((n) => Math.max(n, i));
      stage.dispatchEvent(new CustomEvent('tour', { detail: i }));
    },
  }), [root, stage, view]);
  return <TourContext value={at}><Circuit /><TheDay /></TourContext>;
}

/** Everything after the walk. */
export default function HomeStory() {
  return <div className="story" data-theme="dark"><Roles /><Cta /></div>;
}
