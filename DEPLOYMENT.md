# Deployment / Production Notes

The site is a static bundle with **no build step and no runtime dependencies**. Any static
host will serve it. Deploy the repository root.

## Before launch — content to confirm

These are the only items that need a decision from the client. Everything else is production-ready.

| Item | Where | Current value | Action |
|---|---|---|---|
| Company stats | About section | `10+` years, `250+` projects, `100%` in-house | **Placeholders** — replace with real figures |
| Opening hours | Showroom section | Sat–Thu, 9:00 AM – 7:00 PM | **Assumed** — confirm |
| Google Maps link | Contact card | Search query `Al+Dana+Abu+Dhabi` | Swap for the exact place URL |
| Domain | — | — | Point DNS, then set canonical + OG tags |

Contact details (`+971 52 971 0832`, `@grand_interiordesign`, Al Dana Floor 0) were taken from
the client's own portfolio images and should be correct — worth a final confirmation.

## Deploy

Pick whichever host you prefer; the site is plain static files.

```bash
# Netlify
netlify deploy --prod --dir .

# Vercel
vercel --prod

# GitHub Pages — Settings > Pages > deploy from branch `main`, folder `/ (root)`

# Cloudflare Pages — connect the repo, leave the build command empty, output dir = /
```

**No build command. No output directory transformation. No environment variables.**

### Case sensitivity — important

Web assets live in `media/`, deliberately **not** `assets/`. On Windows an `assets/` folder
collides with the existing `Assets/` originals directory (they resolve to the same inode),
which works locally but 404s every image on case-sensitive Linux hosts. Do not rename
`media/` to `assets/`.

## Recommended host configuration

Cache the fingerprint-free media aggressively but keep HTML fresh:

```
# Netlify — _headers  |  Vercel — vercel.json headers
/media/*
  Cache-Control: public, max-age=31536000, immutable

/index.html
  Cache-Control: public, max-age=0, must-revalidate
```

Ensure the host sends `Accept-Ranges: bytes` for `media/hero/hero.mp4` so the video seeks
and streams properly. Most static hosts do this by default — verified working under
`npx serve`.

## Optional size reduction

`media/hero/hero.webm` (5.24 MB) is **larger** than `media/hero/hero.mp4` (3.81 MB) and acts
only as a fallback source. Deleting it and removing the corresponding `data-webm` attribute
from `index.html` roughly halves the hero payload, with a small loss of older-browser coverage.

Note that on phones, tablets and under `prefers-reduced-motion` the video is never requested
at all — those visitors only download the 116 KB poster.

## Regenerating the hero video

Requires `ffmpeg` on PATH:

```bash
node tools/build-hero.mjs
```

Reads `Assets/Public/Fly Through.webp` and writes `hero.mp4`, `hero.webm` and
`hero-poster.jpg` into `media/hero/`. Reproducible — reruns produce identical sizes.

To change the scrim darkness over the hero, edit the gradient stops in the `.hero-scrim`
rule in `index.html`. **Do not re-encode the video to darken it** — see `CHANGES.md` for why.

## Post-deploy checks

1. Load the site on a desktop browser — hero video autoplays and loops seamlessly.
2. Open DevTools Network at a 375 px viewport — confirm `hero.mp4` is **not** requested.
3. Enable "Emulate prefers-reduced-motion" — confirm no autoplay and static reveals.
4. Click a gallery tile — lightbox opens; arrow keys navigate; Escape closes.
5. Tap the phone and WhatsApp links on a real mobile device.
6. Check the console is clean and no request 404s.

## Future enhancements

Not built, listed roughly by value:

- **Real project case studies** — group images per project with a title, brief and outcome
  rather than a single flat gallery.
- **Full Arabic RTL version** — a genuine `dir="rtl"` layout with translated copy, valuable
  for local Abu Dhabi clients. Currently English UI with Arabic brand accents only.
- **Contact form** — needs a backend or a service (Netlify Forms, Formspree). Direct
  call/WhatsApp links work with no server today.
- **More/higher-resolution photography** — five of the current images are low-resolution
  social crops. Better source files would let them fill large gallery tiles.
- **SEO/social** — Open Graph and Twitter card tags, `sitemap.xml`, `robots.txt`,
  LocalBusiness JSON-LD schema.
- **Analytics** — privacy-friendly option such as Plausible or Cloudflare Web Analytics.
