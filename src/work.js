// The projects spiral: curved cards on a 3D spiral that winds back into a point of light.
// Scrolling flies the spiral forward one card at a time; clicking a card flies it into a
// panel on the left while its case study rises in on the right. Drawn with the portrait's
// renderer. The section slides in from the right while the intro slides out to the left.
import { runway, scrollToY, slideLength } from './snap.js';
import * as THREE from 'three';
import { projects } from './content.js';
import { cardFragment, cardVertex, coreFragment, coreVertex } from './workShaders.js';

const N = projects.length;
const CARD_W = 2.5;
const CARD_H = 1.5625;
const RIGS = {
  wide: { ax: 1.05, ay: -0.8, r: 2.8, step: 0.8, dz: 1.35, z0: -5.4, tilt: 0.86, th0: 2.75, dir: -1, fov: 50 },
  tall: { ax: 0.45, ay: -0.75, r: 2.1, step: 0.82, dz: 1.4, z0: -6.4, tilt: 0.95, th0: 1.95, dir: -1, fov: 64 },
};

const pad = (i) => String(i + 1).padStart(2, '0');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const inOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const outQuart = (t) => 1 - (1 - t) ** 4;
const srgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const chevron = (d) =>
  `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d === 'prev' ? 'M12 4.5 6.5 10l5.5 5.5' : 'M8 4.5l5.5 5.5L8 15.5'}"/></svg>`;

// ---------- Card art: a 1024 x 640 canvas per card ----------
const SERIF = '"Instrument Serif", Georgia, serif';
const SANS = 'Geist, system-ui, sans-serif';
const MONO = '"Geist Mono", ui-monospace, monospace';

function fit(ctx, lines, font, start, maxW) {
  let size = start;
  for (; size > 14; size -= 2) {
    ctx.font = font(size);
    if (lines.every((l) => ctx.measureText(l).width <= maxW)) break;
  }
  return size;
}

function coverImage(ctx, img, x, y, w, h, r, fy) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  const s = Math.max(w / img.width, h / img.height);
  const iw = img.width * s;
  const ih = img.height * s;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) * fy, iw, ih);
  ctx.restore();
}

