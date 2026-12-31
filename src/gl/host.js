/* The page's side of the 3D engine. Starts it in a worker where the browser can,
   on the page where it can't, and passes on scroll, pointer and size. */

const scenes = new Map();
let post = null, ids = 0;

function heard(m) {
  if (m.type === 'level') {
    document.documentElement.dataset.gl = m.level;
    try { sessionStorage.setItem('gx.gl', m.level); } catch { /* Private mode: measured again next time. */ }
    if (m.level >= 2) document.documentElement.dataset.perf = 'lite';
    return;
  }
  scenes.get(m.id)?.on(m);
}

function start() {
  if (post) return;
  const waiting = [];
  post = (m) => waiting.push([m]);
  const flush = (send) => {
    post = send;
    waiting.forEach(([m]) => send(m));
  };
  const onPage = () => import('./engine.js').then(({ createEngine }) => flush(createEngine(heard)));
  if (HTMLCanvasElement.prototype.transferControlToOffscreen && window.Worker) {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => heard(e.data);
    w.onerror = () => scenes.forEach((s) => s.on({ type: 'fail' }));
    flush((m) => w.postMessage(m, m.canvas ? [m.canvas] : []));
  } else onPage();

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const forced = new URLSearchParams(location.search).get('gl');
  let saved = null;
  try { saved = sessionStorage.getItem('gx.gl'); } catch { /* Fine without it. */ }
  const tellDevice = () => post({ type: 'device', device: { calm: calm.matches, lite: document.documentElement.dataset.perf === 'lite', phone: innerWidth < 800, forced: forced && Number(forced), saved: saved && Number(saved) } });
  tellDevice();
  calm.addEventListener('change', tellDevice);
  document.addEventListener('visibilitychange', () => post({ type: 'asleep', on: document.hidden }));

  // At most one message of each kind per frame.
  let raf = 0, x = 0, y = 0, moved = false;
  const send = () => {
    raf = 0;
    if (moved) post({ type: 'pointer', x: (x / innerWidth) * 2 - 1, y: (y / innerHeight) * 2 - 1 });
    moved = false;
  };
  const queue = () => { raf ||= requestAnimationFrame(send); };
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; moved = true; queue(); }, { passive: true });
}

/** Puts a scene inside `holder`. */
export function addScene(holder, scene, props, on) {
  start();
  const id = ++ids;
  const canvas = document.createElement('canvas');
  holder.prepend(canvas);
  const size = () => ({ w: holder.clientWidth, h: holder.clientHeight, dpr: devicePixelRatio || 1 });
  const s = {
    on,
    set: (next) => post({ type: 'props', id, props: next }),
    show(v) { post({ type: 'seen', id, on: v }); },
    remove() { ro.disconnect(); scenes.delete(id); post({ type: 'remove', id }); canvas.remove(); },
  };
  scenes.set(id, s);
  post({ type: 'add', id, scene, props, box: size(), canvas: window.Worker && canvas.transferControlToOffscreen ? canvas.transferControlToOffscreen() : canvas });
  const ro = new ResizeObserver(() => post({ type: 'box', id, box: size() }));
  ro.observe(holder);
  return s;
}
