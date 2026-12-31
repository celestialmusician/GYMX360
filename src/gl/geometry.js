import earcut from 'earcut';

/* Shapes are built in code, so there are no model files to download.
   Every builder returns { v, i }: v holds position, normal and uv (8 numbers a point). */

const finish = (v, i) => ({ v: new Float32Array(v), i: new Uint16Array(i) });

/** Softens the corners of an outline, so edges catch the light. */
export function soften(pts, size, steps = 2) {
  const out = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) {
    const [a, b, c] = [pts[k - 1], pts[k], pts[k + 1]];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(size, la * 0.45, lc * 0.45);
    const p = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r];
    const q = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      out.push([0, 1].map((n) => p[n] * (1 - t) ** 2 + 2 * b[n] * t * (1 - t) + q[n] * t * t));
    }
  }
  out.push(pts.at(-1));
  return out;
}

/**
 * Spins an outline of [x, radius] points around the X axis, like clay on a wheel.
 * Go from the back middle, over the outside, to the front middle.
 * `art` is the radius that the artwork on the two faces reaches to.
 */
export function lathe(outline, seg = 64, { flat = false, crease = 0.75, art = 1 } = {}) {
  const v = [], i = [];
  const edges = [];
  for (let k = 0; k < outline.length - 1; k++) {
    const dx = outline[k + 1][0] - outline[k][0], dr = outline[k + 1][1] - outline[k][1];
    const l = Math.hypot(dx, dr);
    if (l > 1e-6) edges.push({ a: outline[k], b: outline[k + 1], n: [-dr / l, dx / l] });
  }
  const blend = (e, f) => {
    if (!e || !f || e.n[0] * f.n[0] + e.n[1] * f.n[1] < crease) return null;
    const x = e.n[0] + f.n[0], y = e.n[1] + f.n[1], l = Math.hypot(x, y);
    return [x / l, y / l];
  };
  const step = (Math.PI * 2) / seg;
  edges.forEach((e, k) => {
    const na = blend(edges[k - 1], e) ?? e.n;
    const nb = blend(e, edges[k + 1]) ?? e.n;
    const base = v.length / 8;
    // Side walls get no artwork, only the two faces do.
    const face = Math.abs(e.n[0]) < 0.3 ? 0 : Math.sign(e.n[0]);
    const put = (p, n, pos, dir) => {
      const y = p[1] * Math.cos(pos), z = p[1] * Math.sin(pos);
      v.push(p[0], y, z, n[0], n[1] * Math.cos(dir), n[1] * Math.sin(dir), face ? 0.5 - (z / 2 / art) * face : 0, face ? 0.5 - y / 2 / art : 0);
    };
    if (flat) {
      for (let s = 0; s < seg; s++) {
        const [t0, t1, mid] = [s * step, (s + 1) * step, (s + 0.5) * step];
        const b = v.length / 8;
        put(e.a, na, t0, mid); put(e.b, nb, t0, mid); put(e.a, na, t1, mid); put(e.b, nb, t1, mid);
        i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
      return;
    }
    for (let s = 0; s <= seg; s++) {
      put(e.a, na, s * step, s * step);
      put(e.b, nb, s * step, s * step);
      if (s < seg) {
        const q = base + s * 2;
        i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3);
      }
    }
  });
  return finish(v, i);
}

