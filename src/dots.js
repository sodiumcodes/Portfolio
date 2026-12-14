// Turns the bust mesh into dots (spec section 6). Pure JavaScript with no three.js,
// so it can run in a Web Worker (see dots.worker.js) and never blocks the page.
// Parts: 1 bust, 2 leaf sprig, 3 visor frame, 4 visor lens.

const SPEC_TOTAL = 66000;
const CANDIDATE_FACTOR = 3; // spec uses 5; 3 keeps the look and is ~40% faster
const VOXEL = 0.022;
const HEADROOM = 1.8;
const LEAF_KEEP = 0.6;
const SHADE_R = 0.03;

// Visor shape, in model units.
const W = 0.215;
const CLEAR = 0.028;
const topEdge = (x) => 0.378 - 0.022 * (x / W) ** 2;
const lowerEdge = (x) => 0.282 + 0.032 * Math.exp(-((x / 0.034) ** 2)) + 0.026 * (x / W) ** 4;

// Model units -> world.
const SCALE = 2.8;
const Y_OFFSET = -0.68;

const rand = (a, b) => a + Math.random() * (b - a);
const jitter = () => (Math.random() - 0.5) * 0.004;

const isLeaf = (x, y, z) => x > 0.13 && y > 0.6 && (x - 0.02) ** 2 + (z + 0.06) ** 2 > 0.035;

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Area-weighted random points on the triangles, with interpolated normals. */
function sampleSurface({ positions: P, normals: N, index }, count) {
  const tris = index ? index.length / 3 : P.length / 9;
  const vert = (t, k) => (index ? index[t * 3 + k] : t * 3 + k);
  const cum = new Float64Array(tris);
  let area = 0;
  for (let t = 0; t < tris; t++) {
    const a = vert(t, 0) * 3;
    const b = vert(t, 1) * 3;
    const c = vert(t, 2) * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    area += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    cum[t] = area;
  }
  const pos = new Float32Array(count * 3);
  const nrm = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = Math.random() * area;
    let lo = 0;
    let hi = tris - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const a = vert(lo, 0) * 3;
    const b = vert(lo, 1) * 3;
    const c = vert(lo, 2) * 3;
    const s = Math.sqrt(Math.random());
    const q = Math.random();
    const w0 = 1 - s;
    const w1 = s * (1 - q);
    const w2 = s * q;
    let nx, ny, nz;
    if (N) {
      nx = N[a] * w0 + N[b] * w1 + N[c] * w2;
      ny = N[a + 1] * w0 + N[b + 1] * w1 + N[c + 1] * w2;
      nz = N[a + 2] * w0 + N[b + 2] * w1 + N[c + 2] * w2;
    } else {
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    for (let k = 0; k < 3; k++) pos[i * 3 + k] = P[a + k] * w0 + P[b + k] * w1 + P[c + k] * w2;
    nrm[i * 3] = nx / l;
    nrm[i * 3 + 1] = ny / l;
    nrm[i * 3 + 2] = nz / l;
  }
  return { pos, nrm, count };
}

