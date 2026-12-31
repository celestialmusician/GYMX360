import { BLOB_FRAG, BLOB_VERT, DUST_FRAG, DUST_VERT, FRAG, VERT } from './shaders.js';
import { IDENTITY } from './math.js';

/* The 3D engine: about 8 KB, written for this site. It normally runs in a background
   thread (see worker.js), so it never touches the page directly: sizes, scroll and pointer
   positions arrive as messages. It draws only while something moves and is on screen, and
   lowers its own detail when frames come too slowly. */

/* ---------- Detail levels ---------- */
// pixels: sharpness limit. mirror: floor reflections. dust, engraving: extras. gap: least time between frames (ms).
const LEVELS = [
  { pixels: 1.75, seg: 1, mirror: true, dust: 1, fine: true, gap: 0, live: true },
  { pixels: 1.25, seg: 1, mirror: true, dust: 0.6, fine: true, gap: 0, live: true },
  { pixels: 1, seg: 0.6, mirror: false, dust: 0, fine: false, gap: 0, live: true },
  { pixels: 0.8, seg: 0.6, mirror: false, dust: 0, fine: false, gap: 30, live: true },
  // Weakest: the scene still follows the scroll, but nothing moves on its own.
  { pixels: 0.66, seg: 0.6, mirror: false, dust: 0, fine: false, gap: 30, live: false },
];
/** What the page told us about the device. */
export const device = { calm: false, lite: false, phone: false, forced: null, saved: null, tell: () => {} };
let level = null;
/** Past the last level 3D is off, and every scene shows its picture instead. */
const OFF = LEVELS.length;
export const quality = () => LEVELS[Math.min(level ?? 0, OFF - 1)];

function firstLevel(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  if (device.forced != null) return device.forced;
  const chip = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  if (/swiftshader|llvmpipe|basic render|software/i.test(chip)) return OFF; // No graphics chip at all: show pictures.
  if (device.saved != null) return device.saved;
  if (device.lite) return 2;
  return device.phone ? 1 : 0;
}
function lower() {
  level++;
  device.tell({ type: 'level', level });
  if (level >= OFF) return stages.forEach((s) => { s.seen = false; s.failed?.(); });
  stages.forEach((s) => { s.sized = false; s.wake(); });
}

/* ---------- One clock for every scene on the page ---------- */
const stages = new Set();
const pointer = { x: 0, y: 0 };
const nextFrame = globalThis.requestAnimationFrame ? (f) => requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16);
let raf = 0, last = 0, gaps = [], asleep = false;

function tick(now) {
  raf = 0;
  const gap = now - last;
  const q = quality();
  let busy = false;
  if (!asleep) {
    let drew = false;
    for (const s of stages) {
      if (!s.seen || !s.awake || !s.ready()) { busy ||= s.seen && s.awake; continue; }
      if (q.gap && now - s.at < q.gap) { busy = true; continue; }
      const dt = Math.min(0.05, (now - s.at) / 1000);
      s.at = now;
      s.time += dt;
      drew = true;
      s.awake = s.frame(dt) || false;
      busy ||= s.awake;
    }
    // Only back-to-back frames say anything about speed.
    if (drew && gap < 250) judge(gap);
    else gaps = [];
  }
  last = now;
  if (busy) raf = nextFrame(tick);
  else gaps = [];
}
function judge(gap) {
  gaps.push(gap);
  if (gaps.length < 50) return;
  const mid = gaps.sort((a, b) => a - b)[30];
  gaps = [];
  if (mid > [23, 23, 27, 45, 90][level]) lower();
}
const run = () => {
  if (raf) return;
  raf = nextFrame(tick);
};
const wakeAll = () => stages.forEach((s) => s.wake());
export function setPointer(x, y) {
  Object.assign(pointer, { x, y });
  if (quality().live && !device.calm) wakeAll();
}
export function setAsleep(v) {
  asleep = v;
  if (!v) wakeAll();
}

/* ---------- A canvas with a scene in it ---------- */
const linear = (hex) => [1, 3, 5].map((k) => (parseInt(hex.slice(k, k + 2), 16) / 255) ** 2.2);