/** A round bar bent along a list of points in the XY plane. */
export function tube(path, radius, seg = 14) {
  const v = [], i = [];
  path.forEach((p, k) => {
    const a = path[Math.max(0, k - 1)], b = path[Math.min(path.length - 1, k + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const side = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const r = typeof radius === 'function' ? radius(k / (path.length - 1)) : radius;
    for (let s = 0; s <= seg; s++) {
      const t = (s / seg) * Math.PI * 2;
      const n = [side[0] * Math.cos(t), side[1] * Math.cos(t), Math.sin(t)];
      v.push(p[0] + n[0] * r, p[1] + n[1] * r, n[2] * r, ...n, 0, 0);
      if (k < path.length - 1 && s < seg) {
        const q = k * (seg + 1) + s, w = q + seg + 1;
        i.push(q, w, q + 1, q + 1, w, w + 1);
      }
    }
  });
  return finish(v, i);
}

/** A box from -0.5 to 0.5 with bevelled edges. y runs from 0 to 1, so it stands on the floor. */
export function box(bevel = 0.06) {
  const v = [], i = [];
  const o = 0.5, m = 0.5 - bevel;
  const at = (axis, sign, a, b, inner) => {
    const p = [0, 0, 0];
    p[axis] = sign * (inner ? o : m);
    p[(axis + 1) % 3] = a * (inner ? m : o);
    p[(axis + 2) % 3] = b * (inner ? m : o);
    return p;
  };
  const quad = (pts, n) => {
    const b = v.length / 8;
    const [p, q, , s] = pts;
    const u = [0, 1, 2].map((k) => q[k] - p[k]), w = [0, 1, 2].map((k) => s[k] - p[k]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const ok = c[0] * n[0] + c[1] * n[1] + c[2] * n[2] > 0;
    pts.forEach((t) => v.push(t[0], t[1] + 0.5, t[2], ...n, 0, 0));
    i.push(...(ok ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]));
  };
  for (let axis = 0; axis < 3; axis++) {
    for (const sign of [-1, 1]) {
      const n = [0, 0, 0];
      n[axis] = sign;
      quad([at(axis, sign, -1, -1, 1), at(axis, sign, 1, -1, 1), at(axis, sign, 1, 1, 1), at(axis, sign, -1, 1, 1)], n);
      // Bevel strips along the edges shared with the next axis.
      const next = (axis + 1) % 3, last = (axis + 2) % 3;
      for (const s2 of [-1, 1]) {
        const e = [0, 0, 0];
        e[axis] = sign * Math.SQRT1_2;
        e[next] = s2 * Math.SQRT1_2;
        const mk = (onAxis, z) => { const p = [0, 0, 0]; p[axis] = sign * (onAxis ? o : m); p[next] = s2 * (onAxis ? m : o); p[last] = z * m; return p; };
        quad([mk(1, -1), mk(0, -1), mk(0, 1), mk(1, 1)], e);
      }
    }
  }
  // The eight corners.
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const b = v.length / 8, n = [sx, sy, sz].map((k) => k / Math.sqrt(3));
    [[o, m, m], [m, o, m], [m, m, o]].forEach((p) => v.push(sx * p[0], sy * p[1] + 0.5, sz * p[2], ...n, 0, 0));
    i.push(...(sx * sy * sz > 0 ? [b, b + 1, b + 2] : [b, b + 2, b + 1]));
  }
  return finish(v, i);
}

/** A capsule standing on the floor, one unit tall. Used for people. */
export function pawn(seg = 14) {
  const pts = [[0, 0]];
  const arc = (cx, r, a0, a1, n) => { for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; pts.push([cx - r * Math.cos(a), r * Math.sin(a)]); } };
  pts.push([0, 0.12], [0.06, 0.16]);
  pts.push([0.46, 0.19]);
  arc(0.5, 0.19, 1.7, 2.75, 5);
  arc(0.84, 0.16, 0.5, Math.PI, 8);
  const g = lathe(pts, seg, { crease: 0.3 });
  // Stand it up.
  for (let k = 0; k < g.v.length; k += 8) for (const o of [k, k + 3]) { const x = g.v[o]; g.v[o] = -g.v[o + 1]; g.v[o + 1] = x; }
  return g;
}

/* ---------- Solid shapes from the logo artwork ---------- */

