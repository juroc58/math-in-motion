# Math in Motion

Math in Motion is a free, ad-free, offline-capable PWA that teaches STEM concepts through short, vertical swipe-card lessons. There is no backend, login, database, or payment system: decks are bundled JSON, interactive simulations run entirely in the browser, and progress is saved in `localStorage`.

## Run locally

```bash
npm install
npm run dev      # start the dev server at http://localhost:3000
npm run build    # production build (statically prerendered pages)
npm run start    # serve the production build
```

Other helpful checks:

```bash
npm run validate:decks   # validate content/decks/*.json
npm run check:airfoil    # dev-only airfoil slider mapping check
npm run lint             # ESLint
```

## Project layout

- `content/decks/` — JSON deck definitions (`waves-intro.json`, `vectors-and-motion.json`, `fluid-mechanics.json`).
- `src/app/` — Next.js App Router pages (`/`, `/deck/[slug]`, `/explore`, `/for-you`, `/offline`) and global styles.
- `src/components/` — card renderers, the swipe deck shell, interactive simulations, and service-worker registration.
- `src/lib/` — shared types, the deck registry, `localStorage` persistence, and small utilities.
- `public/sw.js` — service worker that precaches the app shell and serves stale-while-revalidate pages/content with an offline fallback.
- `public/media/` — pre-rendered Manim videos and images (see `public/media/README.md`).
- `scripts/validate-decks.mjs` — deck/schema validator used as a CI gate.

## Adding a deck

1. Create `content/decks/<slug>.json`. The filename (without `.json`) should match the deck's `slug`.
2. Register the JSON import and entry in `src/lib/decks.ts`.
3. Run `npm run validate:decks` to check the schema, slider ids, and media paths.

### Deck schema summary

Required deck fields:

```json
{
  "id": "my-deck",
  "slug": "my-deck",
  "title": "My Deck",
  "cards": []
}
```

Optional deck fields: `subject`, `gradeLevel`, `tags`, `description`, `shortLabel`, and `shortUrl` (use the real Short video URL per deck; omit `shortUrl` if there is no video link).

Every card requires `id` (unique within the deck), `type` (`intuition`, `formula`, `interactive`, or `quiz`), and `title`. Cards may also include optional `mediaUrl` (a path under `/media/`), `mediaType` (`"video"` default or `"image"`), and `mediaAlt`.

### Card types

- `intuition` — `hook` and `takeaway` strings.
- `formula` — `equation` (LaTeX, rendered with KaTeX) and `variables`: `[{ "symbol": "v", "meaning": "velocity" }]`.
- `interactive` — `variant`, `description`, and `sliders`: `[{ "id", "label", "unit", "min", "max", "step", "value" }]`.
- `quiz` — `question`, `options` (`[{ "id", "text" }]`), `correctId`, and `explanation`.

### Interactive variants

Slider ids must match the variant's expected ids (the validator enforces this):

- `sine-wave` — `amp`, `freq`
- `vector-addition` — `aMag`, `aAng`, `bMag`, `bAng`
- `projectile-motion` — `speed`, `angle`
- `airfoil-flow` — `aoa`, `thickness`, `camber`

### Media

Place Manim-rendered assets in `public/media/` and reference them from cards as `/media/<filename>`. See `public/media/README.md` for supported formats and an example.

### Before release

Add a real `shortUrl` to each deck once its Short is published; until then the 'Watch the Short' button is hidden.