/** The project name with a ring dot before it. */
function label(ctx, p, x, y, size, color, holeColor, align = 'left') {
  ctx.font = `600 ${size}px ${SANS}`;
  const tw = ctx.measureText(p.title).width;
  const R = size * 0.36;
  const gap = size * 0.42;
  const sx = align === 'right' ? x - (R * 2 + gap + tw) : x;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(sx + R, y, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = holeColor;
  ctx.beginPath();
  ctx.arc(sx + R, y, R * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.fillText(p.title, sx + R * 2 + gap, y + size * 0.04);
  ctx.textBaseline = 'alphabetic';
  return R * 2 + gap + tw;
}

function drawCard(ctx, p, img) {
  const W = 1024;
  const H = 640;
  const lines = p.headline.split(/\s*\/\s*/);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = p.color;
  ctx.fillRect(0, 0, W, H);
  const serif = (s) => `400 ${s}px ${SERIF}`;

  if (p.layout === 'band' && img) {
    coverImage(ctx, img, 30, 168, W - 60, H - 168 - 30, 20, p.fy);
    const s = fit(ctx, lines, serif, 74, 620);
    const lh = s * 0.94;
    const top = (168 - lines.length * lh) / 2;
    ctx.fillStyle = p.ink;
    lines.forEach((l, i) => ctx.fillText(l, 42, top + s * 0.78 + i * lh));
    label(ctx, p, W - 40, 64, 30, p.ink, p.color, 'right');
  } else if (p.layout === 'side' && img) {
    coverImage(ctx, img, 250, 30, W - 280, H - 60, 20, p.fy);
    const up = lines.map((l) => l.toUpperCase());
    let s = fit(ctx, up, serif, 112, 560);
    s = Math.min(s, Math.floor(196 / (up.length * 0.9)));
    ctx.save();
    ctx.translate(38, 606);
    ctx.rotate(-Math.PI / 2);
    ctx.font = serif(s);
    ctx.fillStyle = p.ink;
    up.forEach((l, i) => ctx.fillText(l, 0, s * 0.8 + i * s * 0.9));
    ctx.restore();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 18;
    label(ctx, p, W - 56, 74, 30, '#f0e5c8', 'rgba(0,0,0,0.35)', 'right');
    ctx.shadowBlur = 0;
  } else if (p.layout === 'full' && img) {
    coverImage(ctx, img, 18, 18, W - 36, H - 36, 22, p.fy);
    const g = ctx.createLinearGradient(0, H * 0.38, 0, H);
    g.addColorStop(0, 'rgba(10,12,9,0)');
    g.addColorStop(1, 'rgba(10,12,9,0.72)');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(18, 18, W - 36, H - 36, 22);
    ctx.clip();
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const s = fit(ctx, lines, serif, 84, 760);
    const lh = s * 0.92;
    ctx.fillStyle = '#f0e5c8';
    lines.forEach((l, i) => ctx.fillText(l, 58, H - 62 - (lines.length - 1 - i) * lh));
    ctx.font = `600 30px ${SANS}`;
    const w = ctx.measureText(p.title).width + 70 + 12;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.roundRect(W - 40 - w, 40, w, 54, 27);
    ctx.fill();
    label(ctx, p, W - 40 - w + 24, 67, 30, p.ink, p.color);
  } else {
    // dots: a quiet field of dots, the site's own material, instead of a photo
    ctx.fillStyle = p.ink;
    for (let y = 26; y < H; y += 22) {
      for (let x = 26; x < W; x += 22) {
        const f =
          0.5 + 0.5 * Math.sin(x * 0.012 + Math.sin(y * 0.016) * 2.2) * Math.cos(y * 0.01 - x * 0.004);
        const fade = smooth(0.15, 1, (x / W) * 0.7 + (1 - y / H) * 0.6);
        const r = (0.6 + f * 3.4) * fade;
        if (r < 0.35) continue;
        ctx.globalAlpha = 0.18 + 0.5 * f * fade;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    const s = fit(ctx, lines, serif, 92, 700);
    const lh = s * 0.92;
    lines.forEach((l, i) => ctx.fillText(l, 52, H - 56 - (lines.length - 1 - i) * lh));
    ctx.font = `500 15px ${MONO}`;
    ctx.globalAlpha = 0.75;
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
    ctx.fillText(p.stack.join('  ·  ').toUpperCase(), 54, 70);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.globalAlpha = 1;
    label(ctx, p, W - 48, 64, 30, p.ink, p.color, 'right');
  }
}

// ---------- The section ----------
export function createWork({ renderer, coarse, reduced }) {
  const body = document.body;
  const section = document.querySelector('.work');
  const stageEl = section.querySelector('.work-stage');
  const caption = section.querySelector('.caption');
  const meter = section.querySelector('.meter');
  const caseEl = section.querySelector('.case');
  const follow = document.querySelector('.follow');
  const live = document.getElementById('live');

  document.documentElement.style.setProperty('--n', N);
  section.closest('.journey').dataset.cards = N;
  stageEl.setAttribute(
    'aria-label',
    `${N} projects. Scroll or use the arrow keys to move through them, Enter to open the one in front.`,
  );

  // Caption: rolling counter, meta line, hint, big title
  caption.innerHTML = `
    <div class="counter" aria-hidden="true">
      <span class="roll"><span class="roll-strip">${projects.map((_, i) => `<span>${pad(i)}</span>`).join('')}</span></span>
      <span class="of">/ ${String(N).padStart(2, '0')}</span>
    </div>
    <div class="stack meta-stack">${projects
      .map((p) => `<p>${esc([p.kind, ...p.stack].join(' · '))}</p>`)
      .join('')}</div>
    <p class="work-hint">Scroll to travel · click a card to open</p>
    <div class="stack title-stack">${projects
      .map((p) => `<h3><span class="dot" style="background:${p.accent}"></span>${esc(p.title)}</h3>`)
      .join('')}</div>`;
  const strip = caption.querySelector('.roll-strip');
  const metas = [...caption.querySelectorAll('.meta-stack > p')];
  const titles = [...caption.querySelectorAll('.title-stack > h3')];
  const hint = caption.querySelector('.work-hint');

  meter.innerHTML = `
    <div class="ticks">${projects
      .map(
        (p, i) =>
          `<button class="tick" type="button" style="--c:${p.accent}" aria-label="Go to ${esc(p.title)}"><span class="tip">${esc(p.title)}</span></button>`,
      )
      .join('')}</div>
    <div class="bar"><i></i></div>`;
  const ticks = [...meter.querySelectorAll('.tick')];
  const barFill = meter.querySelector('.bar i');
  const narrowBar = matchMedia('(max-width: 760px)');

  caseEl.innerHTML = `
    <div class="case-slot"></div>
    <div class="case-panel"></div>
    <button class="round case-close" type="button" aria-label="Close project">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg>
    </button>`;
  const slotEl = caseEl.querySelector('.case-slot');
  const panel = caseEl.querySelector('.case-panel');
  const closeBtn = caseEl.querySelector('.case-close');

  // ---------- State ----------
  let rig = RIGS.wide;
  let current = -1;
  let openIdx = null;
  let hoverIdx = null;
  let started = false;
  let target = 0;
  let disp = 0;
  let warp = 0;
  let spin = 0;
  let travel = 0;
  let openAmt = 0;
  let visibility = 0;
  let visible = false;
  const look = new THREE.Vector2();
  const ptr = new THREE.Vector2();
  let ptrIn = false;
  const client = { x: -999, y: -999 };
  const followPos = { x: -999, y: -999 };
  const accent = srgb(projects[0].accent);

  function scrollToCard(i, behavior = 'smooth') {
    const top = slideLength() + (clamp(i, 0, N - 1) / (N - 1)) * runway();
    if (behavior === 'instant') scrollTo({ top: Math.round(top), behavior: 'instant' });
    else scrollToY(Math.round(top));
  }

  // ---------- Fallback without WebGL: a plain scrolling row ----------
  if (!renderer) {
    const row = document.createElement('div');
    row.className = 'fallback';
    row.innerHTML = projects
      .map(
        (p, i) =>
          `<button type="button" data-i="${i}" style="--c:${p.color}" aria-label="Open ${esc(p.title)}">${
            p.image ? `<img src="${p.image}" alt="" loading="lazy">` : ''
          }</button>`,
      )
      .join('');
    section.append(row);
    row.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) openCase(Number(b.dataset.i));
    });
  }

  // ---------- Three.js ----------
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 120);
  const raycaster = new THREE.Raycaster();
  const stageColor = srgb('#0f110d');
  const litColor = new THREE.Vector3(1, 0.97, 0.9);
  const corePos = new THREE.Vector3();

  const coreMat = new THREE.ShaderMaterial({
    vertexShader: coreVertex,
    fragmentShader: coreFragment,
    uniforms: {
      uCorePx: { value: new THREE.Vector2() },
      uRes: { value: new THREE.Vector2(1, 1) },
      uSpin: { value: 0 },
      uDisp: { value: 0 },
      uTravel: { value: 0 },
      uOpen: { value: 0 },
      uVis: { value: 0 },
      uAccent: { value: accent },
      uCream: { value: srgb('#f0e5c8') },
    },
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const tri = new THREE.Mesh(triGeo, coreMat);
  tri.frustumCulled = false;
  tri.renderOrder = -1;
  scene.add(tri);

  const cards = projects.map((p) => {
    const geo = new THREE.PlaneGeometry(CARD_W, CARD_H, 40, 1);
    const pos = geo.attributes.position;
    const baseX = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) baseX[i] = pos.getX(i);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.7);
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    if (renderer) tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const mat = new THREE.ShaderMaterial({
      vertexShader: cardVertex,
      fragmentShader: cardFragment,
      uniforms: {
        uMap: { value: tex },
        uHasMap: { value: 0 },
        uColor: { value: srgb(p.color) },
        uStage: { value: stageColor },
        uLit: { value: litColor },
        uCore: { value: corePos },
        uAlpha: { value: 0 },
        uFog: { value: 0 },
        uHover: { value: 0 },
        uGlint: { value: 9 },
      },
      transparent: true,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { p, mesh, mat, geo, baseX, ctx, tex, k: -1, hover: 0, glint: 9, prog: 0, anim: null, roll: 1, alpha: 0 };
  });

  // Draw the art once the fonts are ready, then again when each photo arrives.
  const fontsReady = Promise.all([
    document.fonts.load(`400 80px ${SERIF}`),
    document.fonts.load(`600 30px ${SANS}`),
    document.fonts.load(`500 15px ${MONO}`),
  ]).catch(() => {});
  for (const c of cards) {
    const loadImg = c.p.image
      ? new Promise((res) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.decoding = 'async';
          img.onload = () => res(img);
          img.onerror = () => res(null);
          img.src = c.p.image;
        })
      : Promise.resolve(null);
    Promise.all([fontsReady, loadImg]).then(([, img]) => {
      drawCard(c.ctx, img ? c.p : { ...c.p, layout: 'dots' }, img);
      c.tex.needsUpdate = true;
      c.mat.uniforms.uHasMap.value = 1;
    });
  }

  function bend(c, k) {
    if (Math.abs(k - c.k) < 1e-4) return;
    c.k = k;
    const pos = c.geo.attributes.position;
    const nor = c.geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = c.baseX[i];
      if (k < 1e-4) {
        pos.setX(i, x);
        pos.setZ(i, 0);
        nor.setXYZ(i, 0, 0, 1);
      } else {
        const a = x * k;
        pos.setX(i, Math.sin(a) / k);
        pos.setZ(i, (1 - Math.cos(a)) / k);
        nor.setXYZ(i, -Math.sin(a), 0, Math.cos(a));
      }
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
  }

  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    rig = w / h < 0.85 ? RIGS.tall : RIGS.wide;
    camera.fov = rig.fov;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  // ---------- Caption and meter follow the displayed card ----------
  function setCurrent(i) {
    if (i === current) return;
    current = i;
    strip.style.translate = `0 ${-i * 1.3}em`;
    for (const list of [metas, titles]) {
      list.forEach((el, j) => {
        el.classList.toggle('on', j === i);
        el.classList.toggle('before', j < i);
        el.setAttribute('aria-hidden', String(j !== i));
      });
    }
    ticks.forEach((t, j) => {
      t.classList.toggle('on', j === i);
      if (j === i) t.setAttribute('aria-current', 'true');
      else t.removeAttribute('aria-current');
    });
  }
  setCurrent(0);

  // ---------- Case study ----------
  function fillPanel(i) {
    const p = projects[i];
    const items = [
      `<p class="case-kicker"><i></i>Project ${pad(i)} / ${String(N).padStart(2, '0')} · ${esc(p.kind)}</p>`,
      `<h3 class="case-title">${esc(p.title)}</h3>`,
      `<p class="case-summary">${esc(p.summary)}</p>`,
      `<ul class="case-points">${p.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`,
      p.stack.length
        ? `<div class="case-stack">${p.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join('')}</div>`
        : '',
      `<div class="case-actions">
        ${p.demo ? `<a class="link-pill solid" href="${p.demo}" target="_blank" rel="noopener">Live site <span class="arrow">↗</span></a>` : ''}
        ${p.repo ? `<a class="link-pill${p.demo ? '' : ' solid'}" href="${p.repo}" target="_blank" rel="noopener">Source <span class="arrow">↗</span></a>` : ''}
        <button class="round case-prev" type="button" aria-label="Previous project">${chevron('prev')}</button>
        <button class="round case-next" type="button" aria-label="Next project">${chevron('next')}</button>
      </div>`,
    ].filter(Boolean);
    panel.innerHTML = items.map((h, k) => h.replace(/^<(\w+) /, `<$1 style="--i:${k}" `)).join('');
    panel.style.setProperty('--c', p.accent);
    panel.scrollTop = 0;
    caseEl.setAttribute('aria-label', p.title);
    if (!renderer) {
      slotEl.innerHTML = p.image ? `<img src="${p.image}" alt="${esc(p.title)} screenshot">` : '';
    }
  }

  function animate(c, to) {
    c.anim = { from: c.prog, to, t0: performance.now(), dur: to ? 950 : 850, fn: to ? inOutCubic : outQuart };
  }

  function openCase(i) {
    i = ((i % N) + N) % N;
    if (openIdx === i) return;
    const prev = openIdx;
    openIdx = i;
    if (prev !== null) animate(cards[prev], 0);
    cards[i].roll = Math.random() < 0.5 ? -1 : 1;
    animate(cards[i], 1);
    scrollToCard(i, 'instant');
    target = i;
    fillPanel(i);
    caseEl.classList.remove('open');
    void caseEl.offsetWidth; // restart the staggered entrance when switching cases
    caseEl.classList.add('open');
    caseEl.inert = false;
    body.dataset.case = 'open';
    live.textContent = `Opened ${projects[i].title}`;
    if (prev === null) closeBtn.focus({ preventScroll: true });
  }

  function closeCase() {
    if (openIdx === null) return;
    animate(cards[openIdx], 0);
    openIdx = null;
    caseEl.classList.remove('open');
    caseEl.inert = true;
    delete body.dataset.case;
    stageEl.focus({ preventScroll: true });
  }

  closeBtn.addEventListener('click', closeCase);
  panel.addEventListener('click', (e) => {
    if (e.target.closest('.case-prev')) openCase(openIdx - 1);
    else if (e.target.closest('.case-next')) openCase(openIdx + 1);
  });
  caseEl.addEventListener('click', (e) => {
    if (e.target === caseEl || e.target === slotEl) closeCase();
  });
  ticks.forEach((t, i) => t.addEventListener('click', () => scrollToCard(i, 'smooth')));

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeCase();
      return;
    }
    if (openIdx !== null && (e.key === 'ArrowRight' || e.key === 'ArrowDown')) {
      e.preventDefault();
      openCase(openIdx + 1);
    } else if (openIdx !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
      e.preventDefault();
      openCase(openIdx - 1);
    }
  });
  stageEl.addEventListener('keydown', (e) => {
    if (openIdx !== null) return;
    const i = Math.max(0, current);
    const go = {
      ArrowDown: i + 1,
      ArrowRight: i + 1,
      PageDown: i + 1,
      ArrowUp: i - 1,
      ArrowLeft: i - 1,
      PageUp: i - 1,
      Home: 0,
      End: N - 1,
    }[e.key];
    if (go !== undefined) {
      e.preventDefault();
      scrollToCard(go, 'smooth');
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCase(i);
    }
  });

  // ---------- Pointer: hover, click, drag ----------
  const ndc = new THREE.Vector2();
  let down = null;
  let dragged = false;
  addEventListener(
    'pointermove',
    (e) => {
      client.x = e.clientX;
      client.y = e.clientY;
      ptr.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      if (down && e.pointerType === 'mouse') {
        const dx = e.clientX - down.x;
        const dy = e.clientY - down.y;
        if (!dragged && Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 5) {
          dragged = true;
          stageEl.classList.add('is-down');
        }
        if (dragged) scrollBy({ top: -(dy * 2.2 + dx * 1.4), behavior: 'instant' });
        down.x = e.clientX;
        down.y = e.clientY;
      }
    },
    { passive: true },
  );
  stageEl.addEventListener('pointerenter', () => (ptrIn = true));
  stageEl.addEventListener('pointerleave', () => {
    ptrIn = false;
    hoverIdx = null;
  });
  stageEl.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragged = false;
    down = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
  });
  addEventListener('pointerup', () => {
    down = null;
    stageEl.classList.remove('is-down');
  });

  function pick(x, y) {
    if (!renderer || openIdx !== null) return null;
    ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(
      cards.filter((c) => c.alpha > 0.35 && c.mesh.visible).map((c) => c.mesh),
      false,
    );
    return hits.length ? cards.findIndex((c) => c.mesh === hits[0].object) : null;
  }
  stageEl.addEventListener('click', (e) => {
    if (dragged) {
      dragged = false;
      return;
    }
    const i = pick(e.clientX, e.clientY);
    if (i !== null) openCase(i);
  });

  // ---------- Per frame ----------
  const spiralPos = new THREE.Vector3();
  const spiralQ = new THREE.Quaternion();
  const targetPos = new THREE.Vector3();
  const targetQ = new THREE.Quaternion();
  const tiltQ = new THREE.Quaternion();
  const rollQ = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const n = new THREE.Vector3();
  const up = new THREE.Vector3();
  const right = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const toCam = new THREE.Vector3();
  const viewAxis = new THREE.Vector3();
  const zero = new THREE.Vector2();
  let hintGone = false;

  function update(dt, t, now) {
    const vh = innerHeight;
    const vw = innerWidth;
    const rect = section.getBoundingClientRect();
    visible = rect.bottom > 0 && rect.left < vw - 0.5;
    visibility = clamp(1 - Math.max(Math.abs(rect.top) / vh, Math.abs(rect.left) / vw), 0, 1);
    if (!visible && openIdx === null) {
      follow.classList.remove('on');
      return;
    }
    if (!started) {
      started = true;
      disp = target - 5.5; // the spiral flies out of the light the first time it is seen
    }

    target = openIdx !== null ? openIdx : clamp(((scrollY - slideLength()) / runway()) * (N - 1), 0, N - 1);
    if (!hintGone && target / (N - 1) > 0.05) {
      hintGone = true;
      hint.classList.add('gone');
    }
    const before = disp;
    disp += (target - disp) * ease(dt, 6);
    const v = (disp - before) / Math.max(dt, 1e-3);
    warp += (clamp(Math.abs(v) * 0.32, 0, 1.3) - warp) * ease(dt, 5);
    if (!reduced) spin += dt * 0.03 * (1 - openAmt * 0.7);
    // The cards sway in place instead of drifting round, so they stay centered and off the caption.
    const sway = reduced ? 0 : Math.sin(t * 0.4) * 0.05;
    travel = disp * 0.5 + (reduced ? 0 : t * 0.04);
    openAmt += ((openIdx !== null ? 1 : 0) - openAmt) * ease(dt, 5);

    const idx = Math.round(clamp(disp, 0, N - 1));
    setCurrent(openIdx ?? idx);
    const fill = clamp(disp / (N - 1), 0, 1);
    barFill.style.scale = narrowBar.matches ? `${fill} 1` : `1 ${fill}`;
    accent.lerp(srgb(projects[openIdx ?? ((idx % N) + N) % N].accent), ease(dt, 3));

    // camera: pointer parallax, shifted with the section while it slides in or out
    look.lerp(ptrIn || openIdx !== null ? ptr : zero, ease(dt, 3));
    camera.rotation.set(look.y * 0.035, -look.x * 0.05, 0);
    if (Math.abs(rect.top) > 0.5 || Math.abs(rect.left) > 0.5)
      camera.setViewOffset(vw, vh, -rect.left, -rect.top, vw, vh);
    else camera.clearViewOffset();
    camera.updateMatrixWorld();

    // hover
    if (!coarse && ptrIn && openIdx === null && !dragged) {
      const h = pick(client.x, client.y);
      if (h !== hoverIdx && h !== null) cards[h].glint = -0.4;
      hoverIdx = h;
    } else if (openIdx !== null) hoverIdx = null;
    stageEl.classList.toggle('is-hover', hoverIdx !== null);

    // where an opening card lands: the left slot, in front of the camera
    const slot = slotEl.getBoundingClientRect();
    const F = Math.max(40, Math.min(slot.width, slot.height * 1.6));
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const D = (CARD_W * vh) / (2 * F * tanH);
    const sx = ((slot.left + slot.width / 2) / vw) * 2 - 1;
    const sy = -(((slot.top + slot.height / 2) / vh) * 2 - 1);
    targetPos.set(sx * D * tanH * camera.aspect, sy * D * tanH, -D).applyMatrix4(camera.matrixWorld);
    euler.set(ptr.y * 0.1, -ptr.x * 0.14, 0);
    targetQ.copy(camera.quaternion).multiply(tiltQ.setFromEuler(euler));
    camera.getWorldDirection(viewAxis);

    const { ax, ay, r, step, dz, z0, tilt, th0, dir } = rig;
    corePos.set(ax, ay, z0 - dz * 12);

    for (let j = 0; j < N; j++) {
      const c = cards[j];
      let X = (((j - disp) % N) + N) % N;
      if (X > N - 1.5) X -= N;

      c.hover += ((hoverIdx === j ? 1 : 0) - c.hover) * ease(dt, 9);
      if (hoverIdx === j) c.glint += dt * 2.2;
      if (c.anim) {
        const k = clamp((now - c.anim.t0) / c.anim.dur, 0, 1);
        c.prog = c.anim.from + (c.anim.to - c.anim.from) * c.anim.fn(k);
        if (k >= 1) c.anim = null;
      }
      const h = c.hover;
      const prog = c.prog;

      const U = th0 + dir * X * step * (1 - warp * 0.06) + sway;
      const cu = Math.cos(U);
      const su = Math.sin(U);
      spiralPos.set(ax + r * cu - cu * 0.32 * h, ay + r * su - su * 0.32 * h, z0 - X * dz * (1 + warp * 0.2) + 0.3 * h);
      n.set(-cu, -su, tilt * (1 + h * 0.35)).normalize();
      up.set(0, 1, 0).addScaledVector(n, -n.y).normalize();
      right.crossVectors(up, n);
      basis.makeBasis(right, up, n);
      spiralQ.setFromRotationMatrix(basis);

      if (prog > 0.0001) {
        c.mesh.position.lerpVectors(spiralPos, targetPos, prog);
        toCam.copy(camera.position).sub(c.mesh.position).normalize();
        c.mesh.position.addScaledVector(toCam, Math.sin(Math.PI * prog) * 0.7);
        c.mesh.quaternion.slerpQuaternions(spiralQ, targetQ, prog);
        rollQ.setFromAxisAngle(viewAxis, Math.sin(Math.PI * prog) * 0.22 * c.roll);
        c.mesh.quaternion.premultiply(rollQ);
      } else {
        c.mesh.position.copy(spiralPos);
        c.mesh.quaternion.copy(spiralQ);
      }
      c.mesh.scale.setScalar(1 + 0.035 * h * (1 - prog));
      bend(c, 0.42 * (1 + warp * 0.9) * (1 - h * 0.25) * (1 - smooth(0.12, 0.85, prog)));

      const back = smooth(1.5, 9, X);
      const front = smooth(-0.95, -0.25, X) * (1 - back * 0.9) * (1 - smooth(N - 3, N - 1.6, X));
      const dim = 1 - openAmt * (1 - prog) * 0.85;
      c.alpha = (front + (1 - front) * prog) * dim;
      const u = c.mat.uniforms;
      u.uAlpha.value = c.alpha;
      u.uFog.value = Math.min(1, back * 0.35 * (1 - prog) + openAmt * (1 - prog) * 0.75);
      u.uHover.value = h;
      u.uGlint.value = c.glint;
      c.mesh.visible = c.alpha > 0.002;
      c.mat.depthTest = prog <= 0.02;
      c.mesh.renderOrder = prog > 0.02 ? 10 : 0;
    }

    // the light the spiral winds into
    const dpr = renderer.getPixelRatio();
    const cp = corePos.clone().project(camera);
    const cu = coreMat.uniforms;
    cu.uCorePx.value.set(((cp.x + 1) / 2) * vw * dpr, ((cp.y + 1) / 2) * vh * dpr);
    cu.uRes.value.set(vw * dpr, vh * dpr);
    cu.uSpin.value = spin;
    cu.uDisp.value = disp;
    cu.uTravel.value = travel;
    cu.uOpen.value = openAmt;
    cu.uVis.value = visibility;

    // the "Project · View" pill that follows the cursor
    const showFollow = !coarse && hoverIdx !== null && openIdx === null;
    if (showFollow) {
      const p = projects[hoverIdx];
      if (follow.dataset.i !== String(hoverIdx)) {
        follow.dataset.i = String(hoverIdx);
        follow.querySelector('b').textContent = p.title;
        follow.style.setProperty('--c', p.accent);
      }
    }
    if (followPos.x < -900) {
      followPos.x = client.x;
      followPos.y = client.y;
    }
    followPos.x += (client.x - followPos.x) * 0.22;
    followPos.y += (client.y - followPos.y) * 0.22;
    follow.style.transform = `translate3d(${followPos.x + 18}px, ${followPos.y + 18}px, 0)`;
    follow.classList.toggle('on', showFollow);
  }

  return {
    update: renderer ? update : () => {},
    render() {
      if (renderer && visible) renderer.render(scene, camera);
    },
    get visibility() {
      return visibility;
    },
    get openAmount() {
      return openAmt;
    },
    get visible() {
      return visible;
    },
  };
}
