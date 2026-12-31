import { useEffect, useRef, useState } from 'react';
import { Check, Fingerprint, RotateCcw } from 'lucide-react';
import { cx } from '@/utils/format.js';
import Station from './Station.jsx';

/* Four jobs GYMX360 takes over, each one shown by letting the visitor do it. All sample data. */

/* ---------- Check in ---------- */
const PEOPLE = [
  ['Diya Krishnan', 'Quarterly plan', true],
  ['Aisha Basheer', 'Plan ended yesterday', false],
  ['Joel Mathew', 'Annual VIP plan', true],
  ['Arjun Das', 'Half-Yearly plan', true],
];
const HOLD = 850;
function Scan() {
  const [state, setState] = useState('idle'); // idle, hold, in, stop
  const [at, setAt] = useState(-1);
  const [inside, setInside] = useState(37);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    if (state === 'hold') return;
    setState('hold');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const n = (at + 1) % PEOPLE.length;
      setAt(n);
      setState(PEOPLE[n][2] ? 'in' : 'stop');
      if (PEOPLE[n][2]) setInside((c) => (c >= 60 ? 37 : c + 1));
    }, HOLD);
  };
  const stop = () => {
    if (state !== 'hold') return;
    clearTimeout(timer.current);
    setState('idle');
  };
  const [name, plan, ok] = PEOPLE[Math.max(0, at)];
  const shown = state === 'in' || state === 'stop';
  return (
    <Station
      id="features" n={1} pics="scanner" spot={0.734} className={`scan is-${state}`} done={at >= 0}
      title="Hold your finger here." text="Members scan and walk in. Entry, exit and time on the floor are logged on their own. If a plan has ended, the gate stays shut and you see why."
      on={(
        <button type="button" className="scan-pad" style={{ '--hold': `${HOLD}ms` }} tabIndex={-1} aria-hidden="true"
          onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={(e) => e.preventDefault()}>
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" pathLength="100" /></svg>
          <Fingerprint strokeWidth={1.1} aria-hidden="true" />
        </button>
      )}
    >
      <div className="chip-card scan-card" aria-live="polite">
        {shown ? (
          <div className="scan-who" key={at}>
            <b>{name}</b><span>{plan}</span>
            <strong className={ok ? 'is-good' : 'is-bad'}>{ok ? 'Checked in. Gate open.' : 'Renewal due. Gate stays shut.'}</strong>
          </div>
        ) : <p>{state === 'hold' ? 'Reading…' : 'Press and hold the glowing ring.'}</p>}
        {/* The ring is part of the picture. This does the same for keyboards and screen readers. */}
        <button type="button" className="scan-alt" onClick={start}>Scan from here instead</button>
        <p className="scan-count"><b className="num display" key={inside}>{inside}</b> of 60 inside</p>
      </div>
    </Station>
  );
}

/* ---------- Sign up ---------- */
const STEPS = [
  ['Details', [['Name', 'Sana Iqbal'], ['Phone', '+91 00000 00000']]],
  ['Health', [['Weight', '64 kg'], ['Goal', 'Build strength']]],
  ['Plan', [['Plan', 'Quarterly'], ['Locker', '26']]],
];
function SignUp() {
  const [step, setStep] = useState(0);
  const done = step >= STEPS.length;
  return (
    <Station
      n={2} pics="lockers" spot={0.735} className="join" done={done}
      title={<>Three taps.<br />New member.</>} text="Details, health and plan go in once. Goals, visits and renewals then live on one profile, for you and for them."
      on={<><span className="join-shade" aria-hidden="true" /><span className="join-tag" aria-hidden="true">Sana’s locker</span></>}
    >
      <div className="chip-card join-card" aria-live="polite">
        <ol>
          {STEPS.map(([name, rows], i) => (
            <li key={name} className={cx(i < step && 'is-on')}>
              <b>{i < step && <Check size={16} strokeWidth={3} aria-label="Done:" />}{name}</b>
              <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{i < step ? v : ''}</dd></div>)}</dl>
            </li>
          ))}
        </ol>
        <button type="button" className="stop-btn" onClick={() => setStep(done ? 0 : step + 1)}>
          {done ? <><RotateCcw size={17} aria-hidden /> Register someone else</> : `Fill in ${STEPS[step][0].toLowerCase()}`}
        </button>
      </div>
    </Station>
  );
}

