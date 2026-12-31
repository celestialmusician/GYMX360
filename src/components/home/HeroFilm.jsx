import { useEffect, useRef, useState } from 'react';
import { BicepsFlexed, Dumbbell, Pause, Play } from 'lucide-react';
import { isWeak, matches, PHONE, wantsStill } from './device.js';
import { createPlayer } from './filmPlayer.js';

/* The gym scene behind the headline. All the heavy work (soft shadows, haze, mirror, motion blur)
   was done once in Blender, so a phone only has to play small videos, which its video chip does.
   The visitor can tell him what to do: see filmPlayer.js. */

/** Which files this device gets: a crop for phones, small ones for weak or slow devices, else full size. */
function pickSize() {
  const slow = isWeak();
  if (matches(PHONE)) return slow ? 'phone-s' : 'phone';
  return slow || innerWidth * devicePixelRatio < 1100 ? 'wide-s' : 'wide';
}

function Picture({ name }) {
  return (
    <picture>
      <source media={PHONE} srcSet={`/media/gym/${name}-phone.webp`} />
      <img src={`/media/gym/${name}-wide.webp`} alt="" fetchPriority="high" decoding="async" />
    </picture>
  );
}

const MOVES = [['curl', 'Curl', Dumbbell], ['flex', 'Flex', BicepsFlexed]];
const moveOf = (clip) => (clip === 'flex' || clip === 'down' ? 'flex' : 'curl');

export default function HeroFilm() {
  const box = useRef(null);
  const view = useRef(null);
  const one = useRef(null);
  const two = useRef(null);
  const player = useRef(null);
  const [mode, setMode] = useState('wait'); // wait, film or still
  const [clip, setClip] = useState('walk');
  const [asked, setAsked] = useState(null);
  const [paused, setPaused] = useState(false);

  // The picture paints first, then the film starts.
  useEffect(() => {
    const t = setTimeout(() => setMode(wantsStill() ? 'still' : 'film'), 120);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (mode !== 'film') return undefined;
    player.current = createPlayer([one.current, two.current], pickSize(), { onClip: setClip, onFail: () => setMode('still') });
    return () => { player.current.remove(); player.current = null; };
  }, [mode]);

  // Play only while the hero is on screen, the tab is open and nobody pressed pause.
  useEffect(() => {
    if (mode !== 'film') return undefined;
    const stage = box.current.closest('.tour-stage');
    let seen = true;
    let near = (stage.dataset.at ?? '0') === '0'; // False once the camera has walked away from him.
    const sync = () => (seen && near && !document.hidden && !paused ? player.current?.play() : player.current?.pause());
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.05 });
    io.observe(box.current);
    const walk = (e) => { near = e.detail === 0; sync(); };
    stage.addEventListener('tour', walk);
    document.addEventListener('visibilitychange', sync);
    return () => { io.disconnect(); stage.removeEventListener('tour', walk); document.removeEventListener('visibilitychange', sync); };
  }, [mode, paused]);

  // The room shifts a little with the mouse, as if you moved your head.
  useEffect(() => {
    if (mode !== 'film' || !matches('(hover: hover) and (pointer: fine)')) return undefined;
    let raf = 0, x = 0, y = 0, tx = 0, ty = 0;
    const step = () => {
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      if (view.current && (box.current.closest('.tour-stage').dataset.at ?? '0') === '0') view.current.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(1.03)`;
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.05 ? requestAnimationFrame(step) : 0;
    };
    const move = (e) => {
      if (scrollY > innerHeight) return;
      tx = (0.5 - e.clientX / innerWidth) * 26;
      ty = (0.5 - e.clientY / innerHeight) * 12;
      raf ||= requestAnimationFrame(step);
    };
    addEventListener('pointermove', move, { passive: true });
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [mode]);

  const doing = asked ?? moveOf(clip);
  const ask = (move) => {
    setAsked(move);
    setPaused(false);
    player.current?.ask(move);
  };
  const still = mode === 'still';
  const clipProps = { muted: true, playsInline: true, disablePictureInPicture: true, preload: 'auto', tabIndex: -1 };
  return (
    <div className="film" data-mode={mode} data-clip={clip} ref={box}>
      <div className="film-view" aria-hidden="true" ref={view}>
        <Picture name={still ? (asked ?? 'flex') : 'first'} />
        {mode === 'film' && <><video {...clipProps} ref={one} /><video {...clipProps} ref={two} /></>}
      </div>
      {/* Tapping him does the same as the buttons, which are there for keyboards and screen readers. */}
      {mode !== 'wait' && <div className="film-tap" onClick={() => ask(doing === 'curl' ? 'flex' : 'curl')} aria-hidden="true" />}
      {mode !== 'wait' && (
        <div className="film-moves" role="group" aria-label="Tell him what to do">
          {MOVES.map(([id, text, Icon]) => (
            <button key={id} type="button" aria-pressed={doing === id} onClick={() => ask(id)}>
              <span><Icon size={18} aria-hidden />{text}</span>
            </button>
          ))}
          {!still && (
            <button type="button" className="film-pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play the film' : 'Pause the film'}>
              {paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
