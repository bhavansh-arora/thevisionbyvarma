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

Quiet and photo-led, so the work is the colour. Ivory paper (`--paper`), warm ink (`--ink`) and one
deep kumkum red (`--accent`, the red of Tamil bridal silk) for small details only. One dark section
per page (`data-theme="dark"`) gives rhythm. Cormorant (display) and Jost (text) are self-hosted in
`assets/fonts/`; VARMA is set in spaced capitals as on the logo. Buttons are square-cornered: ink
(`.btn`), outline (`.btn--line`) or an underlined text link (`.tlink`). No gradients, textures or
decorative ornaments.

Everything is in `assets/css/main.css`, tokens at the top, in numbered parts. The building blocks:

- `.hero`: headline left, intro and buttons right, then a row of photos (four on the home page,
  three on inner pages with `.hero--three`; `.hero--text` has no photos).
- `.media`: the box every photo sits in; it sets the shape and crops with `object-fit`.
- `.intro` / `.lede`: one photo beside a large paragraph and a row of figures (`.stats`).
- `.shead`: section title left, a line of text or a link right.
- `.spread`: two photos beside a column of text (`.spread--flip` swaps sides).
- `.card` grid and `.more` rows (home), `.moments` with a sticky title, `.steps`, `.bento` for
  landscape photos, `.reels`, `.tl` (timeline), `.cats` (round links), `.rows` (preview pack).
- `.gallery`: an even grid of 4:5 frames; landscape photos (marked `--wide` by the builder) take two
  cells. `.gallery--4` has four columns on wide screens, `.gallery--land` crops all to 3:2.

Photos are never shown wider than they were taken (most are 720px), so they stay sharp.

Motion is one effect: `[data-reveal]` fades up as it scrolls into view (`assets/js/motion.js`, no
library; `--d` adds a small delay). Scrolling is the browser's own. With reduced motion, or if the
script fails, everything simply shows.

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
