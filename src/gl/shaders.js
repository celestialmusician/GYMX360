/* One lighting model for everything: a photo studio with a big lamp overhead,
   a blue strip light on the left and a lime one on the right. The lamps are
   calculated, not loaded, so reflections cost no download and no memory. */

export const VERT = (inst) => `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec2 aUv;
${inst ? `layout(location=3) in vec4 iPos;
layout(location=4) in vec4 iScl;
layout(location=5) in vec4 iCol;
uniform float uTime, uBevel;
out vec4 vCol;` : ''}
uniform mat4 uVP, uM;
uniform float uFlip;
out vec3 vW, vN, vL;
out vec2 vUv;
void main() {
  vec3 p = aPos, n = aNor;
  ${inst ? `
  vCol = iCol;
  if (uBevel > 0.) {
    // Boxes keep the same small bevel at any size.
    vec3 q = p - vec3(0., .5, 0.), S = iScl.xyz;
    float b = min(uBevel, min(S.x, min(S.y, S.z)) * .35);
    p = sign(q) * (S * .5 - b * step(abs(q), vec3(.499)));
    p.y += S.y * .5;
  } else { p *= iScl.xyz; n /= max(iScl.xyz, vec3(1e-4)); }
  float c = cos(iPos.w), s = sin(iPos.w);
  mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  p = R * p; n = R * n;
  p += iPos.xyz;
  p.y += abs(sin(uTime * 2.4 + iScl.w * 6.28)) * step(.001, iScl.w) * .05;` : ''}
  mat3 M = mat3(uM);
  vec3 s2 = vec3(dot(M[0], M[0]), dot(M[1], M[1]), dot(M[2], M[2]));
  vL = p;
  vN = M * (n / s2);
  vec4 w = uM * vec4(p, 1.);
  vW = w.xyz;
  vUv = aUv;
  // The reflection in the floor is the same scene drawn upside down.
  gl_Position = uVP * vec4(w.x, w.y * uFlip, w.z, 1.);
}`;

export const FRAG = (inst, fine) => `#version 300 es
precision ${fine ? 'highp' : 'mediump'} float;
in vec3 vW, vN, vL;
in vec2 vUv;
${inst ? 'in vec4 vCol;' : ''}
uniform vec3 uEye, uCol, uInk, uGlow;
uniform vec4 uMat;   // metal, roughness, brand gradient, turned-metal lines
uniform vec4 uFx;    // engraving depth, opacity, fade start, fade end
uniform vec3 uKey, uLeft, uRight, uAmb;
uniform highp float uFlip;
uniform float uHasTex;
uniform sampler2D uTex;
out vec4 o;

float lamp(vec3 d, vec3 n, vec3 u, vec2 size, float soft) {
  float k = dot(d, n);
  if (k < .02) return 0.;
  vec3 v = cross(n, u);
  vec2 q = abs(vec2(dot(d, u), dot(d, v)) / k) - size;
  vec2 e = 1. - smoothstep(vec2(-soft), vec2(soft), q);
  return e.x * e.y;
}
vec3 studio(vec3 d, float r) {
  float soft = .05 + r * 1.3;
  float dim = 1. / (1. + r * r * 5.);
  vec3 c = uAmb * mix(.32, 1.25, smoothstep(-.35 - r, .55 + r, d.y));
  c += uKey * dim * lamp(d, vec3(.0, .857, .515), vec3(1., 0., 0.), vec2(1.15, .34), soft);
  c += uKey * .5 * dim * lamp(d, vec3(.48, .32, .817), vec3(.862, 0., -.507), vec2(.16, .75), soft);
  c += uLeft * dim * lamp(d, vec3(-.94, .18, .29), vec3(.295, 0., .955), vec2(.3, 1.3), soft);
  c += uRight * dim * lamp(d, vec3(.93, .1, -.35), vec3(-.352, 0., -.936), vec2(.26, 1.2), soft);
  return c;
}
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(uEye - vW);
  float metal = uMat.x, rough = uMat.y;
  vec3 col = uCol;
  float shade = 1.;
  ${inst ? 'col = vCol.rgb;' : ''}
  if (uMat.z > 0.) {
    float t = clamp(vUv.y * 1.1 - .05 + (vUv.x - .5) * -.25, 0., 1.);
    vec3 g = mix(mix(vec3(.38, .66, .03), vec3(.005, .33, .24), smoothstep(.05, .5, t)), vec3(.01, .16, .82), smoothstep(.42, .85, t));
    col = mix(col, g, uMat.z);
  }
  if (uHasTex > .5) {
    vec4 t = texture(uTex, vUv);
    col = mix(col, uInk, t.r);
    col = mix(col, vec3(.38, .66, .03), t.g);
    rough = mix(rough, .32, max(t.r, t.g));
    shade = t.a;
    ${fine ? `if (uFx.x > 0.) {
      vec3 px = dFdx(vW), py = dFdy(vW);
      float hx = texture(uTex, vUv + dFdx(vUv)).b - t.b, hy = texture(uTex, vUv + dFdy(vUv)).b - t.b;
      vec3 a = cross(py, N), b = cross(N, px);
      float det = dot(px, a);
      N = normalize(abs(det) * N - uFx.x * sign(det) * (hx * a + hy * b));
    }` : ''}
  }
  ${fine ? `if (uMat.w > 0.) {
    float r = length(vL.yz) * 140.;
    float w = sin(r) * .5 + sin(r * 2.7 + 1.) * .3 + sin(r * 6.1) * .2;
    rough = clamp(rough + w * .05 * uMat.w, .04, 1.);
  }` : ''}
  float nv = clamp(dot(N, V), 0., 1.);
  vec3 R = reflect(-V, N);
  vec3 f0 = mix(vec3(.045), col, metal);
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  // Soft daylight for matt surfaces.
  float up = N.y * .5 + .5;
  vec3 light = uAmb * mix(.3, 1.35, up);
  light += uKey * .17 * max(0., dot(N, vec3(.12, .8, .59)));
  light += uLeft * .1 * max(0., dot(N, vec3(-.94, .18, .29)));
  light += uRight * .1 * max(0., dot(N, vec3(.93, .1, -.35)));
  vec3 c = col * (1. - metal) * light + studio(R, rough) * F;
  c = c * shade + uGlow;
  c = pow(film(c), vec3(1. / 2.2));
  float a = uFx.y * (1. - smoothstep(uFx.z, uFx.w, distance(uEye, vW)));
  if (uFlip < 0.) a *= .34 * exp(-max(0., vW.y) * 1.5);
  o = vec4(c * a, a);
}`;

