import { createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import { Reveal } from '@/components/common/ui.jsx';
import { cx } from '@/utils/format.js';

/** `view`: the stage the pictures go on. `near`: the area the camera is at or heading for. */
export const TourContext = createContext({ view: null, near: 0 });

/** Attributes for one of the gym pictures. */
export const pic = (name, sizes = '(max-width: 900px) and (orientation: portrait) 90svh, 100vw') => ({
  src: `/media/gym/${name}.webp`, srcSet: `/media/gym/${name}-s.webp 960w, /media/gym/${name}.webp 1600w`, sizes, alt: '', decoding: 'async', width: 1600, height: 900,
});

/**
 * One area of the gym: its words scroll with the page, its picture goes on the stage behind them (see tour.js).
 * `spot` is the point of the picture that has to stay in view, from 0 to 1. Children of `on` are placed on the
 * picture itself, in percent, and stay in place at every screen size. Without a `title`, children lay out the words.
 */
export default function Station({ id, n, pics, spot = 0.5, side = 'left', title, text, on, children, className, done }) {
  const { view, near } = useContext(TourContext);
  return (
    <section className={cx('stop', `stop-${side}`, className)} id={id} data-shade={side}>
      {view && createPortal(
        <div className={cx('area', `area-${side}`, className, done && 'is-done')} style={{ '--spot': spot }}>
          <div className="area-frame">
            {/* Pictures load one area ahead of the camera. */}
            {near >= n - 1 && (Array.isArray(pics) ? pics : <img {...pic(pics)} />)}
            {on}
          </div>
        </div>,
        view,
      )}
      <div className="wrap stop-in">
        {title ? (
          <div className="stop-copy">
            <Reveal as="h2" className="display">{title}</Reveal>
            <Reveal as="p" className="stop-text" delay={80}>{text}</Reveal>
            <Reveal delay={160}>{children}</Reveal>
          </div>
        ) : children}
      </div>
    </section>
  );
}
