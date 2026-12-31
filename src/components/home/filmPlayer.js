/* Plays the gym film. It is cut into short clips that begin and end in one of two poses, so they join
   without a visible cut and can follow each other in whatever order the visitor asks for:

     walk: walks in and picks up both dumbbells   -> weights in hand
     curl: two curls, may be left after the first -> weights in hand
     down: puts the pair back on the rack         -> hands free
     flex: a double biceps pose                   -> hands free
     up:   picks the pair up again                -> weights in hand

   Two video elements take turns: one plays while the other has the next clip ready. */

const DIR = '/media/gym';
const REP = 2.25; // Seconds per curl. The pose after the first curl is the same as at the end of the clip.
const FREE = { down: true, flex: true };
const RUSH = { curl: 1.6, flex: 2, down: 1.25, up: 1.25 }; // He hurries when asked for something else.

/** The clip that follows `clip`. `want` is the move the visitor picked, or null while he follows his own routine. */
export function nextClip(clip, want, sets) {
  if (FREE[clip]) return (want ? want === 'flex' : clip === 'down') ? 'flex' : 'up';
  return (want ? want === 'flex' : sets >= 2) ? 'down' : 'curl';
}

export function createPlayer([a, b], size, { onClip, onFail }) {
  const files = new Map(); // clip -> address of the downloaded file
  let on = a;
  let off = b;
  let clip = 'walk';
  let want = null;
  let sets = 0;
  let halfway = false;
  let running = false;
  let swapping = false;
  let gone = false;
  let raf = 0;

  const url = (name) => files.get(name) ?? `${DIR}/${name}-${size}.mp4`;
  const fetchAll = async () => {
    for (const name of ['curl', 'down', 'flex', 'up']) {
      if (gone) return;
      try {
        const r = await fetch(`${DIR}/${name}-${size}.mp4`);
        if (r.ok && !gone) files.set(name, URL.createObjectURL(await r.blob()));
      } catch { /* The video element will ask for it again when it is needed. */ }
    }
    ready();
  };
  /** Puts the next clip in the spare element. */
  const ready = () => {
    if (gone || swapping) return;
    const name = nextClip(clip, want, clip === 'curl' ? sets + 1 : sets);
    const src = url(name);
    if (off.dataset.clip === name && off.src) return;
    off.dataset.clip = name;
    off.src = src;
    off.load();
  };
  const hurry = () => { on.playbackRate = (want && clip !== want && RUSH[clip]) || 1; };

  const swap = () => {
    if (swapping || gone) return;
    ready();
    swapping = true;
    const next = off;
    const last = on;
    const show = () => {
      if (gone) return;
      next.style.zIndex = 1;
      last.style.zIndex = 0;
      next.style.opacity = 1;
      last.pause();
      if (clip === 'curl') sets += 1;
      clip = next.dataset.clip;
      if (clip === 'flex') sets = 0;
      halfway = false;
      [on, off] = [next, last];
      swapping = false;
      off.dataset.clip = '';
      if (!running) on.pause();
      onClip(clip);
      hurry();
      ready();
    };
    next.play().then(() => (next.requestVideoFrameCallback ? next.requestVideoFrameCallback(show) : requestAnimationFrame(show)), (e) => {
      swapping = false;
      if (e.name !== 'AbortError') onFail();
    });
  };

  /** Watches for the end of a clip, or the middle of the curls if he is wanted elsewhere. */
  const watch = () => {
    raf = requestAnimationFrame(watch);
    if (swapping) return;
    if (clip === 'curl' && !halfway && on.currentTime >= REP) {
      halfway = true;
      if (want === 'flex') return swap();
    }
    if (on.ended) swap();
    return undefined;
  };

  /** A device that can't keep up with the walk gets the small files from here on. */
  const check = () => {
    if (on.currentTime < 2.4) return;
    a.removeEventListener('timeupdate', check);
    const q = a.getVideoPlaybackQuality?.();
    if (q && q.totalVideoFrames > 40 && q.droppedVideoFrames / q.totalVideoFrames > 0.25 && !size.endsWith('-s')) size += '-s';
    fetchAll();
  };

  a.addEventListener('timeupdate', check);
  a.addEventListener('error', () => { if (!gone) onFail(); });
  a.addEventListener('playing', () => { a.style.opacity = 1; onClip(clip); }, { once: true });
  a.src = url('walk');

  return {
    play() {
      if (running || gone) return;
      running = true;
      if (!on.ended) on.play().catch((e) => { if (e.name === 'NotAllowedError') onFail(); });
      raf = requestAnimationFrame(watch);
    },
    pause() {
      running = false;
      cancelAnimationFrame(raf);
      on.pause();
    },
    /** move: 'curl' or 'flex' */
    ask(move) {
      want = move;
      hurry();
      ready();
    },
    remove() {
      gone = true;
      cancelAnimationFrame(raf);
      for (const v of [a, b]) { v.pause(); v.removeAttribute('src'); v.load(); }
      files.forEach((f) => URL.revokeObjectURL(f));
    },
  };
}
