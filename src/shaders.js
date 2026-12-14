// GLSL for the three Points objects (spec sections 7 and 8).

export const bustVertex = /* glsl */ `
uniform float uTime;
uniform float uAssemble;
uniform float uSize;
uniform float uGlint;
uniform float uShine;
uniform vec2 uHead;
uniform vec3 uLight;
uniform vec3 uCenter;
uniform vec2 uSpread;
uniform float uFade;
uniform float uDim;

attribute float aRand;
attribute float aPart;
attribute vec2 aShade;

varying float vB;
varying float vA;
varying float vShine;
varying float vGlint;
varying float vLens;

mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }

void main() {
  // 1. head turn: full at the head, 25% at the shoulders, about (0, -1, 0)
  float head = smoothstep(-1.3, -0.6, position.y);
  mat3 turn = rotY(uHead.x * (0.25 + 0.75 * head)) * rotX(uHead.y * head);
  vec3 pivot = vec3(0., -1., 0.);
  vec3 home = turn * (position - pivot) + pivot;
  vec3 n = normalize(turn * normal);

  // 2. breathing
  vec3 p = home + n * sin(uTime * 1.4 + aRand * 60.) * 0.006;

  // 3. entrance: from a slowly drifting scatter across the whole screen
  float r2 = fract(sin(aRand * 91.7) * 43758.5453);
  float h1 = fract(sin(aRand * 127.1) * 43758.5453);
  float h2 = fract(sin(aRand * 311.7) * 43758.5453);
  float t = clamp((uAssemble - aRand * 0.45) / 0.55, 0., 1.);
  float e = t < 0.5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.;
  vec3 start = uCenter + vec3((h1 - 0.5) * uSpread.x, (h2 - 0.5) * uSpread.y, (r2 - 0.5) * 3.)
    + vec3(sin(uTime * 0.3 + aRand * 50.), cos(uTime * 0.25 + aRand * 70.), 0.) * 0.08;
  p = mix(start, p, e)
    + vec3(sin(aRand * 40. + uTime * 0.3), cos(aRand * 31.), 0.9 + r2 * 1.4) * sin(e * 3.14159265) * 0.45;

  vec4 world = modelMatrix * vec4(p, 1.);
  vec4 mv = viewMatrix * world;

  // 4. light terms
  vec3 toLight = uLight - world.xyz;
  float lit = max(dot(n, normalize(toLight)), 0.) / (1. + dot(toLight, toLight) * 0.32);
  float key = max(dot(n, normalize(vec3(-0.5, 0.6, 0.7))), 0.);
  float facing = normalize(normalMatrix * n).z;
  float rim = pow(1. - abs(facing), 3.);

  // 5. brightness
  float b = 0.3 + key * 0.22 + lit * 1.5 + rim * 0.14;
  b *= mix(0.55, 1., smoothstep(-0.3, 0.25, facing));

  // 6. depth
  float ridge = aShade.x;
  float thin = aShade.y;
  b *= ridge > 0. ? 1. + ridge * 0.7 : 1. + ridge * 0.5;
  b += thin * (0.26 + key * 0.3);

  // 7. parts
  float isLeaf = step(1.5, aPart) * step(aPart, 2.5);
  float isVisor = step(2.5, aPart);
  float isLens = step(3.5, aPart);
  b *= mix(1., 0.9, isLeaf);
  b *= mix(1., 0.78, isVisor);
  b *= mix(1., 0.7, isLens);
  b *= 0.7 + r2 * 0.5;

  // 8. glint (leaf + visor only), on the home x
  float glint = step(1.5, aPart) * smoothstep(0.09, 0., abs(position.x - uGlint));
  b += glint * 1.2;

  // 9. shine band on the turned home position
  float band = home.y - home.x * 0.5 - uShine;
  float shine = exp(-band * band * 4.);
  b += shine * 1.3;

  vB = b;
  vA = mix(0.55, 1., e) * uFade * uDim;
  vShine = shine;
  vGlint = glint;
  vLens = isLens;

  gl_PointSize = uSize * (0.45 + r2 * r2 * 1.3) * (1. + shine * 0.6) / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const bustFragment = /* glsl */ `
uniform vec3 uInk;
uniform vec3 uBlue;
uniform vec3 uCream;
varying float vB;
varying float vA;
varying float vShine;
varying float vGlint;
varying float vLens;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float a = exp(-16. * r * r) * vA;
  vec3 ink = mix(uInk, uCream, vShine * 0.6);
  ink = mix(ink, uBlue, 0.6 * vLens);
  ink = mix(ink, uBlue, vGlint * 0.7);
  gl_FragColor = vec4(ink * vB * a, 1.);
}
`;

export const lightVertex = /* glsl */ `
uniform vec3 uLight;
uniform float uOn;
uniform float uDpr;
void main() {
  vec4 mv = viewMatrix * vec4(uLight, 1.);
  gl_PointSize = 240. * uDpr * uOn / -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const lightFragment = /* glsl */ `
uniform float uOn;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.;
  if (r > 1.) discard;
  float v = smoothstep(0.14, 0.08, r) + exp(-4. * r) * 0.45 + exp(-12. * r) * 0.7;
  gl_FragColor = vec4(vec3(v * uOn), 1.);
}
`;

export const dustVertex = /* glsl */ `
uniform float uTime;
uniform float uOn;
uniform float uDpr;
attribute float aRand;
varying float vB;
void main() {
  float y = mod(position.y + uTime * (0.03 + aRand * 0.05) + 6., 12.) - 6.;
  vec3 p = vec3(position.x + sin(uTime * 0.2 + aRand * 40.) * 0.15, y, position.z);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_PointSize = 22. * uDpr * (0.5 + aRand) / -mv.z;
  gl_Position = projectionMatrix * mv;
  vB = (0.1 + aRand * 0.18) * uOn;
}
`;

export const dustFragment = /* glsl */ `
uniform vec3 uInk;
varying float vB;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  gl_FragColor = vec4(uInk * vB * exp(-16. * r * r), 1.);
}
`;
