# Build Summary — Grand Avenue Decoration Portfolio Site

**Date:** 2026-08-04
**Status:** Complete and verified. Ready for production deployment.

---

## Starting point

The project folder contained **only** `Assets/Public/` with 16 image/video files. No code,
no `package.json`, no git repository. Everything below was built from that.

**Brief:** a royal/luxury portfolio web app for Grand Avenue Decoration
(جراند افينيو للديكور), an interior decor business in Abu Dhabi — gold, black and white,
with `Fly Through.webp` as the opening background and the portfolio images presented
creatively in a gallery.

---

## What was delivered

| File / dir | Purpose |
|---|---|
| `index.html` | The entire site — embedded CSS + JS, no build step, no dependencies |
| `media/hero/hero.mp4` | 3.81 MB hero video (from the 31 MB original) |
| `media/hero/hero.webm` | 5.24 MB fallback source |
| `media/hero/hero-poster.jpg` | 116 KB still, used on mobile / reduced-motion |
| `media/gallery/` | 14 portfolio images, semantically renamed |
| `media/logo.jpg` | Brand mark |
| `tools/build-hero.mjs` | Regenerates the hero video from the original WebP |
| `README.md` | Setup, architecture and rationale |
| `CHANGES.md` | This document |
| `Assets/Public/` | The 16 original files — **never modified** |

**Sections built:** fixed nav (with mobile drawer) → hero → about + stats → portfolio
gallery (12 tiles + lightbox) → services (6 cards) → showroom → contact → footer.

**Design system:** `#0A0A0A` black base, `#C9A24B` brand gold with light/deep variants,
`#F7F5F0` warm off-white. Cormorant Garamond display serif + Jost sans. Gold is used only
for hairlines, thin borders and text — never large filled blocks, which reads cheap.

**Language:** English UI with Arabic brand accents (جراند افينيو للديكور in hero, nav,
footer and every section eyebrow). No full RTL mirroring.

**Contact details** — recovered from text baked into the portfolio images:
`+971 52 971 0832` (click-to-call + WhatsApp), `@grand_interiordesign`,
Abu Dhabi — Al Dana, Floor 0.

---

## Key findings from asset investigation

Every asset was decoded and viewed before any code was written. Four findings shaped the build.

### 1. The hero asset is not what its filename suggests

`Fly Through.webp` is a **31 MB animated WebP** — 1920×1080, **750 frames** at 33 ms each
= a **25-second infinite loop** (parsed directly from the RIFF/VP8X/ANIM/ANMF chunk headers).

But its content is *not* a dark architectural fly-through. It is a 3D camera move over
framed portfolio photos floating in a **bright white studio space**. Measured average frame
luminance: **RGB ~150–220 of 255**.

Placing gold text on it raw would have been illegible and would have fought the requested
royal aesthetic.

**Resolution:** a layered CSS scrim (`.hero-scrim`) over the *untouched* video — dark linear
+ radial gradients plus a faint gold overlay wash. Baking the darkening into the video with
ffmpeg `eq`/`colorbalance` was tested first and produced a muddy grey result that could not
be adjusted afterwards. Because the scrim is CSS, the darkness is tunable with no re-encode.

### 2. ffmpeg cannot decode animated WebP

ffmpeg's native decoder fails on the container with `image data not found`. The file is
**structurally valid** — this is a known decoder limitation, not corruption.

`tools/build-hero.mjs` works around it by walking the `ANMF` chunk list and re-wrapping each
frame's VP8 payload as a standalone simple-format WebP, which ffmpeg reads as an image
sequence. All 750 frames extract cleanly.

### 3. Re-encoding is an 8× win

| | Size |
|---|---|
| Original animated WebP | 30.69 MB |
| **H.264 MP4 (crf 26)** | **3.81 MB** |
| VP9 WebM (crf 36) | 5.24 MB |

Identical output: 1920×1080, 750 frames, 25.0 s, yuv420p — verified with `ffprobe`.

Note VP9 came out **larger** than H.264 here, the reverse of the usual assumption, so
**MP4 is listed first** in the `<video>` element.

### 4. The JPG files are weak

`1–4.jpg` and `images.jpg` are 168–597 px social-media crops carrying watermarks, and two are
ad creatives with Arabic marketing text rather than clean interiors. The `.avif`/`.webp` files
are the sharp, genuinely luxurious assets.

**Resolution — tiered gallery:** large mosaic tiles are bound to the high-resolution assets
(up to 1800×947); the small crops occupy small tiles where their softness never shows.
Nothing was discarded — all 14 gallery images are used.

### 5. The logo has a grey gradient background

`logo.jpg` corner pixels measure RGB 68,68,68 → 20,20,20 — a dark **gradient**, not flat
black. Dropped straight onto a black nav it would show a visible grey box. It is therefore
seated in a `#141414` circular panel with an inner vignette, and brightened
(`brightness(1.3)`) so the gold reads.

---

## Bugs found and fixed during verification

