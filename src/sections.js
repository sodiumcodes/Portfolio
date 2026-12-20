// Skills, Achievements, About and Contact, written from content.js, plus their scroll effects.
import { about, achievements, photo, skills } from './content.js';

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (dt, rate) => 1 - Math.exp(-dt * rate);

// ---------- About: heading, an intro that lights up as you scroll, two education cards ----------
export function renderAbout() {
  const el = document.querySelector('.about');
  let n = 0;
  const words = about.intro
    .split(' ')
    .map(
      (w) =>
        `<span class="w">${[...w].map((c) => `<span class="ch" style="--k:${n++}">${esc(c)}</span>`).join('')}</span>`,
    )
    .join(' ');
  el.innerHTML = `
    <div class="about-center">
      <div class="about-top">
        <h2 class="about-title reveal" id="about-title" style="--ry:40px;--len:${Math.max(...about.heading.map((h) => h.length))}">${about.heading.map((h) => `<span>${esc(h)}</span>`).join(' ')}</h2>
        <div class="about-panel reveal" style="--i:1">
          <p class="about-intro" data-chars="${n}">
            <span class="sr-only">${esc(about.intro)}</span>
            <span aria-hidden="true">${words}</span>
          </p>
        </div>
      </div>
      <div class="edu">
        ${about.education
          .map(
            (e, i) => `<article class="edu-card reveal" style="--i:${i + 1}">
              <p class="edu-years">${esc(e.years)}</p>
              <h3>${esc(e.school)}</h3>
              <p>${esc(e.program)}</p>
            </article>`,
          )
          .join('')}
      </div>
    </div>`;

  // Each character goes from 0.2 to 1 opacity as About scrolls in: from its top at 60 % of
  // the screen until it reaches the top, so the text is always fully lit once you arrive.
  const sec = el;
  const para = el.querySelector('.about-intro');
  const chars = [...para.querySelectorAll('.ch')];
  const total = chars.length;
  let queued = false;
  const paint = () => {
    queued = false;
    const r = sec.getBoundingClientRect();
    const vh = innerHeight;
    const p = clamp((vh * 0.6 - r.top) / (vh * 0.6), 0, 1);
    for (let i = 0; i < total; i++) {
      const c = i / total;
      const a = Math.max(0, c - 0.1);
      const b = Math.min(1, c + 0.05);
      chars[i].style.opacity = (0.2 + 0.8 * clamp((p - a) / (b - a), 0, 1)).toFixed(3);
    }
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(paint);
    }
  };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  paint();
}

// ---------- Skills: one box per group, its skills inside ----------
export function renderSkills() {
  document.querySelector('.skills').innerHTML = `
    <h2 class="skills-title reveal" id="skills-title">What I work with</h2>
    <div class="skills-grid">
      ${skills
        .map(
          (s, i) => `<article class="skill-box reveal${s.wide ? ' wide' : ''}" style="--i:${i + 1}">
            <h3>${esc(s.group)}</h3>
            <ul>${s.items.map((t) => `<li class="chip">${esc(t)}</li>`).join('')}</ul>
          </article>`,
        )
        .join('')}
    </div>`;
}