/* ---------- Payments ---------- */
const BILLS = [['Joel Mathew', '₹3,999', 'Quarterly', '29 Dec', '29 Mar'], ['Diya Krishnan', '₹1,499', 'Monthly', '31 Dec', '31 Jan'], ['Arjun Das', '₹6,999', 'Half-Yearly', '2 Jan', '2 Jul']];
function Pay() {
  const [at, setAt] = useState(0);
  const [roll, setRoll] = useState(0);
  const [free, setFree] = useState(false); // let go: the plate rolls back on its own
  const [who, amount, plan, from, to] = BILLS[at];
  const done = roll >= 97;
  const release = () => { if (!done) { setFree(true); setRoll(0); } };
  // Dragging moves it one percent at a time. Keys take bigger steps, and Enter approves at once.
  const keys = (e) => {
    const to = { ArrowRight: roll + 20, ArrowUp: roll + 20, ArrowLeft: roll - 20, ArrowDown: roll - 20, Enter: 100, ' ': 100 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setFree(true);
    setRoll(Math.min(100, Math.max(0, to)));
  };
  const next = () => { setFree(true); setRoll(0); setAt((at + 1) % BILLS.length); };
  return (
    <Station
      n={3} pics="rack" spot={0.3} side="right" className="pay" done={done}
      title="Roll it to get paid." text="A member pays by UPI and sends the transaction ID. You approve it once, and the plan extends itself."
    >
      <div className="chip-card pay-card">
        <p className="pay-who"><b>{who}</b><span>{plan} plan</span><strong className="display num">{amount}</strong></p>
        <div className={cx('pay-rail', free && 'is-free', done && 'is-done')} style={{ '--roll': roll / 100 }}>
          <span className="pay-hint" aria-hidden="true">Roll to approve</span>
          <span className="pay-track" aria-hidden="true"><img className="pay-disc" src="/media/gym/disc.webp" alt="" width="256" height="256" loading="lazy" /></span>
          <input
            type="range" min="0" max="100" step="1" value={done ? 100 : roll} disabled={done} aria-label={`Approve ${amount} from ${who}`} aria-valuetext={done ? 'Approved' : `${roll}%`}
            onChange={(e) => { setFree(false); setRoll(Number(e.target.value)); }} onPointerUp={release} onPointerCancel={release} onTouchEnd={release} onKeyDown={keys}
          />
        </div>
        <p className="pay-date" aria-live="polite">Plan runs to <b key={done ? to : from}>{done ? to : from}</b>{done && <button type="button" onClick={next}>Next payment</button>}</p>
      </div>
    </Station>
  );
}

/* ---------- Trainers ---------- */
const OPEN = [5.5, 22];
const CREW = [['Rahul Menon', 'Head Trainer', 5.5, 13.5], ['Nadia Rasheed', 'Nutrition Coach', 10, 18], ['Amit Rawat', 'Fitness Trainer', 14, 22]];
const spot = (h) => (h - OPEN[0]) / (OPEN[1] - OPEN[0]);
function Shifts() {
  const [on, setOn] = useState([true, false, false]);
  let covered = 0;
  for (let h = OPEN[0]; h < OPEN[1]; h += 0.5) if (CREW.some(([, , a, b], i) => on[i] && h >= a && h < b)) covered += 0.5;
  const all = covered === OPEN[1] - OPEN[0];
  return (
    <Station
      n={4} pics="coach" spot={0.68} className="crew" done={all}
      title="Leave no hour empty." text="Trainers check in the same way members do, so shifts, hours and salaries stay in order without a register."
    >
      <div className="chip-card crew-card">
        <ul>
          {CREW.map(([name, job, a, b], i) => (
            <li key={name}>
              <button type="button" aria-pressed={on[i]} onClick={() => setOn(on.map((v, k) => (k === i ? !v : v)))}>
                <span className="crew-who"><b>{name}</b><small>{job}</small></span>
                <span className="crew-line" aria-hidden="true"><i style={{ left: `${spot(a) * 100}%`, width: `${(spot(b) - spot(a)) * 100}%` }} /></span>
              </button>
            </li>
          ))}
        </ul>
        <p className={cx('crew-sum', all && 'is-all')} aria-live="polite">{all ? 'Someone is on the floor from 5:30 am to 10 pm.' : <><b className="num">{covered}</b> of {OPEN[1] - OPEN[0]} opening hours covered. Tap a trainer to put them on.</>}</p>
      </div>
    </Station>
  );
}

export default function Circuit() {
  return <><Scan /><SignUp /><Pay /><Shifts /></>;
}
