const root = document.documentElement;

/** Marks low-spec devices, so CSS can switch off the few decorative extras. */
export function detectPerf() {
  const n = navigator;
  const lite =
    n.connection?.saveData === true ||
    (n.deviceMemory && n.deviceMemory <= 4) ||
    (n.hardwareConcurrency && n.hardwareConcurrency <= 2);
  root.dataset.perf = lite ? 'lite' : 'full';
  // Specs don't tell the whole story: also time real frames once the page has settled.
  if (!lite) setTimeout(timeFrames, 2500);
}

function timeFrames() {
  if (document.hidden) return;
  const gaps = [];
  let last;
  const tick = (t) => {
    if (last) gaps.push(t - last);
    last = t;
    if (gaps.length < 45) return requestAnimationFrame(tick);
    gaps.sort((a, b) => a - b);
    if (gaps[30] > 28) root.dataset.perf = 'lite';
    return undefined;
  };
  requestAnimationFrame(tick);
}
