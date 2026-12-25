# solitaire-engine

A TypeScript engine for Klondike solitaire. Klondike is the only variant it plays.

The engine sets up games from a deal code or a seed under configurable rules, checks and applies moves, undoes them, saves and loads games, reports won and stuck, and includes a solver for hints, solvability checks and winnable deals.

The project is being modernised. [GLOSSARY.md](GLOSSARY.md) defines the domain terms and describes the target design, and [docs/adr/](docs/adr/) records design decisions. The demo plays the engine, but doesn't offer every feature yet: there are no new-game options or solver controls.

## Layout

- `src/engine/` — the engine library. `src/engine/index.ts` is its entry point and exports the public API; every other module is private to the engine.
- `src/components/`, `src/pages/`, `src/hooks/`, `src/index.css` — the demo, styled with plain CSS.
- `tests/engine/` — engine unit and property tests (Vitest, `node` environment).
- `tests/e2e/` — reserved for the Playwright end-to-end tests (the folder doesn't exist until they are written).

## The demo

The **Demo** is a minimal React app that plays the engine. Its only purpose is to serve as the harness for end-to-end tests of the engine. It is not a product in its own right, and the end-to-end suite has not been written yet.

## Development

Requires Node.js 22.22.2+, 24 or 26+ (Vitest 5 skips odd-numbered releases; CI uses the version in `.nvmrc`) and npm. npm and `package-lock.json` are the only supported package manager and lockfile.

```sh
npm ci            # install dependencies
npm run dev       # start the demo
npm run test:run  # run the tests once
npm run test:coverage  # run the tests with the coverage gate
npm run build     # build the demo
npm run lint      # lint
npm run check     # format check, type-check and lint (the pre-push hook runs it, then the tests)
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the checks, the pre-push hook and the test-integrity rule.
