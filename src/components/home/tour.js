/* The walk through the gym. The stage stays on screen while the page scrolls, and scrolling moves the camera
   from one area to the next. Between areas it draws the film of the camera moves (reel.js) at the point that belongs
   to the scroll position. At an area it shows that area's sharp picture, which is the same view as the film there.

   If the film has not loaded yet or is missing, the pictures zoom and fade into each other instead. With reduced
   motion they change without movement and no film is loaded. */

import { createReel } from './reel.js';

const FRAMES = 72; // pictures of the film for each leg
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/**
 * `views`: the element of each area on the stage, the hero film first. `stops`: the words of each area, the hero first.
 * `onAt(i)` is told which area the camera is at or heading for.
 */
export function createTour({ root, stage, view, views, stops, shades, still, light, onAt }) {
  const cam = document.createElement('canvas');
  cam.className = 'tour-cam';
  cam.setAttribute('aria-hidden', 'true');
  view.prepend(cam);
  const reel = createReel(cam, { room: light ? 18 : 24, onChange: () => { if (moving) wake(); } });
  let legs = [];
  let frames = []; // where the picture of each area sits on the stage: x, y, scale
  let middle = [0, 0];
  let high = 1;
  let phone = false;
  let now = scrollY;
  let raf = 0;
  let last = 0;
  let leg = -1;
  let film = false; // Does the film do this leg? Decided when the camera sets off, never halfway.
  let moving = false;
  let speed = 0;
  let slip = 0; // The film rests on a whole picture, up to half a picture from where the scroll position is.
  let sharp = 1; // canvas pixels for each pixel of the page
  let near = -1;
  let before = 0;
  let loading = false;
  let wide = 1;
  let gone = false;

  const measure = () => {
    const top = root.getBoundingClientRect().top + scrollY;
    high = stage.clientHeight; // Unlike the window it keeps its height when the address bar of a phone slides away.
    phone = getComputedStyle(stage).getPropertyValue('--phone').trim() === '1';
    const at = stops.map((s) => [s.getBoundingClientRect().top + scrollY - top, s.offsetHeight]);
    legs = at.slice(1).map(([y], i) => {
      const [y0, h] = at[i];
      return [top + y0 + (phone ? Math.max(0.22 * high, h - 0.85 * high) : Math.max(0.18 * high, h - 0.84 * high)), top + y - 0.05 * high];
    });
    const W = view.clientWidth;
    const H = view.clientHeight;
    const w = Math.max(W, (H * 16) / 9);
    const h = (w * 9) / 16;
    wide = w;
    middle = [(W - w) / 2, (H - h) / 2];
    frames = views.map((v, i) => {
      if (i) { const f = v.querySelector('.area-frame'); return [f.offsetLeft, f.offsetTop, 1]; }
      if (!phone) return [0.72 * (W - w), 0.55 * (H - h), 1];
      const k = Math.max(W / 720, H / 832); // The hero has its own crop on phones: 720 by 832, taken 820 from the left.
      return [0.5 * (W - 720 * k) - 820 * k, 0.6 * (H - 832 * k), (900 * k) / h];
    });
    // Phones only show the middle of the film and get a pack without the sides.
    if (loading) reel.load(pack(W, H));
    sharp = Math.min(devicePixelRatio, (phone ? 560 : small(W, H) ? 480 : 720) / h);
    const [cw, ch] = [Math.round(W * sharp), Math.round(H * sharp)];
    if (cam.width !== cw || cam.height !== ch) { cam.width = cw; cam.height = ch; }
    wake();
  };
  const pack = (W, H) => `/media/gym/travel${phone && W / H < 1.27 ? '-phone' : small(W, H) ? '-s' : ''}.pack`;
  /** Weak devices, narrow windows and phones on their side. */
  const small = (W, H) => light || H <= 500 || W * devicePixelRatio < 1100;

  /** Scroll position to leg and progress. Resting at area i is leg i, progress 0. */
  const place = (y) => {
    for (let i = 0; i < legs.length; i += 1) {
      const [a, b] = legs[i];
      if (y <= a) return [i, 0];
      if (y < b) return [i, (y - a) / (b - a)];
    }
    return [legs.length, 0];
  };

  const set = (el, opacity, move = '') => {
    const o = opacity < 0.004 ? 0 : opacity > 0.996 ? 1 : opacity;
    if (el.tourO !== o) {
      el.tourO = o;
      el.style.opacity = o;
      el.style.visibility = o ? 'visible' : 'hidden';
      el.toggleAttribute('data-here', o === 1); // Not a class: React writes those.
    }
    if (el.tourM !== move) { el.tourM = move; el.style.transform = move; }
  };

  /** Where the whole film frame goes on the canvas: from the crop of one area to that of the next. */
  const crop = (g) => {
    const i = Math.min(frames.length - 2, Math.floor(g / FRAMES));
    const p = clamp((g - i * FRAMES) / (FRAMES - 1));
    const [a, b] = [frames[i], frames[i + 1]];
    const e = ease(p);
    const half = ease(1 - Math.abs(2 * p - 1)); // The sign halfway is in the middle of the film, so the crop goes there.
    const to = (k, m) => mix(mix(a[k], b[k], e), m, half);
    return [to(0, middle[0]) * sharp, to(1, middle[1]) * sharp, to(2, 1) * wide * sharp];
  };

  const draw = (from, t) => {
    let i = from;
    let p = t;
    if (from !== leg || t === 0) { leg = from; film = reel.covers(from * FRAMES, from * FRAMES + FRAMES - 1); }
    moving = t > 0;
    if (film && moving) {
      const g = reel.draw(from * FRAMES + clamp(t * (FRAMES - 1) + slip, 0, FRAMES - 1), crop);
      cam.tourAt = g;
      // The pictures follow what was drawn, so they never disagree. With nothing to draw the nearest area is shown.
      if (g < 0) { i = from + (t > 0.5 ? 1 : 0); p = 0; } else p = clamp((g - from * FRAMES) / (FRAMES - 1));
    }
    for (let k = 0; k < views.length; k += 1) {
      let o = 0;
      let move = '';
      if (film || !p) {
        if (k === i) o = 1 - clamp(p / (k ? 0.05 : 0.09));
        else if (k === i + 1) o = clamp((p - 0.95) / 0.05);
      } else if (k === i) {
        o = p < (still ? 0.55 : 0.66) ? 1 : 0; // Stays solid until the next picture covers it.
        if (!still) move = `scale(${(1 + 0.4 * p * p).toFixed(4)})`;
      } else if (k === i + 1) {
        o = still ? Number(p >= 0.55) : ease((p - 0.35) / 0.3);
        if (!still) move = `scale(${(1 + 0.25 * (1 - p) ** 2).toFixed(4)})`;
      }
      set(views[k], o, move);
    }
    const rolling = film && p > 0 && p < 1;
    if (cam.tourOn !== rolling) { cam.tourOn = rolling; cam.style.visibility = rolling ? 'visible' : 'hidden'; }
    if (!phone) shade(i, p);
    const here = p === 0 ? String(i) : 'walk';
    if (stage.dataset.at !== here) stage.dataset.at = here;
    const n = i + (p > 0.02 ? 1 : 0);
    if (n !== near) { near = n; onAt(n); }
  };

  /** Darker behind the words, wherever they are. Clear while walking. Phones have the words below the picture. */
  const shade = (i, p) => {
    const dark = { left: 0, right: 0, low: 0 };
    dark[stops[i].dataset.shade] = 1 - ease(p / 0.42);
    if (stops[i + 1]) dark[stops[i + 1].dataset.shade] = Math.max(dark[stops[i + 1].dataset.shade], ease((p - 0.6) / 0.4));
    for (const s of shades) {
      const o = dark[s.dataset.shade].toFixed(2);
      if (s.tourO !== o) { s.tourO = o; s.style.opacity = o; }
    }
  };

  const tick = (time) => {
    raf = 0;
    const dt = Math.min(64, time - last || 16);
    last = time;
    const goal = scrollY;
    const far = Math.abs(goal - now);
    // The camera has some weight: it catches up with the scroll instead of jumping with every notch of the wheel.
    now = still || far < 0.4 || far > high * 3 ? goal : now + (goal - now) * (1 - Math.exp(-dt / 85));
    const [i, t] = place(now);
    const g = i * FRAMES + t * (FRAMES - 1);
    const idle = now === goal;
    // Between two pictures the view is a blend, so once the scrolling ends it glides to a whole one.
    const rest = idle && t > 0 ? Math.round(g) - g : 0;
    slip = Math.abs(rest - slip) < 0.004 ? rest : slip + (rest - slip) * (1 - Math.exp(-dt / 70));
    speed = idle ? 0 : speed + ((g - before) * (1000 / dt) - speed) * 0.4;
    before = g;
    if (!still) reel.aim(g, speed);
    draw(i, t);
    if (!idle || slip !== rest) wake();
  };
  const wake = () => { if (!raf && !gone) { raf = requestAnimationFrame(tick); } };
  const onScroll = () => { if (!raf) last = performance.now(); wake(); };

  const ro = new ResizeObserver(measure);
  [root, view].forEach((e) => ro.observe(e));
  addEventListener('scroll', onScroll, { passive: true });
  // The hero film goes first.
  const timer = still ? 0 : setTimeout(() => { loading = true; measure(); }, 900);
  measure();
  return () => {
    gone = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    ro.disconnect();
    removeEventListener('scroll', onScroll);
    reel.remove();
    cam.remove();
  };
}
