# solitaire-engine

A TypeScript engine for Klondike solitaire. Klondike is the only variant it plays.

The engine deals games from a deal code, checks and applies moves, supports undo, and includes a solver that can check whether a position is solvable and give hints. See [GLOSSARY.md](GLOSSARY.md) for the terms used throughout the code, and [docs/adr/](docs/adr/) for design decisions.

## Layout

- `src/engine/` — the engine library: game state, move rules and the solver.
- `src/types/` — the engine's types (cards, piles, moves, game state).
- `src/components/`, `src/pages/`, `src/hooks/` — the demo app.
- `src/tests/` — unit and integration tests.

## The demo app

The repository includes a minimal React app that plays the engine. It exists to exercise the engine end to end and is used as the harness for end-to-end tests; it is not a product in its own right.

## Development

Requires Node.js and npm. npm and `package-lock.json` are the only supported package manager and lockfile.

```sh
npm ci            # install dependencies
npm run dev       # start the demo app
npm run test:run  # run the tests once
npm run build     # build the demo app
npm run lint      # lint
```
