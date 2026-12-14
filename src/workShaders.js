// GLSL for the projects spiral: the curved cards and the light they wind back into.

export const cardVertex = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const cardFragment = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform vec3 uColor;
uniform vec3 uStage;
uniform vec3 uLit;
uniform vec3 uCore;
uniform float uAlpha;
uniform float uFog;
uniform float uHover;
uniform float uGlint;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;

float roundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}

void main() {
  vec2 size = vec2(2.5, 1.5625);
  float d = roundBox((vUv - 0.5) * size, size * 0.5, 0.085);
  float aa = fwidth(d) * 1.2;
  float cover = 1. - smoothstep(-aa, 0., d);
  if (cover * uAlpha < 0.002) discard;

  vec3 col;
  if (gl_FrontFacing) {
    col = mix(uColor, texture2D(uMap, vUv).rgb, uHasMap);
  } else {
    col = uColor * 0.58;
  }

  vec3 N = normalize(gl_FrontFacing ? vNormal : -vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  float facing = clamp(dot(N, V), 0., 1.);
  col *= 0.84 + 0.16 * facing;
  float edge = smoothstep(-0.05, 0., d);
  float fres = pow(1. - facing, 3.);
  float lamb = max(dot(N, normalize(uCore - vWorld)), 0.);
  col += uLit * (edge * 0.3 + fres * 0.22) * (0.35 + lamb);

  if (uGlint > -0.4 && uGlint < 1.6) {
    float g = vUv.x * 0.85 + vUv.y * 0.4 - uGlint;
    col += uLit * 0.2 * exp(-60. * g * g);
  }
  col += uHover * 0.035;
  col = mix(col, uStage, uFog);
  gl_FragColor = vec4(col, cover * uAlpha);
}
`;

// A full-screen triangle drawn additively over the portrait: a soft halo, slow rays and
// thin rings around the point the spiral winds into.
export const coreVertex = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0., 1.);
}
`;

export const coreFragment = /* glsl */ `
uniform vec2 uCorePx;
uniform vec2 uRes;
uniform float uSpin;
uniform float uDisp;
uniform float uTravel;
uniform float uOpen;
uniform float uVis;
uniform vec3 uAccent;
uniform vec3 uCream;

void main() {
  vec2 p = (gl_FragCoord.xy - uCorePx) / uRes.y;
  float r = length(p);
  float a = atan(p.y, p.x);
  float S = uSpin * 2. + uDisp * 0.15;
  float rays = pow((0.5 + 0.5 * sin(9. * a + 2. * S)) * (0.5 + 0.5 * sin(23. * a - 3. * S + 1.7)), 3.)
    * exp(-2.4 * r) * smoothstep(0., 0.14, r);
  float rings = pow(1. - abs(fract(log(r + 0.001) * 2.4 - uTravel) - 0.5) * 2., 22.)
    * smoothstep(0.06, 0.35, r) * exp(-1.1 * r);
  float halo = exp(-5.2 * r);
  float core = exp(-260. * r * r);
  vec3 tint = mix(uCream, uAccent, 0.5);
  vec3 col = tint * (halo * 0.13 + rays * 0.09) + uCream * rings * 0.045 + uCream * core * 0.4;
  gl_FragColor = vec4(col * uVis * (1. - uOpen * 0.6), 1.);
}
`;
