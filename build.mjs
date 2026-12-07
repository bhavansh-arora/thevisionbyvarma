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
    tag = `<span class="ph"${cls} role="img" aria-label="${esc(alt)}" style="--tone:${s.tone || "#2a211b"};aspect-ratio:${s.w || 4}/${s.h || 5}"><i>${esc(a.name)}</i></span>`;
  } else {
    const widths = Object.keys(s.src).map(Number).sort((x, y) => x - y);
    const srcset = widths.map((w) => `${s.src[w]} ${w}w`).join(", ");
    const fallback = s.src[widths.find((w) => w >= 960) || widths[widths.length - 1]];
    const load = a.eager ? ` loading="eager" fetchpriority="high"` : ` loading="lazy"`;
    tag = `<img${cls} src="${fallback}" srcset="${srcset}" sizes="${a.sizes || "100vw"}" width="${s.w}" height="${s.h}" alt="${esc(alt)}"${load} decoding="async" style="object-position:${pos};background-color:${s.tone || "#2a211b"}">`;
  }
  if (a.link) {
    const big = s.src ? srcOf(a.name, 2400) : "";
    return `<a class="lb-link" href="${big || "#"}" data-lightbox="${a.cat || s.cat || "all"}" data-cursor="View" aria-label="Open photo: ${esc(alt)}">${tag}</a>`;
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
  text = text.replace(/\{\{page\.([\w-]+)\}\}/g, (_, k) => String(meta[k] ?? ""));
  text = text.replace(/\{\{site\.([\w-]+)\}\}/g, (_, k) => String(site[k] ?? ""));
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
