import { clamp, damp, easeOut, lookAt, mul, orbit, perspective, qmul, quat, trs } from '../math.js';
import { kit } from '../models.js';

/* Still lifes: a few pieces of kit on the floor. `set` picks the arrangement. */

const FLAT = quat(0, 0, Math.PI / 2); // Lies a plate down.
const drop = (t, wait) => { const k = clamp((t - wait) / 0.7); return k >= 1 ? 0 : (1 - easeOut(k)) * 2.4; };

const SETS = {
  /* Login: a loaded corner of the gym */
  corner: {
    at: [0.1, 1, 0], yaw: 0.42, pitch: 0.22, high: 5, wide: 3.75, y: 0.02, floor: 1,
    shadows: [[0, 0.004, 0, 0.4, 1.25, 1.25, 0.7, 0.75], [1.35, 0.004, 1.15, 0, 0.6, 0.6, 0.65, 0.8], [-0.7, 0.004, 1.5, 1.05, 0.9, 0.5, 0.65, 0.8]],
    draw(K, t, s) {
      K.plate(trs([0, 0.14 + drop(t, 0), 0], qmul(FLAT, quat(0.5, 0, 0)), [0.27, 1.06, 1.06]), 'blue', 20);
      K.plate(trs([0.04, 0.4 + drop(t, 0.12), 0.03], qmul(FLAT, quat(1.7, 0, 0)), [0.23, 0.94, 0.94]), 'lime', 15);
      K.plate(trs([-0.02, 0.62 + drop(t, 0.24), 0], qmul(FLAT, quat(2.6, 0, 0)), [0.19, 0.78, 0.78]), 'green', 10);
      K.kettlebell(trs([0.02, 1.12 + drop(t, 0.42), 0.02], quat(0, 0.5 + s.x * 0.3, 0), 0.68), 'lime');
      K.kettlebell(trs([1.35, 0.36 + drop(t, 0.5), 1.15], quat(0, -0.5, 0), 0.58), 'blue');
      K.dumbbell(trs([-0.7, 0.32 + drop(t, 0.6), 1.5], quat(0, 1.05, 0), 0.74));
      const roll = Math.sin(s.time * 0.5) * 0.04 + s.x * 0.05;
      K.plate(trs([-0.85, 1.08 + drop(t, 0.3), -1.2], qmul(quat(-0.14, 0, 0), qmul(quat(0, -Math.PI / 2 + 0.18, 0), quat(-0.5 + roll, 0, 0))), [0.27, 1.08, 1.08]), 'blue', 20);
    },
  },
  /* Contact: weights in the air */
  air: {
    at: [0, 0, 0], yaw: 0, pitch: 0.06, high: 2.9, wide: 3.2, y: 0, floor: 0,
    draw(K, t, s) {
      const a = s.time;
      K.kettlebell(trs([0.62, -0.12 + Math.sin(a * 0.8) * 0.06 + drop(t, 0), 0], quat(0.12 + s.y * 0.2, 0.55 + a * 0.18 + s.x * 0.4, -0.16), 0.82), 'lime');
      K.dumbbell(trs([-0.78, 0.35 + Math.sin(a * 0.7 + 2) * 0.07 + drop(t, 0.15), 0.1], quat(0.5 + a * 0.1, 0.6 + s.x * 0.4, 0.5 + s.y * 0.2), 0.62));
      K.plate(trs([-0.5, -0.72 + Math.sin(a * 0.9 + 4) * 0.05 + drop(t, 0.3), -0.4], qmul(quat(-0.5 + s.y * 0.2, -Math.PI / 2 + 0.6 + s.x * 0.3, 0), quat(a * 0.2, 0, 0)), [0.16, 0.55, 0.55]), 'green', 10);
    },
  },
  /* Page not found: the zero of 404 */
  zero: {
    at: [0, 0, 0], yaw: 0, pitch: 0, high: 2.25, wide: 2.25, y: 0, floor: 0,
    draw(K, t, s) {
      K.plate(trs([0, 0, 0], qmul(quat(s.y * 0.35, -Math.PI / 2 - 0.35 + s.x * 0.5 + Math.sin(s.time * 0.8) * 0.18 + drop(t, 0) * 2, 0), quat(-s.time * 0.25, 0, 0)), [0.3, 1, 1]), 'blue', 0);
    },
  },
};
const FOV = 0.5;

export default function still(S) {
  const K = kit(S);
  const set = SETS[S.props.set];
  const blobs = set.shadows && S.shadowMesh(set.shadows.map(([x, y, z, turn, w, d, a, soft]) => [x, y, z, turn, w, d, a, soft]));
  const s = { x: 0, y: 0, time: 0 };
  let t = S.calm() ? 9 : 0;

  return {
    frame(dt) {
      t += dt;
      s.time = S.live ? S.time : 0.4;
      s.x = damp(s.x, S.live ? S.pointer.x : 0, 4, dt);
      s.y = damp(s.y, S.live ? S.pointer.y : 0, 4, dt);
      const dist = Math.max(set.floor && S.aspect > 1.3 ? 3.7 : set.high, set.wide / S.aspect) / (2 * Math.tan(FOV / 2));
      const eye = orbit(set.at, set.yaw + s.x * 0.12, set.pitch + s.y * 0.04, dist);
      S.begin(mul(perspective(FOV, S.aspect, 0.5, 60, 0, set.y), lookAt(eye, set.at)), eye, [dist + 3, dist + 12]);
      const paint = () => set.draw(K, t, s);
      if (blobs) S.shadows(blobs, null, [0.004, 0.012, 0.06]);
      if (set.floor) S.withFloor(paint, set.floor);
      else paint();
      S.dust([2.6, 2, 2], 50);
      return S.live || t < 1.6;
    },
  };
}