/** Rigid wraparound visor fitted to the face (parts 3 and 4). */
function buildVisor({ pos, nrm, count }, scale) {
  const cells = new Map();
  const cellKey = (ix, iy) => ix * 4096 + iy;
  for (let i = 0; i < count; i++) {
    const x = pos[i * 3];
    const y = pos[i * 3 + 1];
    const z = pos[i * 3 + 2];
    if (nrm[i * 3 + 2] < 0.2 || x < -0.32 || x > 0.32 || y < 0.2 || y > 0.45) continue;
    const key = cellKey(Math.floor(x / 0.01), Math.floor(y / 0.01));
    if (!(cells.get(key) >= z)) cells.set(key, z);
  }
  const faceAt = (x, y) => {
    const ix = Math.floor(x / 0.01);
    const iy = Math.floor(y / 0.01);
    let best = -Infinity;
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const v = cells.get(cellKey(ix + dx, iy + dy));
        if (v !== undefined && v > best) best = v;
      }
    return best;
  };

  let front = -Infinity;
  for (let x = -0.06; x <= 0.0601; x += 0.01)
    for (let y = 0.3; y <= 0.3601; y += 0.01) front = Math.max(front, faceAt(x, y));
  if (!Number.isFinite(front)) front = 0.39;
  front += CLEAR;

  let wrap = Infinity;
  for (let x = -W; x <= W + 1e-6; x += 0.01) {
    if (Math.abs(x) < 0.05) continue;
    let need = -Infinity;
    for (let y = lowerEdge(x); y <= topEdge(x) + 1e-6; y += 0.01) need = Math.max(need, faceAt(x, y));
    if (Number.isFinite(need)) wrap = Math.min(wrap, (front - need - 0.7 * CLEAR) / (x * x));
  }
  if (!Number.isFinite(wrap) || wrap <= 0) wrap = 2.4;

  const lensZ = (x) => front - wrap * x * x;
  const n = (k) => Math.max(1, Math.round(k * scale));
  const dots = [];
  const add = (x, y, z, part, nx = 2 * wrap * x, ny = 0, nz = 1) => {
    const l = Math.hypot(nx, ny, nz);
    dots.push({ x: x + jitter(), y: y + jitter(), z: z + jitter(), nx: nx / l, ny: ny / l, nz: nz / l, part });
  };

  for (let i = 0; i < n(950); i++) {
    const x = rand(-W, W);
    add(x, topEdge(x) - Math.random() ** 2 * 0.016, lensZ(x) + 0.004, 3);
  }
  for (let i = 0; i < n(380); i++) {
    const x = rand(-W, W);
    add(x, lowerEdge(x), lensZ(x) + 0.002, 3);
  }
  for (const side of [-1, 1]) {
    const x = side * W;
    for (let i = 0; i < n(70); i++) add(x, rand(lowerEdge(x), topEdge(x)), lensZ(x), 3);
    for (let i = 0; i < n(70); i++) {
      const t = Math.random();
      add(x + side * 0.03 * t, topEdge(x) - 0.008, lensZ(x) - 0.15 * t, 3, side, 0, 0.3);
    }
  }
  for (let i = 0; i < n(1500); i++) {
    const x = rand(-W, W);
    add(x, rand(lowerEdge(x), topEdge(x)), lensZ(x), 4);
  }
  return dots;
}

/** Bust dots with an even density, capped per voxel (part 1). */
function thinBust(indices, pos, need) {
  const voxels = new Map();
  for (const i of indices) {
    const key =
      Math.floor(pos[i * 3] / VOXEL) * 1e6 +
      Math.floor(pos[i * 3 + 1] / VOXEL) * 1e3 +
      Math.floor(pos[i * 3 + 2] / VOXEL);
    let list = voxels.get(key);
    if (!list) voxels.set(key, (list = []));
    list.push(i);
  }
  const counts = [...voxels.values()].map((l) => l.length);
  const target = HEADROOM * need;
  const kept = (c) => counts.reduce((sum, k) => sum + Math.min(k, c), 0);
  const maxCount = Math.max(...counts);
  let cap = 1;
  while (cap < maxCount && kept(cap) < target) cap++;
  const pool = [];
  for (const list of voxels.values())
    for (let k = 0; k < Math.min(cap, list.length); k++) pool.push(list[k]);
  return shuffle(pool).slice(0, need);
}

