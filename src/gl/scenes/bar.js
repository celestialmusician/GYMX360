import { clamp, damp, easeOut, lerp, lookAt, mul, orbit, perspective, quat, trs } from '../math.js';
import { RACK } from '@/utils/plates.js';
import { kit, mountX } from '../models.js';

/* A barbell for a panel: `loaded` pairs of plates slide on one after another. */
const FOV = 0.32;
export default function bar(S) {
  const K = kit(S);
  let x = 0, t = S.calm() ? 9 : -0.2, knock = 0, v = 0, on = 0;
  return {
    frame(dt) {
      t += dt;
      x = damp(x, S.live ? S.pointer.x : 0, 3, dt);
      const { loaded } = S.props;
      const landed = Math.min(loaded, Math.max(0, Math.floor((t - 0.35) / 0.28) + 1));
      if (landed > on && !S.calm()) v += 1.2;
      on = landed;
      v += (-knock * 260 - v * 13) * dt;
      knock += v * dt;
      const time = S.live ? S.time : 0;
      const narrow = clamp((3.4 - S.aspect) / 1.6);
      const at = [lerp(0, 1.55, narrow), 1, 0];
      const dist = Math.max(2.75, lerp(7.3, 4.9, narrow) / S.aspect) / (2 * Math.tan(FOV / 2));
      const eye = orbit(at, lerp(0.34, 0.6, narrow) + x * 0.1 + Math.sin(time * 0.35) * 0.05, 0.12, dist);
      S.begin(mul(perspective(FOV, S.aspect, 1, 80, 0, -0.02), lookAt(eye, at)), eye, [dist + 3, dist + 9]);
      const m = trs([0, 1 + knock * 0.05, 0], quat(0, 0, knock * 0.02));
      const spin = 0.35 + time * 0.08;
      S.withFloor(() => {
        K.bar(m);
        for (let i = 0; i < loaded; i++) {
          const P = RACK[i];
          const e = easeOut((t - i * 0.28) / 0.6);
          if (e > 0) for (const side of [1, -1]) K.plate(mul(m, trs([side * (mountX(i) + (1 - e) * 3), 0, 0], quat(spin + i * 0.8, 0, 0), [P.w, P.r, P.r])), P.tone, P.kg, clamp(e * 4));
        }
        if (loaded === RACK.length) {
          const e = easeOut((t - 1.7) / 0.4);
          if (e > 0) for (const side of [1, -1]) K.clip(mul(m, trs([side * (mountX(4) + 0.2 + (1 - e) * 2), 0, 0])));
        }
      }, 0.9);
      return S.live || t < 2.6;
    },
  };
}
