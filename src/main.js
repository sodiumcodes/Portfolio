// Scene, timeline and interaction. The dots appear scattered straight away, the model
// downloads and is turned into dots in a Web Worker, then the dots fly in and form the bust.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  bustFragment,
  bustVertex,
  dustFragment,
  dustVertex,
  lightFragment,
  lightVertex,
} from './shaders.js';
import { renderAbout, renderAchievements, renderContact, renderHero, revealOnScroll } from './sections.js';
import { initMenu } from './menu.js';
import { initSnap } from './snap.js';
import { createWork } from './work.js';

const MODEL_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261115_071021_742152ba-5554-4270-9dc5-286bcff36a1a.glb';
const TAN15 = Math.tan(THREE.MathUtils.degToRad(15));
const TARGET = new THREE.Vector3(0, -0.15, 0);

const body = document.body;
const stage = document.querySelector('.stage');
const status = document.querySelector('.status');
// Windows' "Animation effects" off (and similar settings) turns this on. We then keep the
// one-off entrance and the cursor-driven head turn (the visitor controls those), and drop
// everything that moves on its own forever: breathing, drift, orbit, light sweep, glints.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Fewer dots on phones and low-core machines; a cap on pixel density everywhere.
const coarse = matchMedia('(hover: none)').matches;
const lowPower = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const DOTS = lowPower ? 24000 : 40000;
// Fewer dots than the spec's 66,000, so each one is drawn a little larger.
const SIZE = 26 * Math.sqrt(66000 / DOTS) * 0.85;
let dpr = Math.min(devicePixelRatio, lowPower ? 1.25 : 1.5);

/** Raw sRGB values: the shaders write colours straight to the screen. */
const srgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Sections written from content.js ----------
renderHero();
renderAbout();
renderAchievements();
renderContact();
initMenu();
initSnap();
revealOnScroll();

// ---------- Renderer and scene ----------
// One renderer for the whole site: the portrait first, then the projects spiral over it.
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
} catch (error) {
  console.error(error);
}
const work = createWork({ renderer, coarse, reduced });
if (!renderer) {
  status.hidden = false;
  body.dataset.phase = 'ready';
  throw new Error('WebGL is not available');
}
renderer.setPixelRatio(dpr);
renderer.setClearColor('#0f110d');
renderer.autoClear = false;
stage.append(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

function addPoints(geometry, vertexShader, fragmentShader, uniforms) {
  const points = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  points.frustumCulled = false;
  scene.add(points);
  uniforms.points = points;
  return uniforms;
}

// The bust starts as scattered placeholders; real positions arrive from the worker.
const bustGeo = new THREE.BufferGeometry();
const rands = Float32Array.from({ length: DOTS }, Math.random);
const flatNormals = new Float32Array(DOTS * 3);
for (let i = 0; i < DOTS; i++) flatNormals[i * 3 + 2] = 1;
bustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DOTS * 3), 3));
bustGeo.setAttribute('normal', new THREE.BufferAttribute(flatNormals, 3));
bustGeo.setAttribute('aRand', new THREE.BufferAttribute(rands, 1));
bustGeo.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(DOTS).fill(1), 1));
bustGeo.setAttribute('aShade', new THREE.BufferAttribute(new Float32Array(DOTS * 2), 2));

const ink = srgb('#c9d4b8');
const bust = addPoints(bustGeo, bustVertex, bustFragment, {
  uTime: { value: 0 },
  uAssemble: { value: 0 },
  uFade: { value: 0 },
  uDim: { value: 1 },
  uSize: { value: SIZE * dpr },
  uGlint: { value: -9 },
  uShine: { value: 99 },
  uHead: { value: new THREE.Vector2() },
  uLight: { value: new THREE.Vector3(-1.4, 1.2, 1.6) },
  uCenter: { value: TARGET.clone() },
  uSpread: { value: new THREE.Vector2(8, 5) },
  uInk: { value: ink },
  uBlue: { value: srgb('#7fa8a3') },
  uCream: { value: srgb('#f0e5c8') },
});

const lightGeo = new THREE.BufferGeometry();
lightGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
const light = addPoints(lightGeo, lightVertex, lightFragment, {
  uLight: bust.uLight,
  uOn: { value: 0 },
  uDpr: { value: dpr },
});

