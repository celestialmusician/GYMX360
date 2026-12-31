import fontUrl from '@/assets/fonts/archivo-display-italic.woff2?url';
import { createStage, device, setAsleep, setPointer } from './stage.js';

/** Scenes are separate downloads, fetched the first time one is shown. */
const SCENES = {
  still: () => import('./scenes/still.js'),
  mark: () => import('./scenes/mark.js'),
  bar: () => import('./scenes/bar.js'),
  floor: () => import('./scenes/floor.js'),
};

/** The lettering on the plates uses the site's display font. */
let font;
const loadFont = () => (font ??= (async () => {
  try {
    const f = new FontFace('Archivo Display', `url(${new URL(fontUrl, globalThis.location.href)})`, { weight: '600 900' });
    await f.load();
    (globalThis.document?.fonts ?? globalThis.fonts).add(f);
  } catch { /* The plates fall back to Arial Black. */ }
})());

/**
 * Runs scenes from messages, so it works the same in a worker and on the page.
 * `tell` sends messages back: ready, fail and level.
 */
export function createEngine(tell) {
  const live = new Map();
  device.tell = tell;
  const add = async ({ id, scene, canvas, props, box }) => {
    const entry = { props, box, seen: false };
    live.set(id, entry);
    try {
      const [{ default: build }] = await Promise.all([SCENES[scene](), loadFont()]);
      if (!live.has(id)) return;
      const s = createStage(canvas, build, entry.props, entry.box);
      if (!s) return tell({ type: 'fail', id });
      entry.stage = s;
      s.tell = (m) => tell({ ...m, id });
      s.failed = () => tell({ type: 'fail', id });
      s.show(entry.seen);
      tell({ type: 'ready', id });
    } catch (e) {
      console.error(e);
      tell({ type: 'fail', id });
    }
  };
  return (m) => {
    if (m.type === 'device') return Object.assign(device, m.device);
    if (m.type === 'pointer') return setPointer(m.x, m.y);
    if (m.type === 'asleep') return setAsleep(m.on);
    if (m.type === 'add') return add(m);
    const e = live.get(m.id);
    if (!e) return undefined;
    if (m.type === 'props') { Object.assign(e.props, m.props); e.stage?.set(m.props); }
    if (m.type === 'box') { e.box = m.box; e.stage?.fit(m.box); }
    if (m.type === 'seen') { e.seen = m.on; e.stage?.show(m.on); }
    if (m.type === 'remove') { live.delete(m.id); e.stage?.dispose(); }
    return undefined;
  };
}
