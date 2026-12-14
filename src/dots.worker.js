// Builds the dots off the main thread so the page stays smooth while it works.
import { buildDots } from './dots.js';

self.onmessage = ({ data }) => {
  try {
    const out = buildDots(data.mesh, data.total);
    self.postMessage(out, [out.positions.buffer, out.normals.buffer, out.parts.buffer, out.shades.buffer]);
  } catch (error) {
    self.postMessage({ error: String(error) });
  }
};