/** Describes a surface. Colours are hex; `metal` and `rough` run from 0 to 1. */
export const material = ({ color = '#ffffff', metal = 0, rough = 0.5, brand = 0, lines = 0, engrave = 0, tex = null, ink = '#ffffff', alpha = 1, glow = null }) => ({
  col: linear(color), ink: linear(ink), mat: [metal, rough, brand, lines], engrave, tex, alpha, glow: glow ? linear(glow) : [0, 0, 0],
});
export const colour = linear;

export function createStage(canvas, build, props, box) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: level == null || level < 3, powerPreference: 'high-performance', stencil: false });
  if (!gl) return null;
  if (level == null) {
    level = firstLevel(gl);
    device.tell({ type: 'level', level });
  }
  if (level >= OFF) return null;
  const wait = gl.getExtension('KHR_parallel_shader_compile');
  const programs = {};

  const program = (name, vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    const u = new Map();
    programs[name] = { p, at: (n) => { if (!u.has(n)) u.set(n, gl.getUniformLocation(p, n)); return u.get(n); } };
  };
  const fine = quality().fine;
  program('solid', VERT(false), FRAG(false, fine));

  const S = {
    canvas, props, seen: false, awake: true, sized: false, at: 0, time: 0, aspect: 1, w: 1, h: 1, pointer, box,
    tell: () => {},
    lights: { key: [6.5, 6.7, 7], left: [1.2, 2.6, 7.5], right: [1.7, 3.3, 0.5], amb: [0.17, 0.21, 0.36] },
    get q() { return quality(); },
    /** Idle movement is allowed: not on the weakest devices, and not if the person prefers less motion. */
    get live() { return quality().live && !device.calm; },
    calm: () => device.calm,
    wake() { S.awake = true; if (S.seen) run(); },
    show(on) { S.seen = on; if (on) { S.at = performance.now(); S.wake(); } },
    set(next) { Object.assign(S.props, next); S.wake(); },
    /** The canvas changed size on the page: width and height in CSS pixels, and the screen's pixel ratio. */
    fit(next) { S.box = next; S.aspect = Math.max(0.1, next.w / Math.max(1, next.h)); S.sized = false; S.wake(); },
    ready() {
      if (S.ok) return true;
      for (const { p } of Object.values(programs)) if (wait && !gl.getProgramParameter(p, wait.COMPLETION_STATUS_KHR)) return false;
      for (const { p } of Object.values(programs)) {
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error('3D shader:', gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n')); S.failed?.(); S.seen = false; return false; }
      }
      S.ok = true;
      return true;
    },

    mesh({ v, i }, spots) {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const vb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([loc, n, off]) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, off); });
      const ib = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
      const m = { vao, n: i.length, many: 0 };
      if (spots) {
        copies(m, spots);
        if (!programs.many) program('many', VERT(true), FRAG(true, fine));
      }
      gl.bindVertexArray(null);
      return m;
    },
    /** Replaces the positions of a mesh that is drawn many times. */
    move(m, spots) { gl.bindVertexArray(m.vao); copies(m, spots); gl.bindVertexArray(null); },
    texture(source) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an && fine) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    },

    /** Starts a frame. vp: camera matrix, eye: camera position, fade: distances where things melt into the page. */
    begin(vp, eye, fade = [40, 60]) {
      resize();
      gl.viewport(0, 0, S.w, S.h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      Object.assign(S, { vp, eye, fade });
      S.flip = 1;
      using = null;
    },
    draw(m, matrix, mat, { alpha = 1, color } = {}) {
      const P = use(m.many ? 'many' : 'solid');
      gl.uniformMatrix4fv(P.at('uM'), false, matrix ?? IDENTITY);
      gl.uniform3fv(P.at('uCol'), color ?? mat.col);
      gl.uniform3fv(P.at('uInk'), mat.ink);
      gl.uniform3fv(P.at('uGlow'), mat.glow);
      gl.uniform4fv(P.at('uMat'), mat.mat);
      gl.uniform4f(P.at('uFx'), mat.engrave, mat.alpha * alpha * (S.flip < 0 ? S.floor : 1), S.fade[0], S.fade[1]);
      gl.uniform1f(P.at('uHasTex'), mat.tex ? 1 : 0);
      if (mat.tex) gl.bindTexture(gl.TEXTURE_2D, mat.tex);
      if (m.many) gl.uniform1f(P.at('uBevel'), m.bevel ?? 0);
      gl.bindVertexArray(m.vao);
      if (m.many) gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, m.many);
      else gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    },
    /** Draws the scene, and on stronger devices its reflection in the floor first. */
    withFloor(fn, strength = 1) {
      if (S.q.mirror && strength > 0.01) {
        S.floor = strength;
        S.flip = -1; using = null;
        gl.frontFace(gl.CW);
        fn();
        gl.frontFace(gl.CCW);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        S.flip = 1; using = null;
      }
      fn();
    },
    shadows(m, matrix, color = [0, 0, 0]) {
      const P = use('blob');
      gl.uniformMatrix4fv(P.at('uM'), false, matrix ?? IDENTITY);
      gl.uniform3fv(P.at('uCol'), color);
      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.bindVertexArray(m.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m.many);
      gl.enable(gl.CULL_FACE);
      gl.depthMask(true);
    },
    shadowMesh(list) {
      if (!programs.blob) program('blob', BLOB_VERT, BLOB_FRAG);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const m = { vao };
      copies(m, list.map((s) => [...s, 0, 0, 0, 0]));
      gl.bindVertexArray(null);
      return m;
    },
    dust(size, count = 90) {
      if (!S.q.dust || !S.live) return;
      if (!S.specks) {
        program('dust', DUST_VERT, DUST_FRAG);
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: count * 4 }, (_, k) => (k % 4 === 3 ? Math.random() : Math.random() * 2 - 1)), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        S.specks = vao;
      }
      const P = use('dust');
      gl.uniform3fv(P.at('uBox'), size);
      gl.uniform1f(P.at('uTime'), S.time);
      gl.uniform1f(P.at('uSize'), S.h * 0.045);
      gl.depthMask(false);
      gl.bindVertexArray(S.specks);
      gl.drawArrays(gl.POINTS, 0, Math.round(count * S.q.dust));
      gl.depthMask(true);
    },
    /** Where a point in the scene lands on the canvas, in CSS pixels. */
    project([x, y, z]) {
      const m = S.vp;
      const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      return [((m[0] * x + m[4] * y + m[8] * z + m[12]) / w * 0.5 + 0.5) * S.box.w, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * 0.5) * S.box.h];
    },
    dispose() {
      stages.delete(S);
      scene.dispose?.();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };

  let using = null;
  function use(name) {
    const P = programs[name];
    if (using === name) return P;
    using = name;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.at('uVP'), false, S.vp);
    if (name === 'solid' || name === 'many') {
      const L = S.lights;
      gl.uniform3fv(P.at('uEye'), S.eye);
      gl.uniform3fv(P.at('uKey'), L.key);
      gl.uniform3fv(P.at('uLeft'), L.left);
      gl.uniform3fv(P.at('uRight'), L.right);
      gl.uniform3fv(P.at('uAmb'), L.amb);
      gl.uniform1f(P.at('uFlip'), S.flip);
      if (name === 'many') gl.uniform1f(P.at('uTime'), S.live ? S.time : 0);
    }
    return P;
  }
  /** spots: a list of [x, y, z, turn, sx, sy, sz, phase, r, g, b, 1]. */
  function copies(m, spots) {
    m.buf ??= gl.createBuffer();
    m.many = spots.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots.flat()), gl.DYNAMIC_DRAW);
    [3, 4, 5].forEach((loc, k) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(loc, 1); });
  }
  function resize() {
    if (S.sized) return;
    S.sized = true;
    const r = Math.min(S.box.dpr, quality().pixels);
    S.w = canvas.width = Math.max(2, Math.round(S.box.w * r));
    S.h = canvas.height = Math.max(2, Math.round(S.box.h * r));
  }

  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  S.fit(box);
  canvas.addEventListener('webglcontextlost', () => { S.seen = false; S.failed?.(); });

  const scene = build(S);
  S.scene = scene;
  S.frame = scene.frame;
  stages.add(S);
  return S;
}