const DUST = lowPower ? 450 : 900;
const dustPos = new Float32Array(DUST * 3);
for (let i = 0; i < DUST; i++) {
  dustPos[i * 3] = THREE.MathUtils.randFloat(-9, 9);
  dustPos[i * 3 + 1] = THREE.MathUtils.randFloat(-6, 6);
  dustPos[i * 3 + 2] = THREE.MathUtils.randFloat(-6, 2);
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
dustGeo.setAttribute('aRand', new THREE.BufferAttribute(Float32Array.from({ length: DUST }, Math.random), 1));
const dust = addPoints(dustGeo, dustVertex, dustFragment, {
  uTime: { value: 0 },
  uOn: { value: 0 },
  uDpr: { value: dpr },
  uInk: { value: ink },
});

function setPixelRatio(next) {
  dpr = next;
  renderer.setPixelRatio(dpr);
  bust.uSize.value = SIZE * dpr;
  light.uDpr.value = dpr;
  dust.uDpr.value = dpr;
}

let viewW = 1;
const aboutEl = document.querySelector('.about');
const workEl = document.querySelector('.work');
const achieveEl = document.querySelector('.achieve');
const contactEl = document.querySelector('.contact');

// The top bar marks the section on screen.
const NAV = { about: '#about', work: '#work', achieve: '#achievements', contact: '#contact' };
const navLinks = document.querySelectorAll('.nav a[href^="#"], .menu a[href^="#"]');

// How visible the portrait is at each point down the page (owner's numbers): it fades as you
// scroll but stays at 60 % or more through the last project, 50 % behind Achievements and
// 30 % behind Contact. Linear in between, keyed to where each section starts.
function figureLevel() {
  const top = (el) => el.getBoundingClientRect().top + scrollY;
  const lastCard = top(workEl) + workEl.offsetHeight - workEl.firstElementChild.offsetHeight;
  const pts = [
    [0, 1],
    [top(aboutEl), 0.75],
    [top(workEl), 0.65],
    [lastCard, 0.6],
    [top(achieveEl), 0.5],
    [top(contactEl), 0.3],
  ];
  const y = scrollY;
  if (y <= 0) return 1;
  for (let i = 1; i < pts.length; i++) {
    const [y1, v1] = pts[i];
    const [y0, v0] = pts[i - 1];
    if (y <= y1) return v0 + (v1 - v0) * clamp((y - y0) / Math.max(1, y1 - y0), 0, 1);
  }
  return pts[pts.length - 1][1];
}
function resize() {
  const w = innerWidth;
  const h = innerHeight;
  renderer.setSize(w, h, false);
  const aspect = w / h;
  const dist = Math.max(2.35 / TAN15, 1.7 / (TAN15 * aspect));
  camera.aspect = aspect;
  camera.position.set(TARGET.x, TARGET.y, dist);
  camera.lookAt(TARGET);
  camera.updateProjectionMatrix();
  const viewH = 2 * dist * TAN15;
  viewW = viewH * aspect;
  bust.uSpread.value.set(viewH * aspect * 1.05, viewH * 1.05);
}
resize();
addEventListener('resize', resize);

// ---------- Pointer ----------
const ndc = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);
const hit = new THREE.Vector3();
const lightTarget = new THREE.Vector3();
const head = new THREE.Vector2();
let hasPointer = false;
let lastTouch = 0;
function onPointer(e) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  hasPointer = true;
  lastTouch = e.pointerType === 'touch' ? performance.now() : 0;
}
addEventListener('pointermove', onPointer, { passive: true });
addEventListener('pointerdown', onPointer, { passive: true });
document.documentElement.addEventListener('pointerleave', () => (hasPointer = false));
addEventListener('blur', () => (hasPointer = false));

