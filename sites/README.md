# Venture sites

Four standalone static sites. They're plain HTML, CSS and JS with no build step, no trackers and no external requests. Every folder is self-contained, so you can deploy each one on its own.

| Folder | Domain | Scene |
|---|---|---|
| `pandoria/` | pandoria.online | Day meadow that turns into the twilight city as you scroll |
| `the-emporium/` | the-emporium.app | Autumn forest with a glowing path |
| `palladium-nexus/` | palladium-nexus.app | Twilight neon city |
| `earth-2-0/` | earth-2-0.app | Calm day meadow, single screen |

## What's in each folder

```
index.html            the page
mentions-legales.html placeholder, with TODO markers (complete before going public)
privacy.html          privacy notice, with TODO markers
favicon.svg           pixel favicon
_headers              Cloudflare Pages headers (strict CSP, nosniff, etc.)
assets/base.css       shared UI chrome        ┐ identical in every folder:
assets/pixel.js       pixel scene engine      │ edit one copy, then copy it
assets/fonts/         self-hosted woff2 + OFL ┘ to the other three
assets/site.css       this site's colours and sections
assets/site.js        this site's scene and widgets
```

Pandoria also has `app/index.html`, a placeholder for the "Begin your journey" link at `/app`.

The scenes are drawn in code on a low-resolution canvas and scaled up with `image-rendering: pixelated`. They use no image files and no downloaded art. Animation is capped at 30 fps and stops completely under `prefers-reduced-motion`, which leaves a static frame.

The forms (`data-todo="contact-endpoint"` and `data-todo="waitlist-endpoint"`) send nothing yet. On submit they show a "coming soon" message. When you connect a backend, update the form's `action`, the CSP's `form-action` in `_headers`, and `privacy.html`.

## Preview locally

```bash
cd sites/pandoria
```

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. Fonts need http, so opening the file directly with `file://` won't load them.

## Deploy one folder to Cloudflare Pages

### Option A: Direct upload with Wrangler (simplest)

```bash
npx wrangler pages project create pandoria --production-branch main
```

```bash
npx wrangler pages deploy sites/pandoria --project-name pandoria
```

Repeat for `the-emporium`, `palladium-nexus` and `earth-2-0`, each with its own project name.

### Option B: Git integration

In the Cloudflare dashboard, go to Workers & Pages → Create → Pages → Connect to Git and pick this repo. Then, for each site, create a separate Pages project with:

- **Production branch:** `main` (or this branch for a preview)
- **Framework preset:** None
- **Build command:** leave empty
- **Build output directory:** `sites/<folder>`, e.g. `sites/the-emporium`

Optionally, set **Build watch paths** to `sites/<folder>/*` so a change to one site doesn't redeploy the other three.

### Custom domain and privacy

1. In the Pages project, go to Custom domains, add the domain (e.g. `pandoria.online`) and follow the DNS steps.
2. While the sites aren't public, put each one behind **Cloudflare Access** (Zero Trust → Access → Applications → Self-hosted). Add both the custom domain and the `*.pages.dev` hostname, and allow only your own identity.
3. Preview deployments (`<hash>.<project>.pages.dev`) are public by default. Enable Access for previews in the project settings too.

## Before going public

- [ ] Complete `mentions-legales.html` (every `TODO`).
- [ ] Connect the forms, then update `privacy.html` and `_headers`.
- [ ] Check the design tokens in `assets/base.css` against vx-machina.xyz (see the TODO there).
- [ ] Replace the placeholder items, events and `/app` page.

## Fonts

Press Start 2P, Space Grotesk and JetBrains Mono are self-hosted (latin subset, from Fontsource) under the SIL Open Font License 1.1. The licence texts sit next to the files in `assets/fonts/` and must stay with them.
