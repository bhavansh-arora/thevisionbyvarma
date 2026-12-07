#!/usr/bin/env node
/*
  Writes src/partials/ornament.html: the gold lotus-kolam ornament used by the
  loader, the page veil, the hero and the footer. Every line has pathLength="1"
  so CSS can draw it in (stroke-dasharray: 1; stroke-dashoffset: 1 → 0).
  Run: node tools/ornament.mjs
*/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const r = (n) => Math.round(n * 100) / 100;
const pol = (rad, deg) => { const a = (deg - 90) * Math.PI / 180; return [r(rad * Math.cos(a)), r(rad * Math.sin(a))]; };
const L = [];
const line = (d, k) => L.push(`<path d="${d}" pathLength="1" style="--k:${k}"/>`);

let k = 0;
/* rings */
L.push(`<circle r="97" pathLength="1" style="--k:0"/>`);
L.push(`<circle r="22" pathLength="1" style="--k:1"/>`);
L.push(`<circle r="13" pathLength="1" style="--k:2"/>`);
/* eight large petals */
for (let i = 0; i < 8; i++) line("M0,-24C17,-42 17,-68 0,-88C-17,-68 -17,-42 0,-24Z", 3 + i * 0.25), L[L.length - 1] = L[L.length - 1].replace("<path", `<path transform="rotate(${i * 45})"`);
/* eight small petals between them */
for (let i = 0; i < 8; i++) line("M0,-30C9,-42 9,-56 0,-66C-9,-56 -9,-42 0,-30Z", 5 + i * 0.25), L[L.length - 1] = L[L.length - 1].replace("<path", `<path transform="rotate(${22.5 + i * 45})"`);
/* kolam loops joining the petal tips */
for (let i = 0; i < 8; i++) {
  const a = pol(88, i * 45), b = pol(88, i * 45 + 45), c = pol(106, i * 45 + 22.5);
  line(`M${a[0]},${a[1]}Q${c[0]},${c[1]} ${b[0]},${b[1]}`, 7 + i * 0.2);
}
/* inner veins */
for (let i = 0; i < 8; i++) { const a = pol(24, i * 45), b = pol(78, i * 45); line(`M${a[0]},${a[1]}L${b[0]},${b[1]}`, 8 + i * 0.2); }
/* dots (pulli) */
const dots = [];
for (let i = 0; i < 8; i++) { const p = pol(80, i * 45 + 22.5); dots.push(`<circle cx="${p[0]}" cy="${p[1]}" r="1.9"/>`); }
for (let i = 0; i < 16; i++) { const p = pol(92, i * 22.5); dots.push(`<circle cx="${p[0]}" cy="${p[1]}" r="1.1"/>`); }
dots.push(`<circle r="3.4"/>`);

const svg = `<svg class="orn" viewBox="-110 -110 220 220" aria-hidden="true" focusable="false"><g class="orn__lines" fill="none" stroke="currentColor" stroke-width="1">${L.join("")}</g><g class="orn__dots" fill="currentColor">${dots.join("")}</g></svg>`;
fs.writeFileSync(path.join(ROOT, "src", "partials", "ornament.html"), svg + "\n");
console.log("ornament.html", svg.length, "bytes");
