/** Cards marked data-tilt lean towards the mouse. One listener serves the whole app. */
export function installTilt() {
  if (!matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
  let card, raf = 0, x = 0, y = 0, box;
  const drop = () => {
    card?.style.removeProperty('--rx');
    card?.style.removeProperty('--ry');
    card = null;
  };
  addEventListener('pointermove', (e) => {
    if (document.documentElement.dataset.perf === 'lite') return;
    const over = e.target.closest?.('[data-tilt]');
    if (over !== card) {
      drop();
      card = over;
      box = card?.getBoundingClientRect();
    }
    if (!card) return;
    x = (e.clientX - box.left) / box.width - 0.5;
    y = (e.clientY - box.top) / box.height - 0.5;
    raf ||= requestAnimationFrame(() => {
      raf = 0;
      card?.style.setProperty('--ry', `${(x * 11).toFixed(1)}deg`);
      card?.style.setProperty('--rx', `${(-y * 9).toFixed(1)}deg`);
    });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', drop);
}