Screenshot review caught three real defects that static inspection had missed:

1. **Service icons rendered at 211×393 px instead of 38×38.** The wrapper was a bare
   `<span>` with `display:inline`, which ignores `width`/`height`, so the inline SVG expanded
   to its intrinsic ratio — pushing every card to 476 px tall and shoving the descriptive
   paragraphs out of view. Fixed with `display:block` and explicit SVG dimensions; the same
   latent issue was fixed pre-emptively on the contact and address icons.

2. **Gallery last row filled only 48% of the width** at 1440 px, leaving a visible gap.
   Fixed by widening the final two tiles (`.t-fill`) and adding `grid-auto-flow:dense`.
   Measured after fix: 99% (remainder is the column gap).

3. **Services grid left 2 empty cells** exposing the container background as a gold-tinted
   void — 6 cards in a 4-column `auto-fit` grid. Changed to an explicit 3-column layout
   (3→2→1 responsive).

Also polished: the hero crest was too dark and small (enlarged, brightened, vignette
softened), and the tagline broke awkwardly mid-word as `FIT-/OUT` (rebalanced with
separators and `text-wrap:balance`).

### A latent deployment bug, caught and fixed

Web assets were initially placed in `assets/`. Verification revealed that on Windows this
resolved to the **same directory** as the existing `Assets/` originals folder — confirmed by
identical inode `3377699721120698`. It worked locally but would have **404'd every image**
on case-sensitive Linux hosts (Netlify, Vercel, nginx).

Web assets were moved to `media/` (no case collision), all 21 references updated, staged
copies verified byte-identical before deleting anything, and the full test suite re-run.

---

## Performance work

**Hero bandwidth gating.** Video sources are attached by JS only on screens ≥769 px with
motion allowed. On phones, tablets and under `prefers-reduced-motion`, no `<source>` is ever
added — those clients receive the 116 KB poster and **never fetch the 3.8 MB video**.
Confirmed by network inspection across four configurations.

**Images.** `loading="lazy"` + `decoding="async"` on all gallery images; hero poster eager.
Total gallery payload 744 KB across 14 images.

---

## Accessibility

- Semantic landmarks, skip link, alt text on every image
- Gold `:focus-visible` rings throughout
- Lightbox: arrow-key navigation, Escape to close, focus trapped inside the dialog, and
  focus **restored to the originating tile** on close
- All motion respects `prefers-reduced-motion` — reveals render statically, video suppressed
- Body text meets ≥4.5:1 contrast

---

## Verification results

A headless-Chrome suite was run rather than relying on visual inspection alone.
**10/10 checks pass** across six viewport/motion configurations:

```
PASS  desktop loads video
PASS  mobile 375 SKIPS video
PASS  tablet 768 SKIPS video
PASS  reduced-motion SKIPS video
PASS  no broken images anywhere
PASS  no console errors
PASS  no failed requests
PASS  no horizontal overflow
PASS  reduced-motion reveals all visible
PASS  lightbox opens/keys/closes
```

Also verified **served over HTTP** (not just `file://`): all routes 200, video streaming with
`Content-Type: video/mp4` and `Accept-Ranges: bytes`, Google Fonts loading live, 0 console
errors, 0 failed requests, 0 broken images after scroll.

`ffprobe` confirms the encode: `1920x1080, 750 frames, 25.000000s, yuv420p, h264`.

**Originals integrity:** all 16 files present in `Assets/Public/`, with
`Fly Through.webp` at its exact original 32,182,246 bytes.

### Two things that looked like bugs but were not

Recorded here so they are not re-investigated later:

- **`showroom.webp` reported "broken"** in early runs across every animated viewport. The
  file is a valid 800×534 WebP, byte-identical to its original. The cause was the test
  harness sampling `document.images` before the lazy image finished decoding — it passed
  under reduced-motion purely because of different timing. Resolved by having the harness
  force `loading="eager"` and await the load event; 0 broken thereafter.
- **A large empty void below the gallery** in full-page screenshots, with later sections
  missing. `fullPage` capture resizes the viewport, so `IntersectionObserver` never fired for
  those sections. A realistic incremental scroll leaves **0 elements hidden**.

---

## Known trade-offs

- **`hero.webm` (5.24 MB) is larger than `hero.mp4` (3.81 MB)** and serves only as a
  fallback. Deleting it would roughly halve the hero payload at the cost of some older-browser
  coverage.
- **Stats in the About section (10+ years, 250+ projects, 100% in-house) are placeholders.**
  They read as plausible but were not supplied by the client — replace with real figures
  before launch.
- **Showroom opening hours (Sat–Thu, 9:00–19:00) are assumed**, not sourced from the assets.
- The repository intentionally contains both the 31 MB original and its 3.8 MB derivative so
  the build is fully reproducible from a fresh clone.

---

## Out of scope

Full Arabic RTL translation (UI is English with Arabic accents), a contact-form backend
(contact uses direct call/WhatsApp/Instagram links, so no server is required), and a CMS.
