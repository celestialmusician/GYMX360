import { MARK } from '@/components/brand/logoPaths.js';
import { RACK } from '@/utils/plates.js';
import { box, extrude, lathe, outlines, pawn, soften, tube } from './geometry.js';
import { material } from './stage.js';


/* The gym kit: every object in the 3D scenes. One unit is the radius of a 20 kg plate. */

export const TONES = { blue: '#0a45c4', lime: '#8fc41a', green: '#07804f', white: '#dfe6f7', navy: '#0c1536' };
export const SHAFT = 1.75;
export const COLLAR = 0.16;
/** Distance from the middle of the bar to the middle of plate i. */
export const mountX = (i) => SHAFT + COLLAR + RACK.slice(0, i).reduce((s, p) => s + p.w + 0.015, 0) + RACK[i].w / 2;

/* ---------- Lettering ---------- */
// Red: ink. Green: lime. Blue: how far the detail stands out. Alpha: soft shade in the grooves.
function sheet(size, paint) {
  const c = globalThis.OffscreenCanvas ? new OffscreenCanvas(size, size) : document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'lighter';
  g.translate(size / 2, size / 2);
  g.scale(size / 2, size / 2);
  paint(g);
  return c;
}
function arcText(g, text, radius, size, middle) {
  g.font = `900 100px "Archivo Display", "Arial Black", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const k = size / 100;
  const widths = [...text].map((ch) => g.measureText(ch).width * k * 1.06);
  let at = middle - widths.reduce((a, b) => a + b, 0) / 2 / radius;
  [...text].forEach((ch, n) => {
    at += widths[n] / 2 / radius;
    g.save();
    g.rotate(at);
    g.translate(0, -radius);
    g.scale(k, k);
    g.fillStyle = ch === 'X' ? '#0ff' : '#f0f';
    g.fillText(ch, 0, 0);
    g.restore();
    at += widths[n] / 2 / radius;
  });
}
/** Shade that is darkest at `r` and gone at `to`. */
function groove(g, r, to, depth) {
  const [a, b] = [Math.min(r, to), Math.max(r, to)];
  const f = g.createRadialGradient(0, 0, a, 0, 0, b);
  for (let k = 0; k <= 6; k++) { const t = k / 6; f.addColorStop(r < to ? t : 1 - t, `rgba(0,0,0,${(depth * (1 - t) ** 2.4).toFixed(3)})`); }
  g.save();
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = f;
  g.beginPath(); g.arc(0, 0, b, 0, Math.PI * 2); g.moveTo(a, 0); g.arc(0, 0, a, 0, Math.PI * 2); g.fill('evenodd');
  g.restore();
}
const plateSheet = (size, kg) => sheet(size, (g) => {
  g.lineWidth = 0.022;
  g.strokeStyle = '#0f0';
  g.beginPath(); g.arc(0, 0, 0.912, 0, 7); g.stroke();
  arcText(g, 'GYMX360', 0.685, 0.2, 0);
  arcText(g, `${kg} KG`, 0.685, 0.2, Math.PI);
  g.fillStyle = '#00f';
  for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(Math.sin(k * 1.0472) * 0.37, Math.cos(k * 1.0472) * 0.37, 0.034, 0, 7); g.fill(); }
  groove(g, 0.815, 0.6, 0.75);
  groove(g, 0.548, 0.72, 0.6);
  groove(g, 0.243, 0.42, 0.7);
});
const numberSheet = (size, text) => sheet(size, (g) => {
  g.font = '900 100px "Archivo Display", "Arial Black", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.scale(0.0023, 0.0023);
  g.fillStyle = '#f0f';
  g.fillText(text, 0, 6);
});

/* ---------- Kit ---------- */
const STEEL = { color: '#c3cce0', metal: 1, rough: 0.2, lines: 1 };

/** Builds only what a scene asks for, and keeps it for the life of that scene. */
export function kit(S) {
  const made = {};
  const once = (key, fn) => (made[key] ??= fn());
  const seg = (n) => Math.round(n * S.q.seg);
  const size = S.q.fine ? 1024 : 512;
  const steel = () => once('steel', () => material(STEEL));

  const K = {
    once,
    seg,
    sheet: (px, paint) => S.texture(sheet(S.q.fine ? px : px / 2, paint)),
    steel,
    dark: () => once('dark', () => material({ color: '#0b1230', rough: 0.55 })),
    plateMesh: () => once('plate', () => {
      const face = [[0.42, 1], [0.5, 0.965], [0.5, 0.86], [0.3, 0.82], [0.3, 0.55], [0.44, 0.51], [0.44, 0.12]];
      const back = face.map(([x, r]) => [-x, r]).reverse();
      return S.mesh(lathe(soften([...back, ...face], 0.03, 3), seg(96)));
    }),
    hubMesh: () => once('hub', () => S.mesh(lathe(soften([[-0.4, 0.112], [-0.53, 0.125], [-0.53, 0.215], [-0.47, 0.24], [0.47, 0.24], [0.53, 0.215], [0.53, 0.125], [0.4, 0.112], [-0.4, 0.112]], 0.012, 2), seg(48)))),
    plateSkin: (tone, kg) => once(`skin${tone}${kg}`, () => material({
      color: TONES[tone], rough: 0.36, tex: S.texture(plateSheet(size, kg)), engrave: 0.016, ink: tone === 'white' || tone === 'lime' ? '#0a1338' : '#ffffff',
    })),
    /** Draws one plate. m: matrix of a plate one unit wide and thick. */
    plate(m, tone, kg, alpha = 1) {
      S.draw(K.plateMesh(), m, K.plateSkin(tone, kg), { alpha });
      S.draw(K.hubMesh(), m, steel(), { alpha });
    },
    barMesh: () => once('bar', () => {
      const E = SHAFT + COLLAR + 1.42;
      const half = [[SHAFT - 0.55, 0.062], [SHAFT, 0.062], [SHAFT, 0.17], [SHAFT + COLLAR, 0.17], [SHAFT + COLLAR, 0.108], [E, 0.108], [E + 0.01, 0.075], [E + 0.01, 0]];
      return S.mesh(lathe(soften([...half.map(([x, r]) => [-x, r]).reverse(), ...half], 0.014, 2), seg(36)));
    }),
    gripMesh: () => once('grip', () => S.mesh(lathe([[-SHAFT + 0.12, 0.05], [-SHAFT + 0.12, 0.0655], [-0.45, 0.0655], [-0.45, 0.05]], seg(24)))),
    bar(m) {
      S.draw(K.barMesh(), m, steel());
      const grip = once('gripSkin', () => material({ color: '#7f8aa8', metal: 1, rough: 0.55 }));
      S.draw(K.gripMesh(), m, grip);
      S.draw(K.gripMesh(), turned(m), grip);
    },
    clipMesh: () => once('clip', () => S.mesh(lathe(soften([[-0.09, 0.108], [-0.09, 0.2], [0.09, 0.2], [0.09, 0.108]], 0.025), seg(32)))),
    clip: (m) => S.draw(K.clipMesh(), m, once('clipSkin', () => material({ color: '#a5d42f', rough: 0.3 }))),
    dumbbell(m) {
      const head = once('hex', () => S.mesh(lathe(soften([[-0.34, 0], [-0.34, 0.36], [-0.24, 0.47], [0.24, 0.47], [0.34, 0.36], [0.34, 0]], 0.03), 6, { flat: true })));
      const rod = once('rod', () => S.mesh(lathe([[-0.6, 0.08], [-0.42, 0.085], [-0.2, 0.108], [0, 0.115], [0.2, 0.108], [0.42, 0.085], [0.6, 0.08]], seg(28))));
      const cap = once('cap', () => S.mesh(lathe(soften([[-0.05, 0.2], [-0.05, 0.26], [0.05, 0.26], [0.05, 0.2]], 0.02), seg(36))));
      const skin = once('hexSkin', () => material({ color: '#131d49', rough: 0.42, tex: S.texture(numberSheet(256, '20')), engrave: 0.01 }));
      S.draw(rod, m, steel());
      for (const s of [-1, 1]) {
        S.draw(head, at(m, s * 0.86), skin);
        S.draw(cap, at(m, s * 1.2), once('capSkin', () => material({ color: '#a5d42f', rough: 0.3 })));
        S.draw(cap, at(m, s * 0.5), steel());
      }
    },
    kettlebell(m, tone = 'lime') {
      const body = once('bell', () => {
        const pts = [[-0.62, 0], [-0.62, 0.42]];
        for (let a = 2.35; a > 0.32; a -= 0.13) pts.push([Math.cos(a) * 0.76, Math.sin(a) * 0.76]);
        pts.push([0.74, 0.16], [0.74, 0]);
        return S.mesh(lathe(pts, seg(64), { crease: 0.6 }));
      });
      const handle = once('handle', () => {
        const path = [];
        for (let k = 0; k <= 34; k++) { const a = Math.PI * (k / 34); const c = Math.cos(a); path.push([Math.sign(c) * Math.abs(c) ** 0.62 * 0.44, 0.5 + Math.sin(a) ** 0.55 * 0.72]); }
        return S.mesh(tube(path, (t) => 0.1 + 0.055 * Math.abs(t * 2 - 1) ** 5, seg(22)));
      });
      const band = once('band', () => S.mesh(lathe(soften([[-0.07, 0.6], [-0.07, 0.772], [0.07, 0.772], [0.07, 0.6]], 0.02), seg(64))));
      S.draw(body, stand(m), once('bellSkin', () => material({ color: '#101a45', rough: 0.34 })));
      S.draw(handle, m, steel());
      S.draw(band, stand(m), once(`band${tone}`, () => material({ color: TONES[tone], rough: 0.3 })));
    },
    /** The whole GX360 mark as solid letters. */
    mark(m, pop = [0, 0, 0, 0]) {
      const o = { depth: 92, bevel: 7, mid: [617, 247], unit: 300 };
      const c = S.q.fine ? 7 : 4;
      const part = (key, d, extra) => once(key, () => S.mesh(extrude(outlines(d, c), { ...o, ...extra })));
      const blue = once('mBlue', () => material({ color: '#1d62e8', rough: 0.24, metal: 0.35 }));
      S.draw(part('mg', MARK.g), front(m, pop[0]), once('mWhite', () => material({ color: '#ffffff', rough: 0.4, metal: 0 })));
      S.draw(part('mx', MARK.x), front(m, pop[1]), once('mLime', () => material({ color: '#93c91c', rough: 0.22, metal: 0.35 })));
      S.draw(part('mr', MARK.ring), front(m, pop[2]), blue);
      S.draw(part('ma', MARK.arc), front(m, pop[2]), blue);
      S.draw(part('mn', MARK.num), front(m, pop[3]), once('mNum', () => material({ color: '#4c8dff', rough: 0.24, metal: 0.3 })));
    },
    boxes: (spots, bevel) => Object.assign(S.mesh(box(), spots), { bevel }),
    people: (spots) => S.mesh(pawn(S.q.fine ? 16 : 9), spots),
    discs: (spots) => S.mesh(lathe(soften([[-0.5, 0], [-0.5, 1], [0.5, 1], [0.5, 0]], 0.12), seg(20)), spots),
  };
  return K;
}

const slide = (m, x, y, z) => {
  const o = new Float32Array(m);
  for (let r = 0; r < 3; r++) o[12 + r] += m[r] * x + m[4 + r] * y + m[8 + r] * z;
  return o;
};
const at = (m, x) => slide(m, x, 0, 0);
const front = (m, z) => (z ? slide(m, 0, 0, z) : m);
/** The same matrix turned half way round, for the other half of a mirrored part. */
const turned = (m) => { const o = new Float32Array(m); for (let r = 0; r < 3; r++) { o[r] = -m[r]; o[8 + r] = -m[8 + r]; } return o; };
/** Lathe shapes lie along X. This stands them up along Y. */
const stand = (m) => { const o = new Float32Array(m); for (let r = 0; r < 3; r++) { o[r] = m[4 + r]; o[4 + r] = -m[r]; } return o; };