/** Ridge (proud vs creased) and thin (loose strands) values per dot. */
function shade(dots, { pos, count }) {
  const grid = new Map();
  const key = (x, y, z) => (x + 200) * 1e6 + (y + 200) * 1e3 + (z + 200);
  const half = count >> 1;
  for (let i = 0; i < half; i++) {
    const k = key(
      Math.floor(pos[i * 3] / SHADE_R),
      Math.floor(pos[i * 3 + 1] / SHADE_R),
      Math.floor(pos[i * 3 + 2] / SHADE_R),
    );
    let list = grid.get(k);
    if (!list) grid.set(k, (list = []));
    list.push(i);
  }
  const r2 = SHADE_R * SHADE_R;
  const ridge = new Float32Array(dots.length);
  const neighbours = new Float32Array(dots.length);
  dots.forEach((d, j) => {
    const cx = Math.floor(d.x / SHADE_R);
    const cy = Math.floor(d.y / SHADE_R);
    const cz = Math.floor(d.z / SHADE_R);
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let n = 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++) {
          const list = grid.get(key(cx + a, cy + b, cz + c));
          if (!list) continue;
          for (const i of list) {
            const ox = pos[i * 3] - d.x;
            const oy = pos[i * 3 + 1] - d.y;
            const oz = pos[i * 3 + 2] - d.z;
            if (ox * ox + oy * oy + oz * oz > r2) continue;
            sx += ox;
            sy += oy;
            sz += oz;
            n++;
          }
        }
    neighbours[j] = n;
    ridge[j] = n ? -((sx * d.nx + sy * d.ny + sz * d.nz) / n) / SHADE_R : 0;
  });
  const sortedAbs = Float32Array.from(ridge, Math.abs).sort();
  const p90 = sortedAbs[Math.floor(sortedAbs.length * 0.9)] || 1;
  const median = Float32Array.from(neighbours).sort()[neighbours.length >> 1] || 1;
  const out = new Float32Array(dots.length * 2);
  for (let j = 0; j < dots.length; j++) {
    out[j * 2] = Math.max(-1, Math.min(1, ridge[j] / p90));
    out[j * 2 + 1] = Math.max(0, Math.min(1, 1 - neighbours[j] / (0.55 * median)));
  }
  return out;
}

/**
 * @param mesh  { positions, normals?, index? } in model units (world matrix already applied)
 * @param total how many dots to make
 */
export function buildDots(mesh, total) {
  const cand = sampleSurface(mesh, total * CANDIDATE_FACTOR);
  const { pos, nrm, count } = cand;
  const scale = total / SPEC_TOTAL;

  const visor = buildVisor(cand, scale);

  const leafIdx = [];
  const bustIdx = [];
  for (let i = 0; i < count; i++) {
    (isLeaf(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) ? leafIdx : bustIdx).push(i);
  }
  const leaves = leafIdx.slice(0, Math.floor(leafIdx.length * LEAF_KEEP));
  const need = total - visor.length - leaves.length;
  const bust = thinBust(bustIdx, pos, need);

  const fromCandidate = (i, part) => ({
    x: pos[i * 3],
    y: pos[i * 3 + 1],
    z: pos[i * 3 + 2],
    nx: nrm[i * 3],
    ny: nrm[i * 3 + 1],
    nz: nrm[i * 3 + 2],
    part,
  });
  const dots = [
    ...bust.map((i) => fromCandidate(i, 1)),
    ...leaves.map((i) => fromCandidate(i, 2)),
    ...visor,
  ].slice(0, total);

  const shades = shade(dots, cand);
  const n = dots.length;
  const positions = new Float32Array(n * 3);
  const normals = new Float32Array(n * 3);
  const parts = new Float32Array(n);
  let glintMin = Infinity;
  let glintMax = -Infinity;
  dots.forEach((d, i) => {
    const wx = d.x * SCALE;
    positions[i * 3] = wx;
    positions[i * 3 + 1] = d.y * SCALE + Y_OFFSET;
    positions[i * 3 + 2] = d.z * SCALE;
    normals[i * 3] = d.nx;
    normals[i * 3 + 1] = d.ny;
    normals[i * 3 + 2] = d.nz;
    parts[i] = d.part;
    if (d.part > 1) {
      glintMin = Math.min(glintMin, wx);
      glintMax = Math.max(glintMax, wx);
    }
  });
  return { positions, normals, parts, shades, count: n, glintMin, glintMax };
}
