# Fruit Box

**Live:** [fruitbox10.vercel.app](https://fruitbox10.vercel.app)

A web recreation of [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/): drag a box around apples that add up to 10 to clear them.

<p align="center">
  <img src="docs/screenshots/gameplay.gif" alt="Sum-10 drag in Classic" width="800" />
</p>

Features beyond the official game:

- Three modes: [Classic, Blitz, and Zen](docs/design/game.md#modes) (120s, 60s with +1s per clear, and untimed), with Undo, Hint, and stuck detection.
- [Guaranteed full-clear boards](docs/board-generation.md) from a pair-chain generator backed by a Lean 4 proof.
- Local bests per mode, including faster timed Perfect clears, and an end-of-game overlay with Reveal solution.
- Shareable result links with Open Graph (OG) preview cards and "Play this board", plus a menu seed latch for replaying a friend's board.
- WebAudio-synthesized sound effects and three original in-game music tracks, with independent Effects and Music controls.
- A [How to play screen](docs/design/app.md#help-screen) with a first-run prompt, plus Display, Motion, and App size settings.

## Quick start

```bash
npm install
npm run dev
```

Requires Node.js `^20.19.0` or `>=22.12.0` (Vite 8). The dev server (`npm run dev`) runs the SPA only; the serverless functions (`/r/:code` meta injection, `/api/og`) run on Vercel after deploy, or locally via the Vercel CLI (`vercel dev`).

## Screenshots

<p align="center">
  <img src="docs/screenshots/menu.png" alt="Fruit Box menu" width="800" /><br />
  <sub>Menu with per-mode local bests, share buttons, and seed entry</sub>
</p>

<p align="center">
  <img src="docs/screenshots/perfect-clear.png" alt="Perfect clear overlay" width="800" /><br />
  <sub>Timed Classic Perfect clear with elapsed time, seed, and New best</sub>
</p>

## Layout

| Path | Role |
|---|---|
| `api/` | Vercel Node serverless functions: `result.ts` (`/r/:code` meta injection + static 500 page) and `og.ts` + `ogRender.ts` + `ogCard.ts` (OG card PNGs with inlined TTF fonts) |
| [docs/adr/](docs/adr/) | decision snapshots |
| [docs/design/](docs/design/) | canonical system design (`app.md`, `game.md`, `sharing.md`) |
| [docs/lean/](docs/lean/) | standalone core-only Lean 4 formal model (`FruitBoxGenerator.lean`) |
| [docs/board-generation.md](docs/board-generation.md) | board-generation algorithm walkthrough and Lean 4 proof |
| `public/` | static assets: self-hosted variable woff2 fonts (SIL OFL), favicon, robots.txt |
| `src/app/` | DOM wiring, settings, styles, throw physics, and WebAudio SFX (`sound.ts`) |
| `src/app/bgm/` | zero-asset WebAudio BGM synthesis toolkit (`toolkit.ts`) and track modules (`tracks/`) |
| `src/app/bgmTracks.ts` | BGM track IDs, plain-voice labels and hints, and default track |
| `src/features/game/` | board generation (`boardGenerator.ts`), valid-box queries, game engine, types |
| `src/features/records/` | localStorage records, share-code codec, result-payload mapping, clear-time helpers |
| [CLAUDE.md](CLAUDE.md) | agent rules and repo traps (AGENTS.md symlinks here) |
| [DESIGN.md](DESIGN.md) | canonical visual design system |
| `index.html` | app shell; `<!-- seo:start -->` / `<!-- seo:end -->` meta block and `#apple` SVG symbol |
| [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) | live register of design questions still in flight |
| `vercel.json` | rewrite `/r/:code` → `/api/result?code=:code`; `includeFiles` for the OG renderer's untraced wasm binaries |

## Conventions

- Strict TypeScript, vanilla DOM on the client (`react` is used only for `createElement` in the satori OG card), zod at the records and share-code boundaries, tolerant field-by-field parsing for settings, vitest, tests colocated.
- Imports via the `@/` alias in `src/`; features only through their `index.ts` barrels. Code under `api/` is the exception: package imports stay static, runtime imports must not use the `@/` alias (Vercel zero-config builds do not support tsconfig path mappings), and relative imports use explicit `.js` file paths, never a directory barrel (its Node ESM runtime rejects directory imports).
- [DESIGN.md](DESIGN.md) owns visual specs; [docs/design/](docs/design/) owns system contracts (screens, rules, storage, copy, HTTP and cache behavior) and links to `DESIGN.md` for presentation.
- User-facing and assistive copy uses the plain menu voice ("box", "add up to 10"); internal geometry code keeps the domain term `valid rectangle`.
- The app is fully standalone at runtime: fonts are self-hosted, the OG renderer's fonts are inlined, audio is synthesized in WebAudio, and no third-party requests are made.

## Deployment

Static SPA plus Node-runtime serverless functions under `api/`, zero-config on Vercel. `npm run build` is the build command; `api/` functions are picked up automatically.

Server failures return uncached (`cache-control: no-store`) **500** responses: `/r/:code` serves a static, self-contained `noindex` HTML error page when the shell fetch or SEO markers fail, and `/api/og` returns JSON when rendering fails. Missing or invalid codes return **200** with the generic shell metadata and OG card.

After deploying, verify a shared link's preview by opening `/r/<code>` and by pasting it into a chat app or an OG debugger to check the title, description, `og:image:alt`, and PNG card.

## Credits

- [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/) — the official game this project recreates; the core rules and selection feedback follow it faithfully, and no official assets or music are used.
- Fonts: [Baloo 2](https://github.com/EkType/Baloo2) and [Nunito](https://github.com/googlefonts/nunito), SIL Open Font License 1.1 (license texts in `public/fonts/` and `api/`).

## License

[MIT](LICENSE). The bundled fonts are under the [SIL OFL 1.1](https://opensource.org/license/ofl-1-1) (see [Credits](#credits)).
