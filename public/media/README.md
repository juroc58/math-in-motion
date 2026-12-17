# Math in Motion — Manim Media Assets

Place pre-rendered Manim media assets here for use in deck cards.

## Usage

Add optional `mediaUrl`, `mediaType`, and `mediaAlt` fields to any card in
`content/decks/*.json`:

```json
{
  "id": "w1-example",
  "type": "intuition",
  "title": "Wave propagation",
  "hook": "...",
  "takeaway": "...",
  "mediaUrl": "/media/wave-propagation.mp4",
  "mediaType": "video",
  "mediaAlt": "A Manim animation showing wave propagation through a medium"
}
```

- `mediaUrl`: Path relative to `public/`, e.g. `/media/wave-propagation.mp4`
- `mediaType`: `"video"` (default) or `"image"`
- `mediaAlt`: Accessibility alt text

All media fields are optional — existing cards without them are unaffected.

## Recommended formats

- Video: `.mp4` (H.264), `.webm`
- Image: `.png`, `.jpg`, `.svg`

Render Manim animations with `manim -pql` or `manim -pqh` and place the
output file in this directory.
