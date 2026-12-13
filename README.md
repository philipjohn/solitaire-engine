# solitaire-engine

A TypeScript engine for Klondike solitaire. Klondike is the only variant it plays.

The engine sets up games, checks and applies moves, and includes an A* solver that searches for a winning line from a position.

The project is being modernised. [GLOSSARY.md](GLOSSARY.md) defines the domain terms and describes the target design, and [docs/adr/](docs/adr/) records design decisions. Some of what they describe, such as deal codes, configurable rules, and undo and hints in the engine, is not built yet. Today undo lives in the demo's hooks, and deals are shuffled at random.

## Layout

- `src/engine/` — the engine library: game state, move rules and the solver.
- `src/types/` — the engine's types (cards, piles, moves, game state).
- `src/utils/` — data structures used by the engine (the solver's priority queue).
- `src/components/`, `src/pages/`, `src/hooks/`, `src/lib/` — the demo (`src/components/ui/` holds shadcn/ui components).
- `src/tests/` — unit and integration tests.

## The demo

The **Demo** is a minimal React app that plays the engine. Its only purpose is to serve as the harness for end-to-end tests of the engine. It is not a product in its own right, and the end-to-end suite has not been written yet.

## Development

Requires Node.js >=22.22.2 (CI uses the version in `.nvmrc`) and npm. npm and `package-lock.json` are the only supported package manager and lockfile.

```sh
npm ci            # install dependencies
npm run dev       # start the demo
npm run test:run  # run the tests once
npm run build     # build the demo
npm run lint      # lint
```
