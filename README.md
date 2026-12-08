# Varma Photography UK: website preview

Static site for The Vision by Varma (@thevisionby_varma), built by Code Bunny.
Live preview: https://thevisionbyvarma.codebunny.net (kept out of search engines until launch).

## Build

```bash
node build.mjs
```

Pages live in `src/pages/`, shared parts in `src/partials/`, site facts in `src/site.json`.
The builder writes the finished pages to the repo root, which GitHub Pages serves.

## The look

"Elegance in every frame." Warm ivory paper (`--paper`, `--card`), deep ink (`--ink`), kumkum red
(`--kumkum`, the red of Tamil bridal silk) and temple gold (`--gold`, `--gold-lt`), with wine and
night tones for the dark cards. Noto Serif Display (headlines, italics in kumkum or gold),
Instrument Sans (text) and DM Mono (small numbered labels) are self-hosted in `assets/fonts/`.

Every section sits in a large rounded card inset from the screen edge (`--frame`), so pages read as
a stack of frames. Labels are numbered automatically, `(01) · HELLO`, by a CSS counter on
`.shead .eyebrow` and `.num`. Buttons are pills (`.btn`, `--ghost`, `--line`, `--ink`, `--sm`) with
the arrow in its own circle; `.tlink` is an underlined text link, `.chip` / `.tag` are small pills.

Graphics are one small set, used the same way on every page (the GRAPHICS part of `main.css`, files
in `assets/img/`): a kolam rosette (the Tamil threshold drawing, `kolam-*.svg`) as a faint
watermark on dark, wine, red and tinted cards; film grain (`grain.svg`) on dark cards; gold
sparkles (`spark.svg`) in labels and marquees; a hand-drawn gold underline (`swash.svg`) under the
hero line of each page, the footer line and any `.swash`; the rotating seal (`{{> seal}}`,
`{{> seal-disc}}`, one per page); the rotating "Start your enquiry" badge in the footer;
viewfinder corners on photos (`.vf`); round stickers (`.sticker`), polaroids (`.pstack`) and big
outlined step numbers (`.stack__big`). Motion only spins and draws them; with reduced motion they
simply show.

Everything is in `assets/css/main.css`, tokens at the top. The building blocks:

- `.hcard`: the dark hero card. Its photos change like Instagram stories (`[data-slides]`, bars in
  `.hcard__stories`), with a glass review or fact card (`.hreview`, `.hfact`) on wide screens.
  `.hcard--page` for inner pages, `.hcard--text` + `.hcard__split` for pages without a big photo.
- `.statement`: a large paragraph that darkens word by word as it scrolls (`[data-words]`), with
  small photo pills inline (`.inl`).
- `.marquee`: a slow line of moments (`--big` for the brand line).
- `.bento8`: the home services grid of `.tile` cards (`--photo`, `--wine`, `--kumkum`), laid out
  with grid areas: two columns on tablets, twelve on desktops.
- `.days`: a sideways scroller of real days with arrow buttons (`[data-scroll-scope]`).
- `.film` / `.cinema`: the proposal film, `.stack`: booking steps that stack as you scroll,
  `.planner`: the booking builder, `.review` and `.cta-tile`, `.feed`: the Instagram grid.
- Inner pages: `.lede` (photo + large paragraph + `.stats`), `.moments` / `.mlist`, `.spread`,
  `.steps`, `.tl` (timeline), `.cats`, `.rows`, `.gallery` (landscape photos marked `--wide` by the
  builder take two cells), `.reels`.
- Footer: a dark card with the date check, a gold "Start your enquiry" ring, the site map and the
  name set large in gold (`.wordmark`, sized to fit by `[data-fit]` in `site.js`).

Photos are never shown wider than they were taken (most are 720px), so they stay sharp.

Motion (`assets/js/motion.js`, no library): `[data-reveal]` fades up into view (`--d` adds a delay),
the hero slides, the word-by-word statement and the scroller arrows. Scrolling is the browser's own.
With reduced motion, or if the script fails, everything simply shows and the hero stays on its first
photo.

The curtain (`src/partials/veil.html`, driven by `assets/js/site.js`): on the first page of a visit the
head script drops it before the first paint, the camera mark draws itself, the name rises and the
wedding count runs, then it lifts (after 2.3s and the hero photo, at most 4.5s; a tap or a key skips
it). Page changes swap only `<main>`: a kumkum sheet and an ink sheet with curved edges rise with the
next page's name, the page is swapped in behind them, and they lift off the top while the new hero
rises out of a soft zoom. The state lives in classes on `<html>`: `is-preloading`, `pt-cover`, `pt-in`
and `pt-leave`. With reduced motion there is no curtain and links load normally.

## Photos and reels

Every photo is a named slot in `src/images.json`, grouped by prefix: `w-` weddings, `pr-` proposal,
`pw-` pre-weddings, `b-` bride to be, `g-` graduations, `a-` autumn portraits, `ig-` Instagram grid.
All of them were taken from the public Instagram profile, reels and highlights, so they are
Instagram-size (360–1080 px wide). Add `?notes=1` to any page URL to see the notes.

To swap in the originals, keep the slot names:

1. Put the originals in a folder, e.g. `~/varma-photos/`.
2. Write a mapping file, e.g. `photos.json`:
   ```json
   { "w-couple": "IMG_2041.jpg", "g-stage": { "file": "stage.jpg", "pos": "50% 30%", "alt": "On stage at BPP University" } }
   ```
3. Run:
   ```bash
   python3 tools/images.py photos.json ~/varma-photos
   ```
   ```bash
   node build.mjs
   ```

The silent loops in `assets/video/` (`tamil`, `proposal`, `graduation`, `autumn`) are
cut from the reels, trimmed to skip the blurred transitions. They load only when on screen and are skipped with reduced motion or Save-Data.

## Settings (`assets/js/config.js`)

- `bookedDates` / `limitedDates`: the date check and the graduation planner read these. **The dates
  in the preview are examples.**
- `formEndpoint`, `whatsapp`, `email`: where enquiries go. With none set, the enquiry is copied and
  Instagram DM opens so the person can paste and send.
- `events`: the shoot types in the booking builder and the enquiry form.
- When ready to launch, set `"indexable": true` in `src/site.json` and rebuild.

## Content for the client to confirm

Everything below comes from the public Instagram profile. Nothing else was assumed.

- Name: Varma Photography UK / The Vision by Varma. Logo tagline: "Elegance in Every Frame."
- Bio: "UK Based | Since 2014", "Pre-Wedding | Model shoots", "500+ Weddings Captured",
  "Check out my Highlights", "DM to Book". 3,128 followers at the time of the build.
- "London" is inferred from the locations in the photos (Tower Bridge, Big Ben, the Thames) and the
  #london hashtags. Varma may cover more of the UK.
- **Consent to check:** Heena's quote on the proposal (from her collab post, Dgk7KptxeED), and the
  couples and graduates shown. The BPP graduation reels were collab posts with the graduate.
- **Not Varma's own post:** the bride by the window (DfjrHo8iMyo) is a collab first posted by
  @uk_storiesby_teju. It appears only in the Instagram grid (`ig-9`); check it before launch.
- Drafted copy to check: the five Tamil wedding moments (weddings.html), the pre-wedding benefits
  (pre-weddings.html), the graduation page text and planner options (graduations.html), the wedding
  kinds and guest counts in the enquiry form.
- Still needed from Varma: 30–40 originals, a photo for About (the logo card stands in for now),
  the real booked dates, where enquiries should go, and their own words for the About page.
