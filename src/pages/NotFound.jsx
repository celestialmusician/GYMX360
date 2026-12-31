import { Plate } from '@/components/brand/Plate.jsx';
import Scene3D from '@/components/common/Scene3D.jsx';
import { Button } from '@/components/common/ui.jsx';

export default function NotFound() {
  return (
    <section className="lost" data-theme="dark">
      <h1 className="lost-num display" aria-label="Page not found"><span aria-hidden="true">4</span><Scene3D scene="still" set="zero" className="lost-plate" fallback={<Plate weight="0" />} /><span aria-hidden="true">4</span></h1>
      <p>This page isn’t on the rack. It may have moved, or the link has a typo.</p>
      <Button variant="lime" size="lg" to="/">Back to home</Button>
    </section>
  );
}