/** Soft round shadows, drawn as flat discs on the floor. */
export const BLOB_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec2 aPos;
layout(location=3) in vec4 iPos;   // x, y, z, turn
layout(location=4) in vec4 iScl;   // half width, half depth, strength, softness
uniform mat4 uVP, uM;
out vec2 vP; out vec2 vS;
void main() {
  vec2 q = aPos * iScl.xy;
  float c = cos(iPos.w), s = sin(iPos.w);
  vP = aPos; vS = iScl.zw;
  gl_Position = uVP * uM * vec4(iPos.x + c * q.x + s * q.y, iPos.y, iPos.z - s * q.x + c * q.y, 1.);
}`;
export const BLOB_FRAG = `#version 300 es
precision mediump float;
in vec2 vP; in vec2 vS; out vec4 o;
uniform vec3 uCol;
void main() {
  float d = length(max(abs(vP) - vec2(1. - vS.y), 0.)) / vS.y;
  float a = vS.x * pow(clamp(1. - d, 0., 1.), 1.7);
  o = vec4(uCol * a, a);
}`;

/** Chalk dust. Every speck moves on the graphics chip. */
export const DUST_VERT = `#version 300 es
precision highp float;
layout(location=0) in vec4 aSeed;
uniform mat4 uVP; uniform float uTime, uSize; uniform vec3 uBox;
out float vA;
void main() {
  vec3 p = aSeed.xyz * uBox;
  p.x += sin(uTime * .13 + aSeed.w * 40.) * .5;
  p.y = mod(p.y + uTime * (.05 + aSeed.w * .09) + uBox.y, uBox.y * 2.) - uBox.y;
  p.z += cos(uTime * .11 + aSeed.w * 25.) * .4;
  gl_Position = uVP * vec4(p, 1.);
  float d = gl_Position.w;
  gl_PointSize = clamp(uSize * (.35 + aSeed.w) / d, 1., 26.);
  vA = (.25 + .5 * aSeed.w) * (1. - smoothstep(.6, 1., abs(p.y) / uBox.y)) * smoothstep(.4, 2., d);
}`;
export const DUST_FRAG = `#version 300 es
precision mediump float;
in float vA; out vec4 o;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float a = vA * (1. - smoothstep(.1, 1., d)) * .55;
  o = vec4(vec3(.8, .9, 1.) * a, a * .4);
}`;
