# Grand Avenue Decoration — Portfolio Site

Luxury interior-design portfolio for **Grand Avenue Decoration / جراند افينيو للديكور**, Abu Dhabi.
Single-file static site: black + gold royal aesthetic, animated hero, tiered portfolio gallery.

## Run it

Open `index.html` in a browser. There is no build step and no dependencies.

To serve it locally over HTTP instead of `file://`:

```bash
npx serve .          # or: python -m http.server
```

## Structure

```
index.html            the entire site (embedded CSS + JS)
media/                web-ready assets  (10 MB)
  hero/
    hero.mp4          3.81 MB  — primary hero video source
    hero.webm         5.24 MB  — fallback (larger; see note)
    hero-poster.jpg   0.11 MB  — shown on mobile / reduced-motion
  gallery/            14 portfolio images
  logo.jpg
tools/
  build-hero.mjs      regenerates media/hero/* from the original WebP
Assets/Public/        ORIGINAL source files — never modified
```

### Why `media/` and not `assets/`

Windows is case-insensitive, so an `assets/` folder resolves to the **same directory**
as the existing `Assets/` originals folder (verified: identical inode). That works
locally but 404s on case-sensitive Linux hosts (Netlify, Vercel, nginx). Web assets
therefore live in `media/`, which has no such collision.

## The hero video

`Assets/Public/Fly Through.webp` is a **31 MB animated WebP** — 1920×1080, 750 frames,
33 ms each = a 25-second infinite loop.

Two things about it drove the design:

1. **It's very bright.** The clip is a 3D camera move over framed portfolio photos in a
   white studio space; measured average frame luminance is RGB ~150–220. Gold text placed
   on it raw is illegible. The fix is a **layered CSS scrim** (`.hero-scrim`) over the
   untouched video — dark linear + radial gradients plus a faint gold overlay wash.
   **Tune the gradient stops in CSS; never re-encode the video for darkness.** Baking the
   darkening in with ffmpeg was tried and looked muddy and grey, and isn't adjustable after.

2. **31 MB is too heavy.** Re-encoding gives an identical 1920×1080 / 750f / 25.0 s result
   at **3.81 MB** — an 8× reduction.

To regenerate the video files:

```bash
node tools/build-hero.mjs      # needs ffmpeg on PATH
```

> ffmpeg's native decoder **cannot read animated WebP** ("image data not found") — a decoder
> limitation, not a corrupt file. `build-hero.mjs` therefore walks the RIFF `ANMF` chunks
> itself and re-wraps each frame's VP8 payload as a standalone WebP before encoding.

**MP4 is listed first** in the `<video>` element because here H.264 beat VP9 (3.81 MB vs
5.24 MB) — the reverse of the usual assumption.

### Bandwidth gating

The video is only attached on screens ≥769 px with motion allowed. On phones, tablets and
for `prefers-reduced-motion`, sources are never added, so those clients download the 110 KB
poster and **never fetch the 3.8 MB video**. Verified in-browser across four configurations.

## Gallery tiering

The source images vary a lot in quality, so tile size is matched to resolution:

- **Large tiles** — the sharp AVIF/WebP renders (up to 1800×947).
- **Small tiles** — the 168–597 px watermarked social crops, sized so softness never shows.

Nothing was discarded; all 14 gallery images are used. Tile spans are chosen so the
4-column grid closes flush (the final row previously filled only 48% of the width).

## Contact details

Taken from the client's own portfolio images:

- Phone / WhatsApp — `+971 52 971 0832`
- Instagram — `@grand_interiordesign`
- Showroom — Abu Dhabi, Al Dana, Floor 0

## Accessibility

Semantic landmarks, alt text on every image, gold `:focus-visible` rings, a skip link,
and a lightbox with arrow-key navigation, Escape-to-close, focus trapping and focus
restoration. All motion respects `prefers-reduced-motion`.

## Not included

Full Arabic RTL translation (the UI is English with Arabic brand accents), a contact-form
backend (contact uses direct call/WhatsApp/Instagram links, so no server is needed), and a CMS.
