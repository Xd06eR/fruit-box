# Sharing and records

Records are local-only; sharing is a result link with an OG preview card. This doc fixes the records schema, the share payload codec, the copy toast, the site metadata, the result route, and the OG renderer.

## Records (own record only, no backend)

- localStorage `fruit-box.records.v1`, zod-validated at the boundary; a corrupt entry drops per mode, valid ones are kept.
- Stores per mode: best `{score, cleared bitmap (170 booleans), digits (170-char string of the opening board), date}`. Digits plus the cleared bitmap let the result page and the OG card redraw the end-of-game board exactly; digits alone reconstruct the opening board for Play this board.
- The menu shows the stored best per mode (`Best <score>/170`, or "No record yet"); a mode's share icon button renders only when a record exists.
- Any game of a mode can hold that mode's best; records never separate seeded games from unseeded ones.

## Share payload

- Share is a result link, not an image: the payload `{mode, score, digits, cleared}` is bit-packed (2 bits mode, 8 bits score, 170 x 4 bits digits, 170 x 1 bit cleared = 860 bits, padded to 108 bytes) and base64url-encoded into a fixed 144-char code.
- The share button copies `https://<host>/r/<code>` to the clipboard; a toast confirms "Link copied to clipboard" or reports "Share failed". The toast is a centered pill fixed to the viewport's bottom edge (`text-align: center`, `max-width: calc(100% - 24px)`) — wrapped lines stay centered and it never outgrows a narrow or zoomed screen. It lives at body level, so it survives screen transitions and finishes its dwell on whatever screen the user has moved to. The success pill is the wood edge fill; the failure pill is the warn fill, cream text either way. The toast enters in 180ms (16px rise, fade-in), dwells 3000ms, exits in 160ms (8px drop, fade-out), and is removed when the exit ends — the removal timer matches the exit duration; a new share replaces any live toast instantly, so only one toast exists at a time. Success plays the click blip; failure plays the invalid-move blip. Under reduced motion the animations do not run — the pill appears and leaves on the same timers. No share sheet, no download, no clipboard image. Two outlets: the end-of-game overlay and the menu (the Classic hero card and the Blitz/Zen rows, each when it holds a record).

## Site metadata

- The shell is the site's only indexable page (result pages carry `noindex`), so its metadata is the site's search and share face. Its description is `Drag a rectangle around apples that total exactly 10. Can you clear the whole box?` — the same sentence `metaFor` returns for an invalid code, pinned to it by a test.
- The shell's social card: `og:type` website, `og:title` Fruit Box, `og:description` (the description sentence), `og:url`, `og:image` (the generic `/api/og` card), `og:image:width`/`og:image:height` 1200/630, `twitter:card` summary_large_image, and a `canonical` link. Absolute URLs carry the production origin (`https://fruitbox10.vercel.app`) — a static shell cannot template per-deploy origins, so preview deploys point their cards at production.
- The shell's SEO block (description, OG tags, canonical) sits between `<!-- seo:start -->` and `<!-- seo:end -->` comments in `index.html`; the result route replaces that whole block ([§Result route](#result-route)), so a page never carries two descriptions.
- `public/robots.txt` is `User-agent: *` + `Allow: /` — nothing disallowed: result pages stay crawlable so social crawlers read their OG tags, and their `noindex` keeps them out of the index. llms.txt is not served.

## Result route

- `/r/:code` is served by a serverless function (`api/result.ts`) that fetches the app shell same-origin, replaces the title marker (the exact `<title>Fruit Box</title>`) and the shell's marked SEO block ([§Site metadata](#site-metadata)) with per-result meta (`title`, `description`, `og:type`, `og:title`, `og:description`, `og:image`, `og:image:width`, `og:image:height`, `og:url`, `twitter:card`, `noindex`, plus a `canonical` link), and returns the HTML. A missing marker throws, failing every `/r/` request closed (500) rather than serving a page with duplicated meta. Responses are cached per code (`public, s-maxage=3600, stale-while-revalidate=86400`). `vercel.json` rewrites `/r/:code` to `/api/result?code=:code`.
- The same URL in a browser boots the app, which decodes the payload and renders a result page: the real board visuals (non-interactive `BoardView`), mode, score, and a centered wrapping action row — New random board (a fresh random board in that mode), Play this board (the shared exact board), and Menu. An invalid code renders a friendly invalid-link state.
- Links are tied to the origin that issued them: on localhost a link resolves only on that machine while the server runs; deployed to Vercel, it works for anyone.

## OG preview image

- `/api/og?c=<code>` (`api/og.ts`), rendered at request time by `api/ogRender.ts`: satori lays the card out as HTML/CSS into SVG, `@resvg/resvg-wasm` rasterizes to a 1200x630 PNG. Responses are cached for a day in the browser and a week on the CDN (`max-age=86400, s-maxage=604800, stale-while-revalidate=604800`).
- The card is a landscape two-column design in the game's visual language: left panel (FRUIT BOX, mode chip, score / 170, call to action), right side the wood-framed board with the game's own apple artwork on isolated-square gingham and cleared cells as plain cloth. Invalid codes render a generic branded card so previews never hard-fail.
- Renderer constraints: rounded elements are expensive in the satori + resvg pipeline, so apples and gingham are embedded images (the apple artwork is rasterized once per size and reused as PNG data URIs) and only the frame, cloth, and mode chip keep rounding. Nunito ExtraBold and Baloo 2 ExtraBold are inlined as base64 TTF (SIL OFL 1.1, see `api/nunito-OFL.txt` and `api/baloo2-OFL.txt`) so rendering needs no network.
- Both functions are Node runtime with web-standard `fetch` handlers. Zero-config builds do not support tsconfig path mappings, so everything the functions import resolves without the `@/` alias at runtime (type-only imports are erased); wasm assets resolve via `require.resolve` of package export-map subpaths so bundlers trace them.
