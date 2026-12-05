# Pandoria — world prototype

A standalone, walkable 2D pixel-art hub for Personal OS Quest. Plain HTML5 canvas and vanilla JS: no build step, no backend, no CDNs, no external assets.

## Run
Open `index.html` in a browser (double-click works; `file://` is fine).

## Controls
- **Desktop:** WASD or arrow keys. Esc / Enter / Space closes a panel.
- **Mobile:** tap a tile to walk there, or tap a building to walk to its door.
- Walk onto a glowing door to open that zone's panel.

## Zones
| Building | Purpose (placeholder) |
|---|---|
| The Tavern | Dashboard |
| The Academy | Habits |
| Neon District | Followed bands / games / films |
| The Observatory | Calendar |
| The Forge | Projects |
| Eternal Market | Cosmetics shop |
| The World Tree | Achievements |
| The Vault | Journal |

All panel content is **example data**; nothing is wired to the API yet.

## Notes
- The hero reuses the `body` grid from `packages/sprites/src/art.ts`, recoloured to the Pandoria palette, with a generated 1px outline and a 2-frame walk.
- Tiles, buildings and roof emblems are drawn in code at 16x16 per tile (`game.js`).
- Palette: near-black `#0A0A0A`, graphite, violet `#7A4BFF`, cyan, silver.
- Integer pixel scaling (`image-rendering: pixelated`), camera follows the hero; tested at 360px wide.
- `window.__pandoria` exposes state for debugging.

## Next steps
Hook panels to the existing `/api` endpoints, add zone interiors, and fold into `packages/web` if the direction is approved.