/** Turns path data (M, L, C with absolute points) into closed outlines. */
export function outlines(d, curve = 6) {
  const loops = [];
  let pts, at;
  for (const [, cmd, args] of d.matchAll(/([MLCZ])([^MLCZ]*)/gi)) {
    const n = (args.match(/-?[\d.]+/g) ?? []).map(Number);
    if (cmd === 'M') {
      pts = [];
      loops.push(pts);
      pts.push([n[0], n[1]]);
      for (let k = 2; k < n.length; k += 2) pts.push([n[k], n[k + 1]]);
    } else if (cmd === 'L') {
      for (let k = 0; k < n.length; k += 2) pts.push([n[k], n[k + 1]]);
    } else if (cmd === 'C') {
      for (let k = 0; k < n.length; k += 6) {
        at = pts.at(-1);
        for (let s = 1; s <= curve; s++) {
          const t = s / curve, u = 1 - t;
          pts.push([0, 1].map((q) => u ** 3 * at[q] + 3 * u * u * t * n[k + q] + 3 * u * t * t * n[k + 2 + q] + t ** 3 * n[k + 4 + q]));
        }
      }
    }
  }
  // Drop points that sit on top of each other, they would break the normals.
  return loops.map((l) => {
    const o = l.filter((p, k) => { const q = l[(k + l.length - 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.8; });
    return o;
  }).filter((l) => l.length > 2);
}

const area = (l) => l.reduce((s, p, k) => { const q = l[(k + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = (p, l) => {
  let hit = false;
  for (let a = 0, b = l.length - 1; a < l.length; b = a++) if (l[a][1] > p[1] !== l[b][1] > p[1] && p[0] < ((l[b][0] - l[a][0]) * (p[1] - l[a][1])) / (l[b][1] - l[a][1]) + l[a][0]) hit = !hit;
  return hit;
};

/** Gives flat artwork a thickness and a bevel. The result is centred on `mid` and divided by `unit`. */
export function extrude(loops, { depth = 40, bevel = 5, mid, unit }) {
  const v = [], i = [];
  // Largest first: an outline inside another one is a hole in it.
  const sorted = loops.map((l) => ({ l, a: Math.abs(area(l)) })).filter((x) => x.a > 40).sort((p, q) => q.a - p.a);
  const shapes = [];
  for (const { l } of sorted) {
    const host = shapes.find((s) => inside(l[0], s.outer) && !s.holes.some((h) => inside(l[0], h)));
    if (host) host.holes.push(area(l) > 0 ? [...l].reverse() : l);
    else shapes.push({ outer: area(l) > 0 ? l : [...l].reverse(), holes: [] });
  }
  const put = (x, y, z, n) => v.push((x - mid[0]) / unit, (mid[1] - y) / unit, z / unit, n[0], -n[1], n[2], (x - mid[0]) / unit / 2 + 0.5, (y - mid[1]) / unit / 2 + 0.5);
  const h = depth / 2;
  for (const s of shapes) {
    const rings = [s.outer, ...s.holes].map((l) => {
      const N = l.length;
      const en = l.map((p, k) => { const q = l[(k + 1) % N]; const x = q[1] - p[1], y = p[0] - q[0], d = Math.hypot(x, y); return [x / d, y / d]; });
      return l.map((p, k) => {
        const a = en[(k + N - 1) % N], b = en[k];
        const x = a[0] + b[0], y = a[1] + b[1], d = Math.hypot(x, y) || 1;
        const n = [x / d, y / d];
        const far = Math.min(2, 1 / Math.max(0.5, n[0] * a[0] + n[1] * a[1]));
        return { p, a, b, n, sharp: a[0] * b[0] + a[1] * b[1] < 0.7, in: [p[0] - n[0] * bevel * far, p[1] - n[1] * bevel * far] };
      });
    });
    const flat = [], holes = [];
    rings.forEach((r, k) => { if (k) holes.push(flat.length / 2); r.forEach((q) => flat.push(...q.in)); });
    const tri = earcut(flat, holes);
    for (const z of [h, -h]) {
      const b = v.length / 8;
      for (let k = 0; k < flat.length; k += 2) put(flat[k], flat[k + 1], z, [0, 0, Math.sign(z)]);
      for (let k = 0; k < tri.length; k += 3) {
        const [p, q, r] = [tri[k], tri[k + 1], tri[k + 2]];
        const cw = (flat[q * 2] - flat[p * 2]) * (flat[r * 2 + 1] - flat[p * 2 + 1]) - (flat[r * 2] - flat[p * 2]) * (flat[q * 2 + 1] - flat[p * 2 + 1]) > 0;
        i.push(...((z > 0) !== cw ? [b + p, b + q, b + r] : [b + p, b + r, b + q]));
      }
    }
    const S = Math.SQRT1_2;
    for (const r of rings) {
      r.forEach((c, k) => {
        const d = r[(k + 1) % r.length];
        const n0 = c.sharp ? c.b : c.n, n1 = d.sharp ? d.a : d.n;
        const strip = (z0, z1, p0, p1, q0, q1, tilt, zn) => {
          const b = v.length / 8;
          put(...p0, z0, [n0[0] * tilt, n0[1] * tilt, zn]); put(...p1, z0, [n1[0] * tilt, n1[1] * tilt, zn]);
          put(...q0, z1, [n0[0] * tilt, n0[1] * tilt, zn]); put(...q1, z1, [n1[0] * tilt, n1[1] * tilt, zn]);
          i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
        };
        strip(h, h - bevel, c.in, d.in, c.p, d.p, S, S);
        strip(h - bevel, bevel - h, c.p, d.p, c.p, d.p, 1, 0);
        strip(bevel - h, -h, c.p, d.p, c.in, d.in, S, -S);
      });
    }
  }
  return finish(v, i);
}
