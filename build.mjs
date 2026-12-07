#!/usr/bin/env node
/*
  The Vision by Varma: tiny static-site builder (no dependencies).

  src/site.json           site-wide settings, used as {{site.key}}
  src/images.json         every photo slot (alt, size, crop point, responsive files)
  src/pages/*.html        page bodies, starting with  <!--meta {...json...} -->
  src/partials/*.html     shared pieces, included with {{> name}}

  Placeholders
    {{> partial}}          include src/partials/partial.html
    {{icon:name}}          inline SVG icon (src/partials/icons.json)
    {{page.key}}           a value from the page's meta block
    {{site.key}}           a value from src/site.json
    {{nav:key}}            aria-current="page" when the page's "nav" matches
    {{src slot 960}}       one image URL from a slot
    {{pos slot}}           a slot's crop point, for object-position
    {{bg slot 1600}}       a CSS background for a slot (the photo, or its colour field)
    <x-img name="slot" sizes="100vw" [eager] [link] [cat="..."] [class="..."] [pos="50% 30%"]></x-img>

  Run:  node build.mjs     (writes the finished pages to the repo root)
*/
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, "src");
const read = (p) => fs.readFileSync(p, "utf8");
const site = JSON.parse(read(path.join(SRC, "site.json")));
const images = JSON.parse(read(path.join(SRC, "images.json")));
const icons = JSON.parse(read(path.join(SRC, "partials", "icons.json")));
const SITE_URL = site.url.replace(/\/$/, "");

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function slot(name) {
  const s = images[name];
  if (!s) throw new Error(`Unknown image slot: ${name}`);
  return s;
}
function srcOf(name, want = 960) {
  const s = slot(name);
  if (!s.src) return "";
  const widths = Object.keys(s.src).map(Number).sort((a, b) => a - b);
  const w = widths.find((x) => x >= want) || widths[widths.length - 1];
  return s.src[w];
}
/* Until the real photo is in, each slot shows a soft out-of-focus field in the
   colours of the day (silk maroon, marigold, champagne, dusk, blush...) with a few
   warm bokeh lights, picked from the slot name, so the page reads like photos
   waiting to load rather than empty boxes. */
const TONES = {
  wedding: ["#6e1f2b", "#b5823f", "#e2bf8f", "#3a1a17", "#c46a3c", "#8f2f35"],
  prewedding: ["#3a4254", "#c49e78", "#e8dccb", "#262a38", "#9a7a62", "#7a879e"],
  engagement: ["#8a3a48", "#e6c0b2", "#4a1f28", "#d6a479", "#f1e0d2", "#a5596a"],
  bridetobe: ["#a9506a", "#efd2c6", "#5a2333", "#dfa2b1", "#c49a5e", "#f6e6dc"],
  model: ["#2e2724", "#8a7b70", "#d5cabd", "#4a3b33", "#b3a493", "#1c1715"],
  about: ["#3b2a22", "#b08d57", "#6e1f2b", "#e9dcc6", "#5c4a3d", "#211813"]
};
function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function phField(name) {
  const s = slot(name);
  const pal = TONES[s.cat] || TONES.wedding;
  let h = hash(name);
  const next = () => { h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0; return h; };
  const pick = () => pal[next() % pal.length];
  const at = (lo = 10, span = 80) => lo + (next() % span);
  const base = pick(), a = pick(), b = pick(), c = pick();
  /* bokeh: round lights (radius in % of width, corrected for the slot's shape) */
  const ratio = (s.w || 4) / (s.h || 5);
  const lights = [];
  const n = 4 + (next() % 4);
  for (let i = 0; i < n; i++) {
    const rx = 2 + (next() % 60) / 10, ry = rx * ratio, al = (18 + (next() % 30)) / 100;
    lights.push(`radial-gradient(ellipse ${rx}% ${ry.toFixed(2)}% at ${at(6, 88)}% ${at(6, 70)}%, rgba(255,236,204,${al}) 0, rgba(255,236,204,${(al * 0.7).toFixed(2)}) 62%, transparent 100%)`);
  }
  return [
    ...lights,
    `linear-gradient(${at(90, 90)}deg, rgba(255,222,176,.28), transparent 46%)`,
    `radial-gradient(circle at ${at()}% ${at()}%, ${a} 0, transparent 48%)`,
    `radial-gradient(circle at ${at()}% ${at()}%, ${b} 0, transparent 55%)`,
    `radial-gradient(ellipse at ${at()}% ${at()}%, ${c} 0, transparent 62%)`,
    `linear-gradient(${base}, ${base})`
  ].join(", ");
}
const CAT_LABEL = { wedding: "Tamil wedding", prewedding: "Pre-wedding", engagement: "Engagement", bridetobe: "Bride to be", model: "Model shoot", about: "Portrait" };
function bgOf(name, want = 1600) {
  const src = srcOf(name, want);
  return src ? `url('${src}')` : phField(name);
}

