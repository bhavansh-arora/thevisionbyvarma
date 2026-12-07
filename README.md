# Varma Photography UK: website preview

Static site for The Vision by Varma (@thevisionby_varma), built by Code Bunny.
Live preview: https://thevisionbyvarma.codebunny.net (kept out of search engines until launch).

## Build

```bash
node build.mjs
```

Pages live in `src/pages/`, shared parts in `src/partials/`, site facts in `src/site.json`.
The builder writes the finished pages to the repo root, which GitHub Pages serves.

## Adding the real photos

Every photo position is a named slot in `src/images.json` (`hero-1`…`hero-4`, `w-1`…`w-12` weddings,
`p-1`…`p-9` pre-weddings, `e-1`…`e-4` engagements, `b-1`…`b-4` bride to be, `m-1`…`m-4` model shoots,
`portrait`). Until a slot has a photo it shows a blurred colour field.

1. Put the originals in a folder, e.g. `~/varma-photos/`.
2. Write a mapping file, e.g. `photos.json`:
   ```json
   { "hero-1": "IMG_2041.jpg", "w-1": { "file": "thaali.jpg", "pos": "50% 30%", "alt": "The thaali moment" } }
   ```
3. Run:
   ```bash
   python3 tools/images.py photos.json ~/varma-photos
   ```
   ```bash
   node build.mjs
   ```

## Settings (`assets/js/config.js`)

- `bookedDates` / `limitedDates`: the date check reads these. **The dates in the preview are examples.**
- `formEndpoint`, `whatsapp`, `email`: where enquiries go. With none set, the enquiry is copied and
  Instagram DM opens so the couple can paste and send.
- `events`: the shoot types in the booking builder and the enquiry form.
- When ready to launch, set `"indexable": true` in `src/site.json` and rebuild.

## Content for the client to confirm

Everything below comes from the public Instagram profile. Nothing else was assumed.

- Name: Varma Photography UK / The Vision by Varma
- "UK Based | Since 2014", "Pre-Wedding | Model shoots", "500+ Weddings Captured", "DM to Book"
- Highlights used as galleries: Tamil wedding, St Paul's, Bride to be, Pre-wedding, Engagement, Gear
- Still needed from Varma: 30–40 favourite photos, a portrait for About, the real booked dates, where
  enquiries should go (email / WhatsApp / DM), and their own words for the About page.
- Copy to check: the Tamil wedding "moments" list on weddings.html, the pre-wedding benefits on
  pre-weddings.html, and the guest-count options in the enquiry form.
