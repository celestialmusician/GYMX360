/* The film of the camera moves, as a pack of small pictures (made by tools/gym-film/pack.py). A video file is slow to
   jump around in, most of all on phones. Here the pictures around the camera are decoded ahead of time, so showing
   one is only a copy to the canvas. The pack also says how far the view shifts between pictures, which lets draw()
   show positions in between, so the camera moves with every refresh of the screen. */

const JOBS = 3; // pictures decoded at the same time
const REACH = 10; // the furthest a picture may be from the camera and still be used

/** `room`: how many decoded pictures to keep. `onChange` is called when there is something new to show. */
export function createReel(canvas, { room, onChange }) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const ready = new Map(); // number of the picture -> decoded picture
  const busy = new Set();
  let pack = null; // { w, h, full, x, move, from, size, data, got }
  let name = '';
  let stop = null;
  let at = 0;
  let speed = 0; // pictures a second, negative when going back
  let took = 12; // average milliseconds to decode one

  const drop = () => { ready.forEach((b) => b.close()); ready.clear(); };

  /** Pictures arrive in order, so the first moves can be used while the rest is still loading. */
  const load = async (url) => {
    if (url === name) return;
    name = url;
    stop?.abort();
    stop = new AbortController();
    const { signal } = stop;
    pack = null;
    drop();
    try {
      const r = await fetch(url, { signal });
      if (!r.ok) return;
      const reader = r.body.getReader();
      let head = new Uint8Array(0);
      let mine = null;
      for (;;) {
        const { done, value } = await reader.read();
        if (done || signal.aborted) break;
        let part = value;
        if (!mine) {
          const all = new Uint8Array(head.length + part.length);
          all.set(head);
          all.set(part, head.length);
          head = all;
          if (head.length < 4) continue;
          const n = new DataView(head.buffer).getUint32(0, true);
          if (n > 1e6) return; // Not a pack, for example an error page.
          if (head.length < 4 + n) continue;
          const info = JSON.parse(new TextDecoder().decode(head.subarray(4, 4 + n)));
          let sum = 0;
          const from = info.size.map((s) => { sum += s; return sum - s; });
          mine = { ...info, from, data: new Uint8Array(sum), got: 0 };
          pack = mine;
          part = head.subarray(4 + n);
        }
        mine.data.set(part, mine.got);
        mine.got += part.length;
        work();
        onChange();
      }
    } catch { /* Without the film the pictures of the areas do the travelling. */ }
  };

  const has = (i) => Boolean(pack) && i < pack.size.length && pack.from[i] + pack.size[i] <= pack.got;

  /** The pictures to have ready, most urgent first: mostly ahead of the camera, a few behind. */
  const wanted = () => {
    const pace = Math.abs(speed);
    const most = Math.min(60, (700 * JOBS) / took); // as many a second as this device can decode with ease
    let step = 1;
    while (pace / step > most && step < 8) step *= 2;
    const way = speed < 0 ? -1 : 1;
    const mid = Math.floor(at / step) * step + (way < 0 ? step : 0);
    const list = [mid, mid + way * step];
    const every = pace > 4 ? 5 : 2; // one behind for this many ahead
    for (let k = 2, back = 1; list.length < room - 2; k += 1) {
      list.push(mid + way * step * k);
      if (k % every === 0) { list.push(mid - way * step * back); back += 1; }
    }
    return list;
  };

  const work = () => {
    if (!pack || busy.size >= JOBS) return;
    const mine = pack;
    for (const i of wanted()) {
      if (busy.size >= JOBS) return;
      if (i < 0 || ready.has(i) || busy.has(i) || !has(i)) continue;
      busy.add(i);
      const t = performance.now();
      createImageBitmap(new Blob([mine.data.subarray(mine.from[i], mine.from[i] + mine.size[i])], { type: 'image/webp' })).then((b) => {
        busy.delete(i);
        if (pack !== mine) { b.close(); return; }
        took += ((performance.now() - t) - took) * 0.15;
        ready.set(i, b);
        while (ready.size > room) {
          // Lets go of the one furthest away. Behind the camera counts double.
          let far = -1;
          let worst = -1;
          for (const k of ready.keys()) {
            const d = (k - at) * (speed < 0 ? -1 : 1);
            const cost = d < 0 ? -2 * d : d;
            if (cost > worst) { worst = cost; far = k; }
          }
          ready.get(far).close();
          ready.delete(far);
        }
        work();
        onChange();
      }, () => { busy.delete(i); });
    }
  };

  return {
    load,
    /** Is everything from picture `a` up to `b` here? */
    covers: (a, b) => has(a) && has(b),
    /** Where the camera is and how fast it goes, to decode the right pictures in time. */
    aim(i, pace) {
      at = i;
      speed = pace;
      work();
    },
    /**
     * Draws the view at `want`, which may lie between two pictures. `place(i)` gives the left, top and width of the
     * whole frame on the canvas at that point. Returns what was drawn: the nearest it has, or -1 for nothing.
     */
    draw(want, place) {
      if (!pack) return -1;
      let a = -1;
      let b = -1;
      for (const k of ready.keys()) {
        if (k <= want && want - k <= REACH && (a < 0 || k > a)) a = k;
        if (k >= want && k - want <= REACH && (b < 0 || k < b)) b = k;
      }
      if (a < 0 && b < 0) return -1;
      const now = a < 0 ? b : b < 0 ? a : want;
      if (a < 0) a = b;
      if (b < 0) b = a;
      const f = b > a ? (now - a) / (b - a) : 0;
      let mx = 0;
      let my = 0;
      for (let k = a; k < b; k += 1) { mx += pack.move[k][0]; my += pack.move[k][1]; }
      const [x, y, w] = place(now);
      const h = (w * 9) / 16;
      const put = (i, dx, dy) => ctx.drawImage(ready.get(i), x + (pack.x[i] + dx) * w, y + dy * h, (pack.w / pack.full) * w, h);
      const first = () => put(a, f * mx, f * my);
      const second = () => put(b, (f - 1) * mx, (f - 1) * my);
      if (f < 0.01) first();
      else if (f > 0.99) second();
      else {
        // Both are moved to where the camera is and then faded. The second is also underneath, to fill the edge that the first leaves open.
        second();
        first();
        ctx.globalAlpha = Math.min(1, Math.max(0, (f - 0.2) / 0.6));
        second();
        ctx.globalAlpha = 1;
      }
      return now;
    },
    remove() {
      stop?.abort();
      pack = null;
      name = '';
      drop();
    },
  };
}