function attrs(str) {
  const out = {};
  str.replace(/([\w-]+)(?:="([^"]*)")?/g, (_, k, v) => { out[k] = v === undefined ? true : v; return ""; });
  return out;
}
function ximg(a) {
  const s = slot(a.name);
  const alt = a.alt ?? s.alt ?? "";
  const pos = a.pos || s.pos || "50% 50%";
  const cls = a.class ? ` class="${a.class}"` : "";
  let tag;
  if (!s.src) {
    /* Photo not supplied yet: a toned block of the same shape */
    const label = a.label || CAT_LABEL[s.cat] || "Photo";
    tag = `<span class="ph${a.class ? " " + a.class : ""}" role="img" aria-label="${esc(alt || label)}" style="background:${phField(a.name)};aspect-ratio:${s.w || 4}/${s.h || 5}"><i><b data-slot="${esc(a.name)}">Photo</b>${esc(label)}</i></span>`;
  } else {
    const widths = Object.keys(s.src).map(Number).sort((x, y) => x - y);
    const srcset = widths.map((w) => `${s.src[w]} ${w}w`).join(", ");
    const fallback = s.src[widths.find((w) => w >= 960) || widths[widths.length - 1]];
    const load = a.eager ? ` loading="eager" fetchpriority="high"` : ` loading="lazy"`;
    tag = `<img${cls} src="${fallback}" srcset="${srcset}" sizes="${a.sizes || "100vw"}" width="${s.w}" height="${s.h}" alt="${esc(alt)}"${load} decoding="async" style="object-position:${pos};background-color:${s.tone || "#2a211b"}">`;
  }
  if (a.link) {
    const big = s.src ? srcOf(a.name, 2400) : "";
    return `<a class="lb-link" href="${big || "#"}" data-lightbox="${a.cat || s.cat || "all"}" data-cursor="View" aria-label="Open photo: ${esc(alt || CAT_LABEL[s.cat] || "photo")}">${tag}</a>`;
  }
  return tag;
}

function render(text, meta, depth = 0) {
  if (depth > 10) throw new Error("include depth exceeded");
  text = text.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => render(read(path.join(SRC, "partials", `${n}.html`)), meta, depth + 1));
  text = text.replace(/\{\{icon:([\w-]+)\}\}/g, (_, n) => { if (!icons[n]) throw new Error(`Unknown icon ${n}`); return icons[n]; });
  text = text.replace(/\{\{nav:([\w-]+)\}\}/g, (_, n) => (meta.nav === n ? 'aria-current="page"' : ""));
  text = text.replace(/\{\{src ([\w-]+)(?: (\d+))?\}\}/g, (_, n, w) => srcOf(n, w ? Number(w) : 960));
  text = text.replace(/\{\{pos ([\w-]+)\}\}/g, (_, n) => slot(n).pos || "50% 50%");
  text = text.replace(/\{\{bg ([\w-]+)(?: (\d+))?\}\}/g, (_, n, w) => bgOf(n, w ? Number(w) : 1600));
  text = text.replace(/\{\{page\.([\w-]+)\}\}/g, (_, k) => String(meta[k] ?? ""));
  text = text.replace(/\{\{site\.([\w-]+)\}\}/g, (_, k) => String(site[k] ?? ""));
  /* Landscape photos in a masonry gallery keep square corners: arches only suit portrait frames */
  text = text.replace(/class="gallery__item"([^>]*>\s*<x-img\s+name=")([\w-]+)"/g, (m, rest, n) => {
    const s = images[n];
    return s && s.w > s.h ? `class="gallery__item gallery__item--wide"${rest}${n}"` : m;
  });
  text = text.replace(/<x-img\s+([^>]*?)\s*><\/x-img>/g, (_, a) => ximg(attrs(a)));
  return text;
}

function bust(html) {
  return html.replace(/((?:href|src)=")(assets\/(?:css|js|vendor)\/[\w.-]+\.(?:css|js))"/g, (m, pre, p) => {
    const f = path.join(ROOT, p);
    if (!fs.existsSync(f)) return m;
    const h = crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex").slice(0, 8);
    return `${pre}${p}?v=${h}"`;
  });
}

const layout = read(path.join(SRC, "partials", "layout.html"));
const pages = fs.readdirSync(path.join(SRC, "pages")).filter((f) => f.endsWith(".html")).sort();
const sitemap = [];
for (const file of pages) {
  const raw = read(path.join(SRC, "pages", file));
  const m = raw.match(/^\s*<!--meta\s*(\{[\s\S]*?\})\s*-->/);
  const meta = m ? JSON.parse(m[1]) : {};
  const body = m ? raw.slice(m[0].length) : raw;
  meta.file = file;
  meta.slug = file.replace(/\.html$/, "");
  meta.canonical = SITE_URL + "/" + (file === "index.html" ? "" : file);
  meta.robots = meta.noindex || site.indexable === false ? "noindex, nofollow" : "index, follow, max-image-preview:large";
  meta.og_image = meta.og_image || "assets/img/og.jpg";
  meta.htmlclass = meta.htmlclass ?? "";
  meta.ttl = meta.ttl || meta.title;
  meta.schema = meta.schema || "";
  let html = render(layout, meta).replace("{{BODY}}", () => render(body, meta));
  html = bust(html);
  /* GitHub Pages serves 404.html at any depth: make its links resolve from the site root */
  if (file === "404.html") html = html.replace("<head>", '<head>\n  <base href="/">');
  if (/\{\{[^}]+\}\}|<x-img/.test(html)) throw new Error(`Unrendered placeholder in ${file}: ${html.match(/\{\{[^}]+\}\}|<x-img[^>]*>/)[0]}`);
  fs.writeFileSync(path.join(ROOT, file), html);
  if (!meta.noindex && file !== "404.html") sitemap.push({ loc: meta.canonical, pri: file === "index.html" ? "1.0" : "0.8" });
  console.log("built", file);
}

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  sitemap.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><priority>${u.pri}</priority></url>`).join("\n") +
  `\n</urlset>\n`);
fs.writeFileSync(path.join(ROOT, "robots.txt"), site.indexable === false
  ? `# Work in progress: not for search engines yet\nUser-agent: *\nDisallow: /\n`
  : `User-agent: *\nAllow: /\nDisallow: /preview-pack.html\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
console.log(`sitemap: ${sitemap.length} urls`);
