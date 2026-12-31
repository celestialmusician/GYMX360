import { lazy, startTransition, Suspense, useEffect, useState } from 'react';
import { ArrowRight, Fingerprint } from 'lucide-react';
import { Badge, Button } from '@/components/common/ui.jsx';
import HeroFilm from '@/components/home/HeroFilm.jsx';
import { useInView } from '@/hooks/useInView.js';
import { cx } from '@/utils/format.js';

/* ---------- Hero ---------- */
const TAPS = [
  ['Diya Krishnan', 'Quarterly plan', 'in'],
  ['Joel Mathew', 'Annual VIP plan', 'in'],
  ['Aisha Basheer', 'Plan ended yesterday', 'stop'],
  ['Arjun Das', 'Half-Yearly plan', 'in'],
];
function Gate() {
  const [ref, seen] = useInView();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (!seen) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % TAPS.length), 2800);
    return () => clearInterval(t);
  }, [seen]);
  const [name, plan, type] = TAPS[i];
  return (
    <div className="gate" ref={ref} aria-hidden="true">
      <span className={cx('gate-scan', type === 'stop' && 'is-stop')} key={i}><Fingerprint size={30} strokeWidth={1.6} /></span>
      <span className="gate-who" key={name}><b>{name}</b><small>{plan}</small></span>
      <Badge tone={type === 'stop' ? 'bad' : 'good'}>{type === 'stop' ? 'Renewal due' : 'Checked in'}</Badge>
    </div>
  );
}

function Hero() {
  return (
    <section className="hero" data-shade="left">
      <div className="wrap hero-in">
        <h1 className="display">
          <span className="line"><span>Your gym,</span></span>{' '}
          <span className="line"><span>full circle.</span></span>
        </h1>
        <p className="hero-text">Fingerprint check-in, memberships, payments and reports in one place, so you can stay on the floor.</p>
        <div className="hero-cta">
          <Button variant="lime" size="lg" to="/login" iconEnd={ArrowRight}>Try the demo</Button>
          <Button variant="onDark" size="lg" href="#features">See what it does</Button>
        </div>
        <Gate />
      </div>
    </section>
  );
}

const load = () => import('@/components/home/HomeStory.jsx');
const HomeStory = lazy(load);
const Areas = lazy(() => load().then((m) => ({ default: m.Areas })));

/* The gym stays on screen (the stage) while the words scroll by. Scrolling walks the camera from the lifter through
   the other areas: see components/home/tour.js. */
export default function Home() {
  // The hero paints on its own first. Everything after it follows, so slow phones aren't held up.
  const [more, setMore] = useState(false);
  const [root, setRoot] = useState(null);
  const [stage, setStage] = useState(null);
  useEffect(() => {
    const t = setTimeout(() => startTransition(() => setMore(true)), 60);
    return () => clearTimeout(t);
  }, []);
  const wait = <div className="home-wait" id="features" />;
  return (
    <>
      <div className="tour" data-theme="dark" ref={setRoot}>
        <div className="tour-stage" ref={setStage}>
          <div className="tour-view">
            <HeroFilm />
          </div>
          <div className="tour-shade" data-shade="left" />
          <div className="tour-shade" data-shade="right" />
          <div className="tour-shade" data-shade="low" />
        </div>
        <Hero />
        {more && root && stage ? <Suspense fallback={wait}><Areas root={root} stage={stage} /></Suspense> : wait}
      </div>
      {more && <Suspense><HomeStory /></Suspense>}
    </>
  );
}
