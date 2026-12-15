# Fruit Box

**Live:** [fruitbox10.vercel.app](https://fruitbox10.vercel.app)

A web recreation of [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/): drag a rectangle around apples whose digits total exactly 10 to clear them.

Refinements over the official: three game modes (Classic, Blitz, Zen), local records with shareable result links, Open Graph (OG) preview cards for those links, and a Settings screen (motion, colors, sound, and app size). Seed challenges let a friend replay your exact board. Every new game draws a 6-char seed, and a shared result offers "Play this board" (which needs no seed).

## Quick start

```bash
npm install
npm run dev
```

Requires Node.js ^20.19 or >=22.12 (Vite 8). The dev server (`npm run dev`) runs the SPA only; the serverless functions (`/r/:code` meta injection, `/api/og`) run on Vercel after deploy, or locally via the Vercel CLI (`vercel dev`).

## Layout

| Path | Role |
|---|---|
| `api/` | Vercel serverless functions: result-route meta injection + OG card PNG rendering |
| [docs/adr/](docs/adr/) | decision snapshots |
| [docs/design/](docs/design/) | canonical system design |
| [docs/lean/](docs/lean/) | standalone Lean 4 formal models |
| [docs/board-generation.md](docs/board-generation.md) | board-generation algorithm walkthrough and Lean 4 proof |
| `public/` | static assets: self-hosted variable woff2 fonts (SIL OFL), favicon, robots.txt |
| `src/app/` | DOM wiring |
| `src/features/game/` | board generation, game engine, types |
| `src/features/records/` | localStorage records, share-code codec, result-payload mapping |
| [CLAUDE.md](CLAUDE.md) | agent rules and repo traps (AGENTS.md symlinks here) |
| [DESIGN.md](DESIGN.md) | canonical visual design system |
| `index.html` | app shell; defines the apple SVG symbol (`#apple`) |
| [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) | live register of design questions |
| `vercel.json` | rewrite `/r/:code` → `/api/result?code=:code`; `includeFiles` for the OG renderer's untraced assets |

## Conventions

- TypeScript, vanilla DOM (no client framework), zod at system boundaries (localStorage records, share-code decode), vitest, tests colocated.
- Imports via the `@/` alias in `src/`; features only through their `index.ts` barrels. Code under `api/` is the exception: it must not use the `@/` alias at runtime (Vercel zero-config builds do not support tsconfig path mappings) and must import by explicit `.js` file path, never a directory barrel (its Node ESM runtime rejects directory imports).
- The app is fully standalone at runtime: fonts are self-hosted, the OG renderer's fonts are inlined, and no third-party requests are made.

## Deployment

Static SPA plus Node-runtime serverless functions under `api/`, zero-config on Vercel. `npm run build` is the build command; `api/` functions are picked up automatically. After deploying, verify a shared link's preview by opening `/r/<code>` and by pasting it into a chat app or an OG debugger.

## Credits

- [Game Saien's Fruit Box](https://en.gamesaien.com/game/fruit_box/) — the official game this project recreates; the core rules and selection feedback follow it faithfully, and no official assets are used.
- Fonts: [Baloo 2](https://github.com/EkType/Baloo2) and [Nunito](https://github.com/googlefonts/nunito), SIL Open Font License 1.1 (license texts in `public/fonts/` and `api/`).

## License

[MIT](LICENSE). The bundled fonts are under the [SIL OFL 1.1](https://opensource.org/license/ofl-1-1) (see [Credits](#credits)).
