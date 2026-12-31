let locks = 0;
/** Stops the page behind a dialog from scrolling, without the content jumping sideways. Returns the unlock. */
export function lockScroll() {
  const root = document.documentElement;
  if (locks++ === 0) {
    root.style.paddingRight = `${innerWidth - root.clientWidth}px`;
    root.style.overflow = 'hidden';
  }
  return () => {
    if (--locks > 0) return;
    root.style.paddingRight = '';
    root.style.overflow = '';
  };
}
