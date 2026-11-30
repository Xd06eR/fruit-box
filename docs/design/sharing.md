# Sharing and records

Records are local-only; sharing is a result link with an OG preview card. This doc fixes the records schema, the share payload codec, the result route, and the OG renderer. The game rules live in [game.md](game.md); the card's visual language lives in [DESIGN.md](../../DESIGN.md).

## Records (own record only, no backend)

- localStorage `fruit-box.records.v1`, zod-validated at the boundary; a corrupt entry drops per mode, valid ones are kept.
- Stores per mode: best `{score, cleared bitmap (170 booleans), digits (170-char string of the opening board), date}`. Digits plus the cleared bitmap let the result page and the OG card redraw the end-of-game board exactly; digits alone reconstruct the opening board for Play this board.
- The menu's per-mode cards show the stored best (`Best <score>/170 · <date>`, or "No record yet"); a card's share button is disabled when no record exists.

## Share payload

- Share is a result link, not an image: the payload `{mode, score, digits, cleared}` is bit-packed (2 bits mode, 8 bits score, 170 x 4 bits digits, 170 x 1 bit cleared = 860 bits, padded to 108 bytes) and base64url-encoded into a fixed 144-char code.
- The share button copies `https://<host>/r/<code>` to the clipboard; a toast confirms "Link copied to clipboard" or reports "Share failed". No share sheet, no download, no clipboard image. Two outlets: end-of-game overlay and the menu's per-mode cards (Classic/Blitz/Zen).

## Result route

- `/r/:code` is served by a serverless function (`api/result.ts`) that fetches the app shell same-origin, injects per-result meta (`title`, `description`, `og:type`, `og:title`, `og:description`, `og:image`, `og:image:width`, `og:image:height`, `og:url`, `twitter:card`, `noindex`, plus a `canonical` link), and returns the HTML; responses are cached per code (`public, s-maxage=3600, stale-while-revalidate=86400`). `vercel.json` rewrites `/r/:code` to `/api/result?code=:code`.
- The same URL in a browser boots the app, which decodes the payload and renders a result page: the real board visuals (non-interactive `BoardView`), mode, score, Play (fresh random board in that mode), Play this board (the shared exact board), and Menu. An invalid code renders a friendly invalid-link state.
- Links are tied to the origin that issued them: on localhost a link resolves only on that machine while the server runs; deployed to Vercel, it works for anyone.

## OG preview image

- `/api/og?c=<code>` (`api/og.ts`), rendered at request time by `api/ogRender.ts`: satori lays the card out as HTML/CSS into SVG, `@resvg/resvg-wasm` rasterizes to a 1200x630 PNG. Responses are cached for a day in the browser and a week on the CDN (`max-age=86400, s-maxage=604800, stale-while-revalidate=604800`).
- The card is a landscape two-column design in the game's visual language: left panel (FRUIT BOX, mode chip, score / 170, call to action), right side the wood-framed board with the game's own apple artwork on isolated-square gingham and cleared cells as plain cloth. Invalid codes render a generic branded card so previews never hard-fail.
- Renderer constraints: rounded elements are expensive in the satori + resvg pipeline, so apples and gingham are embedded images (the apple artwork is rasterized once per size and reused as PNG data URIs) and only the frame, cloth, and mode chip keep rounding. Nunito ExtraBold and Baloo 2 ExtraBold are inlined as base64 TTF (SIL OFL 1.1, see `api/nunito-OFL.txt` and `api/baloo2-OFL.txt`) so rendering needs no network.
- Both functions are Node runtime with web-standard `fetch` handlers. Zero-config builds do not support tsconfig path mappings, so everything the functions import resolves without the `@/` alias at runtime (type-only imports are erased); wasm assets resolve via `require.resolve` of package export-map subpaths so bundlers trace them.
