// Section-by-section scrolling. One wheel notch, one swipe or one key press moves the page to
// the next stop with a slow eased glide, however small the gesture was. Stops are the top of
// every [data-snap] section, one per project card inside the pinned projects, and extra stops
// inside any section taller than the screen so all of it can be read.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const body = document.body;

let anim = null;
let running = false;

function frame(now) {
  if (!anim) {
    running = false;
    return;
  }
  const t = clamp((now - anim.t0) / anim.dur, 0, 1);
  scrollTo({ top: anim.from + (anim.to - anim.from) * inOut(t), behavior: 'instant' });
  if (t < 1) requestAnimationFrame(frame);
  else {
    anim = null;
    running = false;
  }
}

const maxScroll = () => document.documentElement.scrollHeight - innerHeight;

export function scrollToY(y, dur) {
  y = clamp(Math.round(y), 0, maxScroll());
  const dist = Math.abs(y - scrollY);
  if (dist < 1) {
    anim = null;
    return;
  }
  dur ??= clamp(520 + (dist / innerHeight) * 380, 650, 1000);
  anim = { from: scrollY, to: y, t0: performance.now(), dur };
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
}

export const isGliding = () => anim !== null;

export function stops() {
  const vh = innerHeight;
  const max = maxScroll();
  const out = [];
  for (const el of document.querySelectorAll('[data-snap]')) {
    const top = el.getBoundingClientRect().top + scrollY;
    const h = el.offsetHeight;
    const cards = Number(el.dataset.cards) || 0;
    if (cards > 1) {
      const pin = el.querySelector('.work-pin');
      const run = h - (pin ? pin.offsetHeight : vh);
      for (let i = 0; i < cards; i++) out.push(top + (i / (cards - 1)) * run);
      continue;
    }
    out.push(top);
    const end = top + h - vh;
    if (end > top + 40) {
      const n = Math.ceil((end - top) / (vh * 0.8));
      for (let i = 1; i <= n; i++) out.push(top + ((end - top) * i) / n);
    }
  }
  return out
    .map((y) => clamp(Math.round(y), 0, max))
    .sort((a, b) => a - b)
    .filter((y, i, a) => i === 0 || y - a[i - 1] > 4);
}

function step(dir) {
  const s = stops();
  const y = anim ? anim.to : scrollY;
  const to = dir > 0 ? s.find((v) => v > y + 2) : s.findLast((v) => v < y - 2);
  if (to !== undefined) scrollToY(to);
}

function nearest() {
  const s = stops();
  let best = s[0] ?? 0;
  for (const v of s) if (Math.abs(v - scrollY) < Math.abs(best - scrollY)) best = v;
  return best;
}

export function initSnap() {
  // True while a case study or the phone menu covers the page: the page behind stays put.
  const caseOpen = () => body.dataset.case === 'open' || body.dataset.menu === 'open';

  // Wheel and trackpad: the first event of a gesture moves one stop; the rest of that
  // gesture (trackpad momentum, a fast-spun wheel) is swallowed until it pauses.
  let lastWheel = 0;
  let gesture = false;
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey) return; // pinch zoom
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (caseOpen()) {
        if (!e.target.closest?.('.case-panel')) e.preventDefault();
        return;
      }
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return; // sideways: the carousels
      e.preventDefault();
      if (gap > 180) gesture = false;
      if (gesture || anim) return;
      gesture = true;
      step(Math.sign(e.deltaY));
    },
    { passive: false },
  );

  // Touch: a swipe of 30 px or more moves one stop; the page itself never free-scrolls.
  let touch = null;
  addEventListener(
    'touchstart',
    (e) => {
      touch =
        e.touches.length === 1
          ? { x: e.touches[0].clientX, y: e.touches[0].clientY, panel: !!e.target.closest?.('.case-panel') }
          : null;
    },
    { passive: true },
  );
  addEventListener(
    'touchmove',
    (e) => {
      if (!touch) return;
      if (caseOpen() && touch.panel) return;
      e.preventDefault();
    },
    { passive: false },
  );
  addEventListener('touchend', (e) => {
    const t = touch;
    touch = null;
    if (!t || caseOpen()) return;
    const p = e.changedTouches[0];
    const dy = t.y - p.clientY;
    const dx = t.x - p.clientX;
    if (Math.abs(dy) < 30 || Math.abs(dy) < Math.abs(dx)) return;
    step(Math.sign(dy));
  });

  // Keys
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || caseOpen()) return;
    const tg = e.target;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable) return;
    const k = e.key;
    if (k === ' ' && /^(BUTTON|A)$/.test(tg.tagName)) return;
    let dir = 0;
    if (k === 'PageDown' || k === 'ArrowDown' || (k === ' ' && !e.shiftKey)) dir = 1;
    else if (k === 'PageUp' || k === 'ArrowUp' || (k === ' ' && e.shiftKey)) dir = -1;
    else if (k === 'Home' || k === 'End') {
      e.preventDefault();
      scrollToY(k === 'Home' ? 0 : maxScroll());
      return;
    }
    if (!dir) return;
    e.preventDefault();
    if (!anim) step(dir);
  });

  // In-page links glide to their section.
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const el = document.getElementById(a.getAttribute('href').slice(1));
    if (!el) return;
    e.preventDefault();
    scrollToY(el.getBoundingClientRect().top + scrollY);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  // Anything else that leaves the page between stops (the scrollbar, a drag, a resize)
  // settles on the nearest stop once it is still.
  let down = false;
  let idle = 0;
  const settle = () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (anim || down || caseOpen()) return;
      const to = nearest();
      if (Math.abs(to - scrollY) > 2) scrollToY(to, 520);
    }, 220);
  };
  addEventListener('pointerdown', () => (down = true), { passive: true });
  addEventListener('pointerup', () => {
    down = false;
    settle();
  });
  addEventListener('pointercancel', () => (down = false));
  addEventListener(
    'scroll',
    () => {
      if (!anim) settle();
    },
    { passive: true },
  );
  addEventListener('resize', settle);
}
