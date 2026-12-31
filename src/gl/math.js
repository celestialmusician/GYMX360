/* Small matrix kit. Matrices are column-major Float32Array(16), as WebGL expects. */

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { const k = clamp(t); return k * k * (3 - 2 * k); };
export const easeOut = (t) => 1 - (1 - clamp(t)) ** 4;
/** Moves a value towards its target at the same speed on any frame rate. */
export const damp = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));

export function mul(a, b, o = new Float32Array(16)) {
  for (let c = 0; c < 16; c += 4) {
    const x = b[c], y = b[c + 1], z = b[c + 2], w = b[c + 3];
    for (let r = 0; r < 4; r++) o[c + r] = a[r] * x + a[r + 4] * y + a[r + 8] * z + a[r + 12] * w;
  }
  return o;
}

/** cx, cy move the middle of the picture (in half-screens) without bending the perspective. */
export function perspective(fov, aspect, near, far, cx = 0, cy = 0) {
  const f = 1 / Math.tan(fov / 2);
  const n = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -cx, -cy, (far + near) * n, -1, 0, 0, 2 * far * near * n, 0]);
}

const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function lookAt(eye, at, up = [0, 1, 0]) {
  const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]);
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

/** Quaternion from turns about X, then Y, then Z. */
export function quat(x = 0, y = 0, z = 0) {
  const [a, b, c] = [Math.sin(x / 2), Math.sin(y / 2), Math.sin(z / 2)];
  const [d, e, f] = [Math.cos(x / 2), Math.cos(y / 2), Math.cos(z / 2)];
  return [a * e * f - d * b * c, d * b * f + a * e * c, d * e * c - a * b * f, d * e * f + a * b * c];
}
export function qmul(a, b) {
  return [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
}
export function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d *= s;
  let p = 1 - t, q = t * s;
  if (d < 0.9995) {
    const h = Math.acos(d);
    p = Math.sin(p * h) / Math.sin(h);
    q = (s * Math.sin(t * h)) / Math.sin(h);
  }
  const o = [0, 1, 2, 3].map((i) => a[i] * p + b[i] * q);
  const l = Math.hypot(...o);
  return o.map((v) => v / l);
}

/** Position, rotation (quaternion) and scale as one matrix. */
export function trs(p, q = [0, 0, 0, 1], s = 1, o = new Float32Array(16)) {
  const [x, y, z, w] = q;
  const [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s;
  o[0] = (1 - 2 * (y * y + z * z)) * sx; o[1] = 2 * (x * y + z * w) * sx; o[2] = 2 * (x * z - y * w) * sx; o[3] = 0;
  o[4] = 2 * (x * y - z * w) * sy; o[5] = (1 - 2 * (x * x + z * z)) * sy; o[6] = 2 * (y * z + x * w) * sy; o[7] = 0;
  o[8] = 2 * (x * z + y * w) * sz; o[9] = 2 * (y * z - x * w) * sz; o[10] = (1 - 2 * (x * x + y * y)) * sz; o[11] = 0;
  o[12] = p[0]; o[13] = p[1]; o[14] = p[2]; o[15] = 1;
  return o;
}
export const IDENTITY = trs([0, 0, 0]);

/** Camera that circles a point: yaw and pitch in radians. */
export const orbit = (at, yaw, pitch, dist) => [
  at[0] + Math.sin(yaw) * Math.cos(pitch) * dist,
  at[1] + Math.sin(pitch) * dist,
  at[2] + Math.cos(yaw) * Math.cos(pitch) * dist,
];
