import { useEffect, useRef, useState } from 'react';
import { cx } from '@/utils/format.js';

const loadHost = () => import('@/gl/host.js');
const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 500 }) : setTimeout(fn, 80));

/** The same scene as a picture, for devices without a graphics chip. */
export const Still = ({ name }) => <img className={cx('still', name.startsWith('bar') && 'still-floor')} src={`/images/3d/${name}.webp`} alt="" />;

/**
 * A 3D scene (see gl/scenes). `fallback` is shown where 3D is not available, so nothing goes missing.
 * Everything drawn here is decoration: give the same facts in text next to it, or pass `label`.
 * Other props go to the scene, so they must be plain data.
 */
export default function Scene3D({ scene, className, label, fallback = null, onFail, ...data }) {
  const box = useRef(null);
  const stage = useRef(null);
  const latest = useRef();
  latest.current = { data, onFail };
  const [state, setState] = useState('wait');

  useEffect(() => {
    let gone = false, seen = false;
    const on = (m) => {
      const { current: now } = latest;
      if (m.type === 'ready') setState('on');
      if (m.type === 'fail') { setState('flat'); now.onFail?.(); }
    };
    const start = async () => {
      const { addScene } = await loadHost();
      if (gone) return;
      stage.current = addScene(box.current, scene, latest.current.data, on);
      stage.current.show(seen);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      stage.current?.show(seen);
    });
    // Get ready a little before the scene scrolls into view.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); idle(start); } }, { rootMargin: '60% 0px' });
    io.observe(box.current);
    near.observe(box.current);
    return () => {
      gone = true;
      io.disconnect();
      near.disconnect();
      stage.current?.remove();
      stage.current = null;
    };
  }, [scene]);
  const key = JSON.stringify(data);
  useEffect(() => { stage.current?.set(latest.current.data); }, [key]);

  return (
    <div ref={box} className={cx('scene', `is-${state}`, className)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {state === 'flat' && fallback}
    </div>
  );
}
