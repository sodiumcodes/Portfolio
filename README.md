# Portfolio

Naina Dugar's portfolio, in this order: intro, projects, skills, wins, about, contact. The intro is a
bust drawn from tens of thousands of glowing dots in WebGL (three.js) that turns to follow your
cursor. Scrolling down slides that page out to the left while the projects slide in from the right;
only the name and the top bar stay put. The projects are curved cards on a 3D spiral: scroll to
travel, click a card to open its case study. The rest of the page scrolls normally.

## Run it

```bash
npm run dev
```

Open http://localhost:3010. No install step; three.js, the fonts and the 3D model load from CDNs,
so you need an internet connection.

## How it is made

- `index.html`: the page and the import map for three.js 0.170.0.
- `src/content.js`: every piece of personal content (about, skills, achievements, projects).
- `src/styles.css`: colours, type, layout of every section, and the film grain overlay.
- `src/dots.js` (run inside `src/dots.worker.js`): samples the 3D model into dots (40,000 on
  desktop, 24,000 on phones).
- `src/shaders.js`: the GLSL for the dots, the cursor light and the drifting dust.
- `src/main.js`: the renderer, the portrait's timeline and pointer (drawn on the intro only).
- `src/snap.js`: section-by-section scrolling and the sideways slide from the intro to the projects.
- `src/sections.js`: writes Skills, Wins, About, Contact and the footer from `content.js`.
- `src/menu.js`: the full-screen menu on phones.
- `src/work.js` and `src/workShaders.js`: the projects spiral, its card art, case study and index.

With reduced motion turned on in the OS, the one-off entrances and everything you drive with the
cursor or scroll still work; only the motion that never stops (breathing, drifting dust, glints,
the spiral's slow sway) is switched off.

`npm run check` syntax-checks the scripts.
