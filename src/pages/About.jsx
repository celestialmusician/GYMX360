import { ArrowRight, DoorOpen, HandCoins, Smartphone } from 'lucide-react';
import Scene3D, { Still } from '@/components/common/Scene3D.jsx';
import { Button, Reveal } from '@/components/common/ui.jsx';

const BELIEFS = [
  [DoorOpen, 'The door should know', 'A front desk shouldn’t have to remember whose plan ended on Tuesday. The gate checks, every time, for everyone.'],
  [HandCoins, 'Payments leave a trail', 'Each renewal carries a transaction ID, a decision and a date. Nobody argues over what was paid.'],
  [Smartphone, 'It has to work on any phone', 'Trainers and members use the phone they already own. Screens stay light, so older devices keep up.'],
];

export default function About() {
  return (
    <>
      <section className="band" data-theme="dark">
        <div className="wrap band-in">
          <h1 className="display">Built around the way a gym runs.</h1>
          <Scene3D scene="mark" label="GX360" className="band-scene" fallback={<Still name="mark" />} />
        </div>
      </section>
      <section className="wrap about-lead">
        <Reveal as="p" className="lead">A gym day goes in a circle. Doors open, people train, plans run out, payments come in, doors close. GYMX360 keeps that whole loop in one place.</Reveal>
        <Reveal as="p" delay={80} className="muted">It replaces the attendance register, the renewal notebook and the spreadsheet on the office computer. Owners see the full picture, trainers see their shifts, and members see their own progress.</Reveal>
      </section>
      <section className="wrap beliefs">
        {BELIEFS.map(([Icon, title, text], i) => (
          <Reveal key={title} as="article" delay={i * 80}><Icon size={30} strokeWidth={1.7} aria-hidden /><h2 className="display">{title}</h2><p>{text}</p></Reveal>
        ))}
      </section>
      <section className="wrap about-end">
        <h2 className="display">See it with real-looking data.</h2>
        <Button size="lg" to="/login" iconEnd={ArrowRight}>Try the demo</Button>
      </section>
    </>
  );
}
