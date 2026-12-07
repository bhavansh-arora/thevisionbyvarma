#!/usr/bin/env node
/*
  Writes src/partials/ornament.html: the gold lens ornament used by the loader,
  the page veil, the hero and the footer. It is drawn from Varma's own logo (the
  lens inside the camera above "VARMA"): two barrel rings, a focus scale, six
  aperture blades around a small hexagonal opening, and four viewfinder corners
  for "Elegance in every frame".
  Every line has pathLength="1" so CSS can draw it in
  (stroke-dasharray: 1; stroke-dashoffset: 1 -> 0).
  Run: node tools/ornament.mjs
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const r = (n) => Math.round(n * 100) / 100;
const pol = (rad, deg) => { const a = (deg - 90) * Math.PI / 180; return [rad * Math.cos(a), rad * Math.sin(a)]; };
const L = [];

/* barrel rings */
L.push(`<circle r="100" pathLength="1" style="--k:0"/>`);
L.push(`<circle r="91" pathLength="1" style="--k:1"/>`);
L.push(`<circle r="58" pathLength="1" style="--k:2"/>`);

/* six aperture blades: each side of the inner hexagon, carried on to the housing ring */
const N = 6, R0 = 21, R = 58, TWIST = 14;
const V = Array.from({ length: N }, (_, i) => pol(R0, i * (360 / N) + TWIST));
for (let i = 0; i < N; i++) {
  const a = V[i], b = V[(i + 1) % N];
  const dx = b[0] - a[0], dy = b[1] - a[1];
  /* solve |a + t(b-a)| = R for t > 1 */
  const A = dx * dx + dy * dy, B = 2 * (a[0] * dx + a[1] * dy), C = a[0] * a[0] + a[1] * a[1] - R * R;
  const t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  const p = [a[0] + t * dx, a[1] + t * dy];
  /* a gentle curve so the blades read as leaves of metal, not straight spokes */
  const m = [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2];
  const len = Math.sqrt(A);
  const c = [m[0] - (dy / len) * 5, m[1] + (dx / len) * 5];
  L.push(`<path d="M${r(a[0])},${r(a[1])}Q${r(c[0])},${r(c[1])} ${r(p[0])},${r(p[1])}" pathLength="1" style="--k:${r(3 + i * 0.35)}"/>`);
}

/* four viewfinder corners on the diagonals: the "every frame" */
for (let i = 0; i < 4; i++) {
  const c = pol(75, 45 + i * 90), s = 10;
  const ux = Math.sign(c[0]), uy = Math.sign(c[1]);
  L.push(`<path d="M${r(c[0] - ux * s)},${r(c[1])}L${r(c[0])},${r(c[1])}L${r(c[0])},${r(c[1] - uy * s)}" pathLength="1" style="--k:${r(6 + i * 0.3)}"/>`);
}

/* focus scale: short ticks between the barrel rings */
const ticks = [];
for (let i = 0; i < 60; i++) {
  const long = i % 5 === 0;
  const a = pol(long ? 92.5 : 94, i * 6), b = pol(long ? 98.5 : 97, i * 6);
  ticks.push(`M${r(a[0])},${r(a[1])}L${r(b[0])},${r(b[1])}`);
}

const svg = `<svg class="orn" viewBox="-110 -110 220 220" aria-hidden="true" focusable="false">` +
  `<g class="orn__lines" fill="none" stroke="currentColor" stroke-width="1">${L.join("")}</g>` +
  `<g class="orn__dots"><path d="${ticks.join("")}" fill="none" stroke="currentColor" stroke-width=".7"/><circle r="2.4" fill="currentColor"/></g>` +
  `</svg>`;
fs.writeFileSync(path.join(ROOT, "src", "partials", "ornament.html"), svg + "\n");
console.log("ornament.html", svg.length, "bytes");
