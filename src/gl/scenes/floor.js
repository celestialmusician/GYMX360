import { clamp, damp, ease, easeOut, lerp, lookAt, mul, orbit, perspective } from '../math.js';
import { colour, material } from '../stage.js';
import { kit } from '../models.js';

/* The gym floor from above, with one figure for each person inside right now.
   All boxes are one draw call, and so are all people, so a full gym costs the same as an empty one. */
const FOV = 0.42;
const C = Object.fromEntries(Object.entries({
  slab: '#1a2b70', tile: '#0c1746', mat: '#1a48bd', line: '#a5d42f', frame: '#24357f', pad: '#0a1338', steel: '#aebbe0', screen: '#7fb0ff', green: '#07804f', white: '#e6ecfb', lime: '#a5d42f', blue: '#2f74f5',
}).map(([k, v]) => [k, colour(v)]));

const boxes = [], discs = [], shade = [], spots = [];
const b = (x, y, z, w, h, d, c, turn = 0) => boxes.push([x, y, z, turn, w, h, d, 0, ...C[c], 1]);
const disc = (x, y, z, w, r, c) => discs.push([x, y, z, 0, w, r, r, 0, ...C[c], 1]);
const under = (x, z, w, d, a = 0.55) => shade.push([x, 0.012, z, 0, w, d, a, 0.6]);
const person = (x, z, turn = 0) => spots.push([x, z, turn]);

function furnish() {
  if (boxes.length) return;
  b(0, -0.4, 0, 12.4, 0.4, 7.8, 'slab');
  b(-0.2, -0.38, -1.7, 11.2, 0.385, 3.5, 'tile');
  b(3.9, -0.38, 2.05, 3.7, 0.39, 2.9, 'mat');
  b(3.9, -0.38, 0.52, 3.7, 0.4, 0.06, 'line');
  // Treadmills along the back wall
  for (let k = 0; k < 5; k++) {
    const x = -5 + k * 1.05;
    b(x, 0, -2.6, 0.62, 0.14, 1.5, 'frame'); b(x, 0.13, -2.55, 0.46, 0.03, 1.3, 'pad');
    b(x - 0.29, 0.1, -3.12, 0.07, 0.95, 0.07, 'steel'); b(x + 0.29, 0.1, -3.12, 0.07, 0.95, 0.07, 'steel');
    b(x, 0.98, -3.12, 0.66, 0.26, 0.1, 'screen');
    under(x, -2.6, 0.62, 1); person(x, -2.45, Math.PI);
  }
  // Squat racks with loaded bars
  for (let k = 0; k < 3; k++) {
    const x = 1.15 + k * 1.95;
    for (const s of [-1, 1]) { b(x + s * 0.5, 0, -3.1, 0.11, 1.75, 0.11, 'frame'); b(x + s * 0.5, 0, -2.3, 0.11, 1.75, 0.11, 'frame'); b(x + s * 0.5, 1.66, -2.7, 0.11, 0.1, 0.9, 'frame'); }
    b(x, 1.66, -3.1, 1.1, 0.1, 0.11, 'line');
    b(x, 1.1, -2.2, 1.7, 0.05, 0.05, 'steel');
    for (const s of [-1, 1]) { disc(x + s * 0.7, 1.125, -2.2, 0.1, 0.32, k === 1 ? 'lime' : 'blue'); disc(x + s * 0.8, 1.125, -2.2, 0.07, 0.24, 'green'); }
    under(x, -2.6, 0.95, 0.85); person(x, -1.75, 0);
  }
  // Benches
  for (let k = 0; k < 4; k++) {
    const x = -4.6 + k * 1.75;
    b(x, 0.3, 0.35, 0.42, 0.13, 1.25, 'pad'); b(x, 0, -0.1, 0.34, 0.32, 0.09, 'steel'); b(x, 0, 0.8, 0.34, 0.32, 0.09, 'steel');
    b(x, 0.8, -0.25, 1.35, 0.045, 0.045, 'steel'); b(x - 0.42, 0, -0.32, 0.07, 0.86, 0.07, 'frame'); b(x + 0.42, 0, -0.32, 0.07, 0.86, 0.07, 'frame');
    for (const s of [-1, 1]) disc(x + s * 0.62, 0.82, -0.25, 0.1, 0.25, k % 2 ? 'blue' : 'lime');
    under(x, 0.25, 0.7, 0.95); person(x + 0.72, 0.6, -1.2);
  }
  // Dumbbell rack
  b(-2.9, 0, 3.3, 3.5, 0.32, 0.42, 'frame'); b(-2.9, 0.4, 3.42, 3.5, 0.3, 0.3, 'frame');
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { disc(-4.4 + k * 0.375 + s * 0.08, 0.42, 3.22, 0.09, 0.1, k % 3 === 1 ? 'lime' : 'white'); disc(-4.4 + k * 0.375 + s * 0.08, 0.79, 3.38, 0.09, 0.09, k % 3 ? 'white' : 'blue'); }
  under(-2.9, 3.2, 1.95, 0.55);
  for (let k = 0; k < 4; k++) person(-4.2 + k * 0.9, 2.45, Math.PI);
  // Class mats
  for (let k = 0; k < 6; k++) { const x = 2.7 + (k % 3) * 1.2, z = 1.45 + Math.floor(k / 3) * 1.25; b(x, 0.01, z, 0.75, 0.05, 1, k % 2 ? 'white' : 'lime'); person(x, z, Math.PI); }
  // Entrance with the fingerprint gate
  b(0.35, 0, 3.55, 0.16, 1.05, 0.5, 'white'); b(1.35, 0, 3.55, 0.16, 1.05, 0.5, 'white');
  b(0.35, 0.72, 3.82, 0.1, 0.16, 0.04, 'line'); b(0.85, 0.5, 3.55, 0.86, 0.07, 0.07, 'line');
  under(0.85, 3.5, 0.9, 0.5);
  // Open floor, nearest places first. Fills up on busy days.
  const free = [];
  for (let x = -5.5; x <= 5.6; x += 0.78) for (const z of [-0.95, 1.55, 2.0, -3.55, 3.55]) free.push([x + ((x * 7.3 + z * 3.1) % 1) * 0.25, z + ((x * 3.7 - z) % 1) * 0.18]);
  free.filter(([x, z]) => !(z > 1 && x > 1.7) && !(z > 3 && x < 2) && !(z < -3 && x > -5.4 && x < 6)).sort((p, q) => ((p[0] * 13 + p[1] * 7) % 3) - ((q[0] * 13 + q[1] * 7) % 3)).forEach(([x, z], k) => person(x, z, k * 1.7));
}
/** Spreads the first few people over the whole room, not just over the treadmills. */
const ORDER = [];
const SHIRTS = ['white', 'blue', 'lime', 'white', 'screen', 'lime', 'blue'];