// ---------- Timeline ----------
const t0 = performance.now();
let last = t0;
let assembleAt = null; // seconds, set when the dots are ready
let ready = false;
let glint = { min: 0, max: 0 };
let slowFrames = 0;
let lightOn = 0;
let sampledFrames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = (now - t0) / 1000;
  const motion = !reduced;

  bust.uTime.value = motion ? t : 0;
  dust.uTime.value = motion ? t : 0;
  bust.uFade.value = Math.min(1, t / 0.8);

  const ta = assembleAt === null ? -1 : t - assembleAt; // time since assembly began
  const assemble = assembleAt === null ? 0 : Math.min(1, ta / 2.6);
  bust.uAssemble.value = assemble;
  if (!ready && assemble > 0.55) {
    ready = true;
    body.dataset.phase = 'ready';
  }

  lightOn += (Math.min(1, 1.6 * assemble) - lightOn) * ease(dt, 4);
  dust.uOn.value += (1 - dust.uOn.value) * ease(dt, 0.8);
  if (motion) {
    const s = (ta - 2.34) / 2.2;
    bust.uShine.value = s >= 0 && s <= 1 ? 2.8 - (1 - (1 - s) ** 2) * 7.4 : 99;
    const k = (ta - 4.6) % 4.2;
    bust.uGlint.value =
      ta >= 4.6 && k < 0.9 ? glint.min - 0.15 + (k / 0.9) * (glint.max - glint.min + 0.3) : -9;
  }

  // The light sits right under the cursor and the head turns clearly towards it.
  const touchStale = lastTouch && now - lastTouch > 1500;
  let hx;
  let hy;
  let headRate;
  let lightRate;
  if (hasPointer && !touchStale) {
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(plane, hit)) lightTarget.copy(hit);
    hx = 0.85 * ndc.x;
    hy = 0.35 * ndc.y;
    headRate = 6;
    lightRate = 18;
  } else {
    // No cursor: the light drifts around and the head follows it (held still under reduced motion).
    const ot = motion ? t : 0;
    lightTarget.set(1.9 * Math.sin(0.45 * ot), 0.5 + 0.8 * Math.cos(0.33 * ot), 2.6);
    hx = 0.35 * Math.sin(0.45 * ot);
    hy = 0.12 * Math.cos(0.33 * ot);
    headRate = 1.5;
    lightRate = 5;
  }
  bust.uLight.value.lerp(lightTarget, ease(dt, lightRate));
  head.x += (hx - head.x) * ease(dt, headRate);
  head.y += (hy - head.y) * ease(dt, headRate);
  bust.uHead.value.set(head.x, -head.y);

  // Below the landing the portrait stays as the background: it moves aside for About,
  // dims behind the projects, and keeps following the cursor everywhere.
  const vh = innerHeight;
  const k1 = clamp(scrollY / (vh * 0.9), 0, 1);
  work.update(dt, t, now);
  const wv = work.visibility;
  const dim = figureLevel() * (1 - work.openAmount * 0.6);
  bust.uDim.value += (dim - bust.uDim.value) * ease(dt, 8);
  light.uOn.value = lightOn * (1 - 0.55 * wv) * (1 - work.openAmount * 0.7);
  const near = (el) => el.getBoundingClientRect().top < vh * 0.5;
  const section = near(contactEl)
    ? 'contact'
    : near(achieveEl)
      ? 'achieve'
      : wv > 0.5
        ? 'work'
        : k1 > 0.5
          ? 'about'
          : 'hero';
  if (body.dataset.section !== section) {
    body.dataset.section = section;
    for (const a of navLinks) {
      if (a.hash === NAV[section]) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  }

  renderer.clear();
  renderer.render(scene, camera);
  work.render();

  // If frames are slow once things settle, drop to 1x pixels (the biggest single cost).
  if (assemble >= 1 && dpr > 1 && sampledFrames < 120) {
    sampledFrames++;
    if (dt > 1 / 40) slowFrames++;
    if (sampledFrames === 120 && slowFrames > 40) setPixelRatio(1);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------- Load the model, build the dots in a worker ----------
function meshArrays(gltfScene) {
  gltfScene.updateMatrixWorld(true);
  let mesh = null;
  gltfScene.traverse((o) => {
    if (!mesh && o.isMesh) mesh = o;
  });
  if (!mesh) throw new Error('No mesh in the model');
  const geometry = mesh.geometry.clone();
  geometry.applyMatrix4(mesh.matrixWorld);
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const copy = (attr) => {
    const out = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; i++) {
      out[i * 3] = attr.getX(i);
      out[i * 3 + 1] = attr.getY(i);
      out[i * 3 + 2] = attr.getZ(i);
    }
    return out;
  };
  return {
    positions: copy(geometry.attributes.position),
    normals: copy(geometry.attributes.normal),
    index: geometry.index ? Uint32Array.from(geometry.index.array) : null,
  };
}

function buildInWorker(mesh) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./dots.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) reject(new Error(data.error));
      else resolve(data);
    };
    worker.onerror = (e) => {
      worker.terminate();
      reject(e.error ?? new Error(e.message));
    };
    const transfer = [mesh.positions.buffer, mesh.normals.buffer];
    if (mesh.index) transfer.push(mesh.index.buffer);
    worker.postMessage({ mesh, total: DOTS }, transfer);
  });
}

(async () => {
  try {
    const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
    const dots = await buildInWorker(meshArrays(gltf.scene));
    bustGeo.setAttribute('position', new THREE.BufferAttribute(dots.positions, 3));
    bustGeo.setAttribute('normal', new THREE.BufferAttribute(dots.normals, 3));
    bustGeo.setAttribute('aPart', new THREE.BufferAttribute(dots.parts, 1));
    bustGeo.setAttribute('aShade', new THREE.BufferAttribute(dots.shades, 2));
    bustGeo.setDrawRange(0, dots.count);
    glint = { min: dots.glintMin, max: dots.glintMax };
    assembleAt = (performance.now() - t0) / 1000;
  } catch (error) {
    console.error(error);
    status.hidden = false;
  }
})();