// ---------- Achievements: a curved row of glass cards you drag through ----------
export function renderAchievements() {
  const el = document.querySelector('.achieve');
  // The set is drawn twice so the row has a faded card beyond each neighbour on both sides.
  const cards = [...achievements, ...achievements];
  const N = cards.length;
  el.innerHTML = `
    <div class="achieve-head">
      <h2 class="achieve-title reveal" id="achieve-title">Wins along the way</h2>
    </div>
    <div class="ring-wrap">
    <button class="ring-btn prev" type="button" aria-label="Previous win"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
    <button class="ring-btn next" type="button" aria-label="Next win"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
    <div class="ring reveal" style="--i:2" tabindex="0" role="region" aria-roledescription="carousel"
      aria-label="Achievements. Use the left and right arrow keys to move through them.">
      ${cards
        .map(
          (a, i) => `<div class="ach" role="group" aria-roledescription="slide" aria-label="${(i % achievements.length) + 1} of ${achievements.length}">
            <article class="ach-card">
              <p class="ach-label">${esc(a.label)}</p>
              <p class="ach-value${a.value.length > 7 ? ' xlong' : a.value.length > 4 ? ' long' : ''}">${esc(a.value)}</p>
              <ul>${a.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            </article>
          </div>`,
        )
        .join('')}
    </div>
    </div>`;

  const ring = el.querySelector('.ring');
  const items = [...ring.querySelectorAll('.ach')];
  let pos = Math.max(0, achievements.findIndex((a) => a.start));
  let target = pos;
  let drag = null;
  let moved = false;
  let running = false;
  let last = 0;

  const step = () => {
    const w = items[0].offsetWidth || 260;
    return w + Math.min(40, w * 0.12);
  };
  // Center card full, its neighbours faded, the ones beyond barely there.
  const FADE = [1, 0.5, 0.16, 0, 0];
  const fadeAt = (d) => {
    const k = Math.min(FADE.length - 2, Math.floor(d));
    return FADE[k] + (FADE[k + 1] - FADE[k]) * Math.min(1, d - k);
  };
  function layout() {
    const s = step();
    for (let i = 0; i < N; i++) {
      let o = i - pos;
      o = ((((o + N / 2) % N) + N) % N) - N / 2; // loop: always the nearest copy
      const a = o * 0.34;
      const x = Math.sin(a) * s * 2.9;
      const z = (1 - Math.cos(a)) * s * 0.3;
      const fade = fadeAt(Math.abs(o));
      const it = items[i];
      it.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${(-a * 57.3).toFixed(2)}deg)`;
      it.style.opacity = fade.toFixed(3);
      it.style.zIndex = String(100 - Math.round(Math.abs(o) * 10));
      it.classList.toggle('front', Math.abs(o) < 0.5);
      it.inert = Math.abs(o) > 1.5;
    }
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pos += (target - pos) * ease(dt, 7);
    layout();
    if (Math.abs(target - pos) > 0.0005 || drag) requestAnimationFrame(tick);
    else running = false;
  }
  function kick() {
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(tick);
  }
  const go = (t) => {
    target = t;
    kick();
  };

  ring.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, start: target };
    moved = false;
    ring.setPointerCapture(e.pointerId);
    ring.classList.add('grabbing');
    kick();
  });
  ring.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) moved = true;
    target = drag.start - dx / step();
  });
  const end = () => {
    if (!drag) return;
    drag = null;
    ring.classList.remove('grabbing');
    go(Math.round(target));
  };
  ring.addEventListener('pointerup', end);
  ring.addEventListener('pointercancel', end);
  ring.addEventListener(
    'click',
    (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const it = e.target.closest('.ach');
      if (it && !it.classList.contains('front') && !e.target.closest('a')) {
        let o = items.indexOf(it) - Math.round(target);
        o = ((((o + N / 2) % N) + N) % N) - N / 2;
        go(Math.round(target) + Math.round(o));
      }
    },
    true,
  );
  const wrap = el.querySelector('.ring-wrap');
  wrap.querySelector('.prev').addEventListener('click', () => go(Math.round(target) - 1));
  wrap.querySelector('.next').addEventListener('click', () => go(Math.round(target) + 1));
  // Left and right work whenever this section is on screen, focused or not.
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.body.dataset.section !== 'achieve') return;
    if (e.key === 'ArrowRight') go(Math.round(target) + 1);
    else if (e.key === 'ArrowLeft') go(Math.round(target) - 1);
    else return;
    e.preventDefault();
  });
  let wheelLock = 0;
  ring.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 8) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock) return;
      wheelLock = now + 350;
      go(Math.round(target) + Math.sign(e.deltaX));
    },
    { passive: false },
  );
  addEventListener('resize', layout);
  layout();
}

// ---------- Contact: the photo on the left, ways to reach out on the right ----------
export function renderContact() {
  const el = document.querySelector('.contact');
  const linkedin = about.links.find((l) => l.label === 'LinkedIn');
  const handle = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  // Opens Gmail in a new tab with a message to the owner already started. Going through Google's
  // sign-in address means signed-out visitors get the sign-in page and then the message, instead
  // of Gmail's advertising page; signed-in visitors are passed straight on. Phones get a mail link instead,
  // which opens their mail app (usually Gmail) the same way; Gmail's web composer is desktop only.
  const compose = `https://mail.google.com/mail/?view=cm&fs=1&to=${about.email}`;
  const gmail = `https://accounts.google.com/ServiceLogin?service=mail&passive=true&continue=${encodeURIComponent(compose)}`;
  const phone = matchMedia('(hover: none) and (pointer: coarse)').matches;
  const mail = phone
    ? `href="mailto:${about.email}"`
    : `href="${esc(gmail)}" target="_blank" rel="noopener"`;
  // Clicking a row copies it; its arrow opens it.
  const rows = [
    { label: 'Email', text: about.email, copy: about.email, attrs: mail, open: 'Write an email to Naina' },
    ...about.links
      .filter((l) => l !== linkedin)
      .map((l) => ({
        label: l.label,
        text: handle(l.url),
        copy: l.url,
        attrs: `href="${l.url}" target="_blank" rel="noopener"`,
        open: `Open ${l.label}`,
      })),
  ];
  el.innerHTML = `
    <div class="contact-grid">
      <figure class="photo reveal" style="--rx:-24px;--ry:0px">
        <div class="photo-frame">
          <img src="${photo}" alt="Naina Dugar, smiling, in a turquoise kurta" width="833" height="1257" loading="lazy" decoding="async" />
        </div>
      </figure>
      <div class="contact-body">
        <p class="eyebrow reveal">Contact</p>
        <h2 class="contact-title reveal" id="contact-title" style="--i:1">Let's build something <em>together.</em></h2>
        <p class="contact-lead reveal" style="--i:2">${esc(about.open)}, in full-stack and AI engineering. If you have a role or a project in mind, send me an email or connect with me on LinkedIn.</p>
        <dl class="contact-facts reveal" style="--i:3">
          <div><dt>Open to</dt><dd>Internships · Full-time</dd></div>
          <div><dt>Focus</dt><dd>Full-stack · AI engineering</dd></div>
        </dl>
        <div class="contact-actions reveal" style="--i:4">
          <a class="cta" href="${linkedin.url}" target="_blank" rel="noopener">LinkedIn <span aria-hidden="true">↗</span></a>
          <a class="pill" href="${about.resume}" target="_blank" rel="noopener">View resume</a>
        </div>
        <ul class="contact-links reveal" style="--i:5">
          ${rows
            .map(
              (l) => `<li>
                <button class="cl-copy" type="button" data-copy="${esc(l.copy)}" aria-label="Copy ${esc(l.label)}: ${esc(l.text)}">
                  <span class="cl-label">${esc(l.label)}</span>
                  <span class="cl-handle">${esc(l.text)}</span>
                </button>
                <a class="cl-open" ${l.attrs} aria-label="${esc(l.open)}"><span class="arrow" aria-hidden="true">↗</span></a>
              </li>`,
            )
            .join('')}
        </ul>
      </div>
    </div>
    <footer class="foot">
      <span>© ${new Date().getFullYear()} Naina Dugar</span>
    </footer>`;

  // The frame takes the photo's own shape, so nothing is cropped.
  const img = el.querySelector('.photo img');
  const fit = () => img.naturalWidth && img.parentElement.style.setProperty('--ar', img.naturalWidth / img.naturalHeight);
  img.addEventListener('load', fit);
  fit();

  // The row says what happened for a moment, then shows its text again.
  const live = document.getElementById('live');
  const timers = new Map();
  el.querySelector('.contact-links').addEventListener('click', async (e) => {
    const row = e.target.closest('.cl-copy');
    if (!row) return;
    const label = row.querySelector('.cl-label').textContent;
    const text = row.querySelector('.cl-handle');
    const ok = await copyText(row.dataset.copy);
    text.dataset.text ??= text.textContent;
    text.textContent = ok ? 'Copied to clipboard' : 'Could not copy, use the arrow';
    row.classList.toggle('copied', ok);
    live.textContent = ok ? `${label} copied` : `Could not copy ${label}`;
    clearTimeout(timers.get(row));
    timers.set(
      row,
      setTimeout(() => {
        text.textContent = text.dataset.text;
        row.classList.remove('copied');
      }, 1800),
    );
  });
}

// The clipboard API needs https or localhost; the old way covers a phone opening the dev server.
async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = value;
    t.style.cssText = 'position:fixed;opacity:0';
    const back = document.activeElement;
    document.body.append(t);
    t.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      /* stays false */
    }
    t.remove();
    back?.focus({ preventScroll: true });
    return ok;
  }
}

// The availability line at the bottom of the landing.
export function renderHero() {
  document.querySelector('.avail span').textContent = about.open;
}

export function revealOnScroll() {
  const items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: '50px 0px 50px 0px' },
  );
  items.forEach((el) => io.observe(el));
}
