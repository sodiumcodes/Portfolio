// The phone menu. The three-line button opens a full-screen list of the same links as the top bar.
// Picking one fills its row, rolls the title's letters over one by one beside a small star,
// then the menu lifts away with that section already in place.
import { scrollToY } from './snap.js';

const STAR =
  '<svg class="mi-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5c.9 6.2 4.3 9.6 10.5 10.5-6.2.9-9.6 4.3-10.5 10.5C11.1 16.3 7.7 12.9 1.5 12 7.7 11.1 11.1 7.7 12 1.5Z"/></svg>';
const LOAD_MS = 1150; // the letter swap, start to finish
const letters = (word) =>
  [...word].map((c, i) => `<span class="lt" style="--l:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');

export function initMenu() {
  const body = document.body;
  const burger = document.querySelector('.burger');
  const menu = document.querySelector('.menu');
  const main = document.querySelector('main');
  const live = document.getElementById('live');

  menu.innerHTML = [...document.querySelectorAll('.nav a')]
    .map((a, i) => {
      const name = a.textContent.trim();
      const out = a.target ? ` target="${a.target}" rel="noopener"` : '';
      return `<a class="mi" style="--i:${i}" href="${a.getAttribute('href').replace(/&/g, '&amp;')}"${out} aria-label="${name}">
        <span class="mi-word" aria-hidden="true">
          <span class="mi-a">${letters(name)}</span>
          <span class="mi-b">${STAR}${letters(name)}</span>
        </span></a>`;
    })
    .join('');

  let loading = 0; // timer while a picked title is loading

  function setOpen(open, focusBurger = true) {
    if (open === (body.dataset.menu === 'open')) return;
    clearTimeout(loading);
    loading = 0;
    if (open) {
      menu.querySelector('.picked')?.classList.remove('picked');
      body.dataset.menu = 'open';
    } else delete body.dataset.menu;
    menu.inert = !open;
    main.inert = open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open && focusBurger) burger.focus({ preventScroll: true });
  }

  burger.addEventListener('click', () => setOpen(body.dataset.menu !== 'open'));

  menu.addEventListener('click', (e) => {
    const a = e.target.closest('.mi');
    if (!a) return;
    if (loading) {
      e.preventDefault();
      return;
    }
    // The row fills from whichever edge was nearer the finger.
    const r = a.getBoundingClientRect();
    a.style.setProperty('--from', e.clientY && e.clientY > r.top + r.height / 2 ? 'bottom' : 'top');
    a.classList.add('picked');
    live.textContent = `Opening ${a.getAttribute('aria-label')}`;
    // The resume opens its new tab straight away (browsers block tabs opened later).
    const section = a.hash && a.getAttribute('href').startsWith('#') ? document.querySelector(a.hash) : null;
    if (section) e.preventDefault();
    loading = setTimeout(() => {
      if (section) scrollToY(section.getBoundingClientRect().top + scrollY, 1);
      setOpen(false, !section);
      if (section) {
        if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
        section.focus({ preventScroll: true });
      }
    }, LOAD_MS);
  });

  document.querySelector('.logo').addEventListener('click', () => setOpen(false, false));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setOpen(false);
  });
  // Turning a tablet or widening the window brings the normal top bar back.
  matchMedia('(max-width: 760px)').addEventListener('change', (e) => !e.matches && setOpen(false, false));
}
