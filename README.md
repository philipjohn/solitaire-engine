# solitaire-engine

A TypeScript engine for Klondike solitaire. Klondike is the only variant it plays.

The engine sets up games, checks and applies moves, and includes an A* solver that searches for a winning line from a position.

The project is being modernised. [GLOSSARY.md](GLOSSARY.md) defines the domain terms and describes the target design, and [docs/adr/](docs/adr/) records design decisions. Some of what they describe, such as configurable rules, and undo and hints in the engine, is not built yet. The new engine can parse and write deal codes, lay a deal out and generate one from a seed, but the demo doesn't use it yet: today undo lives in the demo's hooks, and deals are shuffled at random.

## Layout

- `src/engine/` — the engine library. The current engine (game state, move rules, the solver, its types and the solver's priority queue) lives in `src/engine/legacy/` while the new engine is built beside it. So far the new engine has cards and piles (`cards.ts`, `piles.ts`), deal codes (`dealCode.ts`), the deal layout (`layout.ts`) and seeds (`seed.ts`).
- `src/components/`, `src/pages/`, `src/hooks/`, `src/index.css` — the demo, styled with plain CSS.
- `tests/engine/` — engine unit and integration tests (Vitest, `node` environment).
- `tests/e2e/` — reserved for the Playwright end-to-end tests (the folder doesn't exist until they are written).

## The demo

The **Demo** is a minimal React app that plays the engine. Its only purpose is to serve as the harness for end-to-end tests of the engine. It is not a product in its own right, and the end-to-end suite has not been written yet.

## Development

Requires Node.js 22.22.2+, 24 or 26+ (Vitest 5 skips odd-numbered releases; CI uses the version in `.nvmrc`) and npm. npm and `package-lock.json` are the only supported package manager and lockfile.

```sh
npm ci            # install dependencies
npm run dev       # start the demo
npm run test:run  # run the tests once
npm run build     # build the demo
npm run lint      # lint
npm run check     # format check and type-check (run by the pre-push hook)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks, the pre-push hook and the test-integrity rule.