export default function floor(S) {
  furnish();
  if (!ORDER.length) { const kitted = 22; for (let k = 0; k < kitted; k++) ORDER.push((k * 7) % kitted); for (let k = kitted; k < spots.length; k++) ORDER.push(k); }
  const K = kit(S);
  const skin = material({ rough: 0.42 });
  const shirt = material({ rough: 0.5 });
  const room = K.boxes(boxes, 0.03);
  const plates = K.discs(discs);
  const people = K.people([[0, -9, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]]);
  const under1 = S.shadowMesh([[0, -0.42, 0, 0, 7.6, 5, 0.75, 0.55]]);
  const under2 = S.shadowMesh(shade);
  const crowd = [];
  let x = 0, y = 0, t = 0, settled = false;

  const seat = () => {
    const want = Math.min(S.props.inside, spots.length);
    while (crowd.length < want) crowd.push({ k: crowd.length, e: S.calm() ? 1 : 0, wait: t < 0.5 ? 0.25 + crowd.length * 0.035 : 0, walk: t > 0.5 });
    if (crowd.length > want) { crowd.length = want; settled = false; }
    return crowd.map((p) => {
      const [px, pz, turn] = spots[ORDER[p.k]];
      const e = ease(p.e);
      const gx = p.walk ? lerp(0.85, px, e) : px, gz = p.walk ? lerp(3.4, pz, e) : pz;
      const hop = p.walk ? Math.abs(Math.sin(p.e * 26)) * 0.06 * (p.e < 1 ? 1 : 0) : (1 - easeOut(p.e)) * 2.2;
      const size = p.walk ? 1 : clamp(p.e * 5);
      return [gx, 0.03 + hop, gz, turn, 0.82 * size, 0.92 * size, 0.82 * size, p.e < 1 ? 0 : ((p.k * 0.37) % 1) + 0.01, ...C[SHIRTS[p.k % SHIRTS.length]], 1];
    });
  };

  return {
    frame(dt) {
      t += dt;
      x = damp(x, S.live ? S.pointer.x : 0, 3, dt);
      y = damp(y, S.live ? S.pointer.y : 0, 3, dt);
      let moving = false;
      for (const p of crowd) if (p.e < 1) { p.wait -= dt; if (p.wait <= 0) p.e = Math.min(1, p.e + dt / (p.walk ? 2.6 : 0.6)); moving = true; }
      if (moving || !settled || crowd.length !== Math.min(S.props.inside, spots.length)) { S.move(people, crowdOrNone(seat())); settled = !moving; }
      const wide = clamp((S.aspect - 0.9) / 0.9);
      const dist = Math.max(8.3, 14 / S.aspect) / (2 * Math.tan(FOV / 2)) * lerp(1.18, 1, S.calm() ? 1 : easeOut(t / 1.6));
      const at = [0, 0, 0.1];
      const eye = orbit(at, lerp(-0.6, -0.42, wide) + x * 0.09 + (S.live ? Math.sin(S.time * 0.2) * 0.05 : 0), 0.66 + y * 0.05, dist);
      S.begin(mul(perspective(FOV, S.aspect, 2, 90, ...(S.props.shift ?? [0, 0])), lookAt(eye, at)), eye, [80, 90]);
      S.shadows(under1, null, [0.003, 0.008, 0.045]);
      S.draw(room, null, skin);
      S.shadows(under2, null, [0.004, 0.01, 0.06]);
      S.draw(plates, null, skin);
      S.draw(people, null, shirt);
      return S.live || moving || t < 1.7;
    },
  };
}
const crowdOrNone = (list) => (list.length ? list : [[0, -9, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1]]);
