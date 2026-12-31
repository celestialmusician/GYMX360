import { damp, easeOut, lookAt, mul, orbit, perspective, quat, trs } from '../math.js';
import { kit } from '../models.js';

/* The GX360 mark as solid letters. They come forward one by one, then follow the pointer. */
const FOV = 0.5;
export default function mark(S) {
  const K = kit(S);
  let x = 0, y = 0, t = S.calm() ? 9 : 0;
  return {
    frame(dt) {
      t += dt;
      x = damp(x, S.live ? S.pointer.x : 0, 4, dt);
      y = damp(y, S.live ? S.pointer.y : 0, 4, dt);
      const time = S.live ? S.time : 0;
      const dist = Math.max(2, 4.55 / S.aspect) / (2 * Math.tan(FOV / 2));
      const eye = orbit([0, 0, 0], 0, 0.03, dist);
      S.begin(mul(perspective(FOV, S.aspect, 0.5, 40), lookAt(eye, [0, 0, 0])), eye, [30, 40]);
      const pop = [0, 1, 2, 3].map((k) => (1 - easeOut((t - k * 0.13) / 1.1)) * -9);
      K.mark(trs([0, 0, 0], quat(0.1 + y * 0.22 + Math.sin(time * 0.6) * 0.04, -0.32 + x * 0.5 + Math.sin(time * 0.45) * 0.14, 0)), pop);
      S.dust([3, 1.4, 1.6], 40);
      return S.live || t < 1.8;
    },
  };
}
