# Gap analysis: current engine vs the decided scope and API

Research for issue #11 (map: #1). Done on 2026-12-12 against `origin/main` at commit `77b1bff`, the same commit the code review used.

**Yardstick:**
- The resolution of [#6 "Grilling: Engine scope and public API"](https://github.com/philipjohn/solitaire-engine/issues/6) (the decided scope and API).
- `GLOSSARY.md` and `docs/adr/0001-saves-are-deal-code-plus-moves.md` on branch `claude/festive-wozniak-s68nd1`.

**Prior findings:** the IDs C1–C3, H1–H6, M1–M8 and L1–L7 refer to `research/engine-review.md` on branch `research/engine-review` (issue #4).

**Scope:** `src/engine/**`, `src/types/*`, `src/utils/*`, `src/hooks/useGameState.ts`, `src/hooks/useStockPile.ts`, `src/hooks/useDragAndDrop.ts`, and the demo (`src/App.tsx`, `src/pages/*`, `src/components/*.tsx`), plus the build config where packaging is concerned.

**Method:** I read every file in scope and checked each decision in #6 against the code. No code was run or changed. Line references are `file:line` at `77b1bff`.

**Sizes:**
- **S**: a focused change, roughly under half a day, usually in one or two files.
- **M**: about a day or two, touching several files or needing new tests.
- **L**: several days, or a rewrite of a subsystem.

## Summary

There are **43 gaps** in **8 groups**: 25 S, 15 M and 3 L. Every one of the 24 review findings maps to at least one gap (see [the mapping](#review-findings--gaps)).

| Group | Gaps | S | M | L | Review findings it closes |
|---|---|---|---|---|---|
| A. Packaging and module layout | 4 | 3 | 1 | 0 | M5, M7 |
| B. Plain data model and pure-data moves | 4 | 2 | 1 | 1 | H2, H3, H4, M7 |
| C. Rules and move generation | 7 | 5 | 2 | 0 | C2, H1, H3, H4, M3, M4, L1, L2 |
| D. Deals, seeds and `createGame` | 4 | 3 | 1 | 0 | M2, L4 |
| E. Reducer, undo and game status | 6 | 2 | 4 | 0 | C3, H2, M6, M7 |
| F. Saves | 2 | 1 | 1 | 0 | L3, L4 |
| G. Solver | 7 | 5 | 1 | 1 | C1, H4, H5, H6, M1, M4, M5, M8, L7 |
| H. Demo | 9 | 4 | 4 | 1 | C3, H6, M1, M8, L5, L6 |
| **Total** | **43** | **25** | **15** | **3** | 24 of 24 |

The biggest gaps:

1. **None of the decided public API exists.** There is no `createGame`, no `apply(state, move)` reducer, no rules object, no deal code, no seed, no saves, no stuck detection and no safe-move listing. The engine is a set of static classes (`SolitaireController`, `AStarSearch`, `GameStateFactory`) whose game logic (history, undo, restart, "winnable deal") lives in a React hook (B, D, E, F).
2. **Every type is a class, and moves carry card objects.** State cannot be plain, readonly or JSON-safe until `Card`, `CardPile`, `CardPosition` and `Move` become data plus free functions. This is the one L-sized refactor that most other groups depend on (B1).
3. **The deal layout differs from the decided convention.** Cards are dealt column by column, not row by row, and the stock's top card is the *last* of the remaining 24, not the first (D2).
4. **The solver needs a rewrite, not a fix.** It searches in the wrong direction (C1), has no budget, step or cancel API, uses global caches, and conflates "unsolvable" with "gave up". Hint, a three-way solvability check and a seed-retrying winnable deal are all missing (G).
5. **The demo cannot actually be played today.** This was not in the code review. `GameBoard` replaces every interaction handler with a `TODO` stub (`src/components/GameBoard.tsx:18-33`), so drawing from the stock and dragging cards do nothing. `useDragAndDrop` and `useStockPile` are only referenced by tests (H3).

Suggested order for the implementation issues: **A → B → (C, D) → E → F → G → H**. A and B are foundations. C and D can run in parallel. E needs both. F needs E. G needs the new move generation from C and E. H needs everything, but H1 and H2 (pure deletions) can go first, alongside the dependency pruning from #3.

---

## A. Packaging and module layout

Decided: the engine is a Klondike-only library with its own entry point, an ESM + `.d.ts` build and no runtime dependencies. The demo stays in this repo as a consumer.

#### A1. No library entry point or build — **M**
- **Where:** `vite.config.ts:6-21` (app build only), `tsconfig.app.json` (`"noEmit": true`), `package.json:2-15` (named `vite_react_shadcn_ts`; no `exports`, `main`, `module` or `types`; scripts build only the app).
- **Gap:** Nothing produces an ESM bundle or `.d.ts` files for the engine. Add a library build (Vite library mode or `tsc` with declarations) from a single entry, `exports`/`types` in `package.json`, and a check that the engine bundle imports nothing from `react` or any other package.
- **Review overlap:** none directly (M7 mentions the API shape).

#### A2. Engine code is split across three top-level folders — **S**
- **Where:** `src/engine/index.ts:2-11` re-exports from `../types/*` and `../utils/PriorityQueue`; the demo imports engine types directly from `@/types/*` (`src/pages/Index.tsx:9-10`, every component).
- **Gap:** Move `src/types` and `src/utils` under the engine folder so the library boundary is one directory, and have the demo import only from the engine entry point.
- **Review overlap:** M7.

#### A3. The public surface exports internals — **S** (deletion)
- **Where:** `src/engine/index.ts:2-11` exports `PriorityQueue`, `SolitaireController` (including `evaluateHeuristic`, `hashState`, `cloneState`, `getMovableCards`), `AStarSearch` (including `reconstructPath`, `countWinningRoutes*`) and `GameStateFactory`; `src/engine/search/index.ts:2-7` exports `SearchCache`, `MovePrioritization`, `PathReconstruction`, `AStarCore`, `RouteCounter`.
- **Gap:** Replace with the decided surface only: `createGame`, `apply`, rules/deal/seed/save helpers and types, status queries, and the solver functions. Everything else becomes module-private.
- **Review overlap:** M7.

#### A4. The library logs to the console — **S**
- **Where:** `src/engine/search/AStarCore.ts:13,19,44,80,86,126-128,134,140,165,196,202,242-244`, `src/engine/search/RouteCounter.ts:9,70-71`, `src/engine/search/PathReconstruction.ts:15`.
- **Gap:** A library must not log. Delete these calls (most of the code goes away in G anyway). If diagnostics are wanted, return them as solver stats.
- **Review overlap:** M5.

---

## B. Plain data model and pure-data moves

Decided: state is plain, readonly and JSON-safe; the `Card`/`CardPile`/`CardPosition` classes become data plus free functions; moves are pure data that refer to piles and indices and carry no card objects.

#### B1. Every type is a mutable class with behaviour — **L**
- **Where:** `src/types/Card.ts:4-95` (constructor, `getColour`, `colour` getter, `toString`, `isValid`, `fromString`), `src/types/CardPile.ts:5-58` (`getTopCard`, `canAccept`, `clone`), `src/types/CardPosition.ts:4-26`, `src/types/Move.ts:5-15`, `src/types/GameState.ts:5-15`. State is mutated in place after cloning: `src/engine/SolitaireController.ts:103-137,282-329`; cards are mutated while dealing: `src/engine/GameStateFactory.ts:22-35`.
- **Gap:** A JSON round-trip of today's state loses `getTopCard`/`canAccept`, so the state is not JSON-safe. Convert to `readonly` plain types (`Card = {rank, suit}` plus face-up information, piles as arrays) and free functions (`colourOf`, `canPlaceOnTableau`, `canPlaceOnFoundation`, …). Every engine file, the demo and most tests touch these types, which is why this is L.
- **Review overlap:** M7.

#### B2. `Card.location` and `Card.position` are stale and redundant — **S**
- **Where:** `src/types/Card.ts:7-8,11-17`; not maintained by `src/engine/SolitaireController.ts:121-123,300-304` (every card in a multi-card move gets the same `to.position`) or `src/engine/GameStateFactory.ts:32-36` (stock cards keep position 0).
- **Gap:** A card's place is defined by the pile and index it sits in. Drop both fields.
- **Review overlap:** M7.

#### B3. Moves carry card objects and are matched by object identity — **M**
- **Where:** `src/types/Move.ts:5-15` (`cards: Card[]`), `src/engine/SolitaireController.ts:255-280` (`getCardPosition` uses `indexOf`), `:59-94` (moves built around card references), `:121-130` (`applyMove` inserts `move.cards`, not the cards in the state).
- **Gap:** Define moves as a discriminated union of plain data, for example `{type: 'draw'}`, `{type: 'recycle'}` and `{type: 'move', from: PileId, index, to: PileId}` (the number of cards follows from `index`). `apply` must read the moving cards from the state. This removes the whole class of bugs where a move inserts cards that were never in the state.
- **Review overlap:** H2, H4.

#### B4. There is no single way to name a pile — **S**
- **Where:** `src/types/enums.ts:2-10` (`Locations` mixes pile kinds with foundation suits and has one `TABLEAU` value), `src/types/CardPosition.ts:4-13` (the tableau column lives in a separate `column` field), `src/types/GameState.ts:9-14` (foundations keyed by `Locations.FOUNDATION_*`).
- **Gap:** Moves "refer to piles and indices", so they need one pile-id scheme, for example `'stock' | 'waste' | {tableau: 0..6} | {foundation: 0..3}` or flat strings. Decide whether a foundation is identified by its suit (matching "each foundation always takes a single suit") or by index. The glossary says **Waste** where the code says `DRAW`; rename to match.
- **Review overlap:** H3.

---

## C. Rules and move generation

Decided: rules are fixed when the game is created: draw count 1 or 3 (default 1), recycle limit (default unlimited), foundation→tableau moves allowed or not (default allowed). Each foundation takes a single suit. No scoring.

#### C1. No rules object; draw count hard-coded to 3 — **M**
- **Where:** `src/engine/SolitaireController.ts:84-94` (`Math.min(3, …)`), `src/types/GameState.ts:5-15` (no rules in state), `src/engine/GameStateFactory.ts:8` (no options).
- **Gap:** Add `Rules = {drawCount: 1 | 3, recycleLimit: number | null, foundationToTableau: boolean}` with defaults `{1, unlimited, true}`, stored with the game and read by move generation and `apply`. Note that the default changes from today's draw-3 to draw-1; that alone makes the failing `GameFlow` assertion correct again (`src/tests/integration/GameFlow.test.ts:28-34`).
- **Review overlap:** H1.

#### C2. The engine never generates or owns the recycle move — **M**
- **Where:** `src/engine/SolitaireController.ts:84-94` (no recycle in `getLegalMoves`), `:106-112` (recycle copies caller-supplied `move.cards` into the stock), `src/hooks/useStockPile.ts:10-28` (the only place a recycle is built).
- **Gap:** Generate `{type: 'recycle'}` when the stock is empty, the waste is not, and the recycle limit allows another pass. `apply` rebuilds the stock from the waste itself. State must carry the number of passes used so the limit can be enforced and undo can give a pass back (E3).
- **Review overlap:** C2, H2.

#### C3. Foundation→tableau moves are always generated — **S**
- **Where:** `src/engine/SolitaireController.ts:38-44` (foundation tops always movable), `:59-69`.
- **Gap:** Generate (and accept in `apply`) foundation→tableau moves only when `rules.foundationToTableau` is true.
- **Review overlap:** L2.

#### C4. An empty foundation accepts any suit's ace — **S**
- **Where:** `src/types/CardPile.ts:22-30`; `src/engine/SolitaireController.ts:72-80` emits four foundation moves per ace.
- **Gap:** Bind each foundation to one suit (see B4) and accept only that suit's ace. Add a wrong-suit-ace test.
- **Review overlap:** H3.

#### C5. Draw-3 turns the packet over in the wrong order — **S**
- **Where:** `src/engine/SolitaireController.ts:90-91,115-124`.
- **Gap:** In draw-3 the third card down must end up playable. Fix together with the stock-top convention (D2), since "top of stock" changes from the array's end to its start.
- **Review overlap:** M3.

#### C6. Move listing includes moves that achieve nothing — **S** (needs a small decision)
- **Where:** `src/engine/SolitaireController.ts:59-69` (a King, or a King-led run, already at position 0 is offered to every other empty column).
- **Gap:** Decide whether the public legal-move list keeps these. Either way, stuck detection (E5), hints (G4) and the solver must not count them as progress.
- **Review overlap:** L1.

#### C7. Process-global move and heuristic caches — **S** (deletion)
- **Where:** `src/engine/SolitaireController.ts:9-12,49-54,96-98,180-183,219-238`.
- **Gap:** A pure reducer and move generator must have no hidden global state. Delete the caches; move generation on plain data is cheap. Any memoisation belongs inside one solver call (G3).
- **Review overlap:** H4, M4.

---

## D. Deals, seeds and `createGame`

Decided: a deal code is 104 characters, each card a two-character rank and suit from `A23456789TJQK` × `CDHS`; parsing rejects anything that is not exactly the 52 distinct cards. The first cards go to the tableau row by row, left to right, with the last card of each column face up; the remaining 24 form the stock, and the first of them is the top card. The API docs record this and a test pins it. A seed (uint32) only generates a deal code. `createGame({rules, deal | seed})`.

#### D1. No deal code type, parser or serialiser; the card text format differs — **M**
- **Where:** `src/types/Card.ts:27-52` (`toString` writes `10` and suit symbols `♥♦♣♠`), `:59-94` (`fromString` reads only that format and returns a face-down `STOCK` card).
- **Gap:** Add `parseDealCode(code)` (exactly 104 characters, every pair a valid rank+suit, 52 distinct cards; otherwise a typed error with a reason) and `dealCodeOf(deck)`. Change the card notation to `T` for ten and `C/D/H/S` for suits. Keep symbols for display in the demo only.
- **Review overlap:** L4, M2.

#### D2. The deal layout differs from the decided convention — **S**
- **Where:** `src/engine/GameStateFactory.ts:19-29` deals **column by column** (column 0 gets deck[0], column 1 gets deck[1..2], …). The decided convention is **row by row** (deck[0..6] start the seven columns, deck[7..12] go on columns 1–6, …). `src/engine/GameStateFactory.ts:31-36` keeps the remaining cards in deck order, and `src/engine/SolitaireController.ts:90-91` draws from the **end** of the array, so the top stock card is the **last** of the 24. The convention says the **first** of the 24 is the top.
- **Gap:** Implement the decided layout, document it in the API docs (none exist yet), and add a test that pins a known deal code to its exact tableau and stock.
- **Review overlap:** none (the review did not have a convention to check against).

#### D3. No seed: deals use `Math.random` — **S**
- **Where:** `src/engine/GameStateFactory.ts:65-70`.
- **Gap:** Add a small uint32-seeded PRNG (e.g. mulberry32) that shuffles a deck into a deal code: `dealCodeFromSeed(seed)`. Per ADR 0001 the seed is never stored as the deal's identity; once a game exists, only the deal code matters.
- **Review overlap:** M2.

#### D4. No `createGame({rules, deal | seed})` — **S**
- **Where:** `src/engine/GameStateFactory.ts:7-49` (`createNewGame()` takes no arguments and returns bare state).
- **Gap:** Add `createGame({rules?, deal} | {rules?, seed})`, which fills rule defaults, validates the deal code (D1) or derives one from the seed (D3), lays it out (D2) and returns the game object (E2). Reject both or neither of `deal`/`seed`. Delete `GameStateFactory`.
- **Review overlap:** M2, M7.

---

## E. Reducer, undo and game status

Decided: a game object built on a public pure reducer `apply(state, move)`, which returns `{ok}` or `{ok:false, reason}` so illegal moves are rejected. Undo goes back to the start of the game; undoing a recycle gives its pass back; undo works after a win and reopens the game; no redo. The engine reports won and stuck and lists safe auto-moves but never plays them. Undo, recycle and the rest of the game logic move out of `useGameState`.

#### E1. `applyMove` does no validation and returns bare state — **M**
- **Where:** `src/engine/SolitaireController.ts:103-137` and the helpers at `:282-318`.
- **Gap:** Replace with `apply(state, move): {ok: true, state} | {ok: false, reason}`. It checks the move against the rules and the current state (source index is face-up, the run is valid, the target accepts it, recycle is allowed, the stock is not empty for a draw), derives the moving cards from the state, flips the newly exposed tableau card, and never mutates its input. Define the `reason` values as a closed union so the demo and tests can rely on them.
- **Review overlap:** H2, C3.

#### E2. No game object: history, restart and undo live in a React hook — **M**
- **Where:** `src/hooks/useGameState.ts:6-8` (initial state + history in React state), `:113-127` (`newGame`, `restart`), `:129-165` (`undo`, `applyMoveWithHistory`).
- **Gap:** Add the engine's game object: `{rules, deal, moves, state}` (or equivalent) with `play(move)`, `undo()`, `canUndo`, the current state and status. It is built on `apply`. The decided API mentions `createGame` returning it; its exact method names are still to be fixed in the implementation ticket.
- **Review overlap:** M7, C3.

#### E3. Undo is replay-based, skips recycles and corrupts state — **M**
- **Where:** `src/hooks/useGameState.ts:129-149` (replays history from the initial state), `:157-160` (recycles are left out of history), `src/hooks/useStockPile.ts:24-26` (comment claims recycling should not be undoable).
- **Gap:** In the engine, record every move, recycles included. Undo restores the previous state (replay from the deal or a stack of prior states), all the way back to the start. Undoing a recycle restores its pass. Undo after a win reopens the game. No redo. Test: a long random sequence of legal moves, then undo to the start, must reproduce the initial state and keep 52 distinct cards throughout.
- **Review overlap:** C3.

#### E4. "Won" only counts foundation cards — **S**
- **Where:** `src/engine/SolitaireController.ts:170-176`.
- **Gap:** Once foundations are suit-bound (C4) and `apply` validates (E1), 52 cards on foundations does imply a correct win, but the status should still be exposed from the game object (`status: 'playing' | 'won' | 'stuck'`), not computed by the demo (`src/pages/Index.tsx:28-34`).
- **Review overlap:** M6.

#### E5. No stuck detection — **M** (needs a definition)
- **Where:** nothing exists.
- **Gap:** Report when no move can make progress. Needs a precise definition before it is built: with draw-3 and unlimited recycles, a game with legal draws and recycles but no playable card is stuck only if a full pass through the stock reveals nothing playable; with a recycle limit, the pass budget matters. Moves from C6 must not count.
- **Review overlap:** none.

#### E6. No safe auto-move listing — **S**
- **Where:** nothing exists. (The review's C1 fix direction suggests safe auto-moves for solver pruning.)
- **Gap:** Add `safeAutoMoves(state)` that lists foundation moves which can never hurt (e.g. a card whose rank is at most two higher than both opposite-colour foundations, plus aces and twos). The engine never plays them; the demo and the solver may.
- **Review overlap:** none.

---

## F. Saves

Decided (ADR 0001): a save is `{version, rules, deal, moves}` and is replayed on load.

#### F1. No save or load — **M**
- **Where:** nothing exists. `src/types/Card.ts:59-94` (`fromString`) is the only parsing code and cannot round-trip state.
- **Gap:** Add `save(game)` → `{version, rules, deal, moves}` (JSON-safe because moves are plain data, B3) and `load(save)` → `{ok, game} | {ok: false, reason}`, which checks the version, parses the deal code, validates the rules and replays each move through `apply`, failing on the first illegal move. Test: save → JSON → load reproduces the state and the undo history.
- **Review overlap:** L4.

#### F2. `hashState` is a string identity used as a cache key — **S**
- **Where:** `src/engine/SolitaireController.ts:153-168` (public; leaves out face-up flags for the waste and foundations), `src/hooks/useGameState.ts:15-17`.
- **Gap:** With saves defined as deal + moves, nothing public needs a state hash. Remove it from the public API; if the solver needs a state key, it builds a compact one internally (G3).
- **Review overlap:** L3, M4.

---

## G. Solver

Decided: a hint, a solvability check (solved with the winning line, unsolvable, or unknown), and "deal a winnable game", which retries seeds. It runs synchronously within a budget, can be resumed in steps or cancelled, and keeps its caches per call. The engine ships no Worker code. The route counter is dropped.

#### G1. The search is wrong and must be rewritten — **L**
- **Where:** `src/engine/search/AStarCore.ts:12-131,133-247` (inverted heuristic, stagnation cut-off at `:70-82,186-198`, top-10 move cap at `:94-95,210-211`), `src/engine/SolitaireController.ts:178-224` (`evaluateHeuristic`), `src/engine/search/MovePrioritization.ts:6-46` (rank × 10 bias at `:32-35`, in-place sort of a shared array at `:8`).
- **Gap:** A complete search (A\*/best-first with a cost-to-go estimate, or DFS with dominance pruning and safe auto-moves from E6) over the new move generation, so it respects all three rules. The heuristic and prioritisation become private to the solver.
- **Review overlap:** C1, L7.

#### G2. No budget, step or cancel API; sync and async copies are duplicated — **M**
- **Where:** `src/engine/search/AStarCore.ts:12-131` (async, yields with `setTimeout(0)` every 100 iterations) duplicated at `:133-247` (sync); `src/engine/AStarSearch.ts:12-19`.
- **Gap:** One synchronous core that takes a node budget and returns either a result or a resumable handle (e.g. a generator, or `{step(budget), cancel()}`). Delete the async variant: the engine ships no Worker or timer code, and the demo runs the solver in a Worker (H5).
- **Review overlap:** M5, H6, M1.

#### G3. Solver caches are process-global — **S**
- **Where:** `src/engine/search/SearchCache.ts:5-43`, plus the controller caches in C7.
- **Gap:** Keep the visited set and any memoised values inside a single solver call. Use a compact state key. Delete `SearchCache`.
- **Review overlap:** M4, H4, H5.

#### G4. No hint — **S** (after G1/G2)
- **Where:** nothing exists. The demo only shows the length of a background solution (`src/components/AIAssistant.tsx:15-38`).
- **Gap:** `hint(state, budget)` returns the first move of a winning line when one is found, or falls back to a documented "best guess" or `null`. Decide which.
- **Review overlap:** none.

#### G5. No three-way solvability check — **S**
- **Where:** `src/engine/search/AStarCore.ts:126-130,242-246` returns `null` both when the open set is exhausted (unsolvable) and when the budget or stagnation cut-off is hit (unknown).
- **Gap:** `checkSolvable(state, budget)` → `{result: 'solved', moves} | {result: 'unsolvable'} | {result: 'unknown'}`. Only report `unsolvable` after an exhaustive search within the budget.
- **Review overlap:** H5.

#### G6. "Deal a winnable game" lives in the hook and uses the route counter — **S**
- **Where:** `src/hooks/useGameState.ts:20-70` (5 random deals, a dead `heuristic < -30` filter at `:33-38`, `routes > 0` as "winnable" at `:41-44`, and an unvetted fallback at `:62-69`).
- **Gap:** An engine function that tries seeds (from a starting seed, so it is reproducible) until `checkSolvable` returns `solved` within a budget, and returns the seed's deal code and winning line, or reports that it gave up after N attempts. It must also be steppable/cancellable like G2, since the demo calls it in a Worker.
- **Review overlap:** H5, M8.

#### G7. Route counter and its plumbing must be deleted; the priority queue is O(n) — **S** (deletion)
- **Where:** `src/engine/search/RouteCounter.ts:1-75`, `src/engine/search/SearchCache.ts:7,22-28,37-39`, `src/engine/AStarSearch.ts:21-31`, `src/engine/search/PathReconstruction.ts` (log at `:15`), `src/utils/PriorityQueue.ts:10-29` (linear insert, `shift` on dequeue), and the demo's `winningRoutes` (`src/hooks/useGameState.ts:10,48,58,67,97-98`; `src/components/AIAssistant.tsx:11,31-33,69-74`).
- **Gap:** Delete the route counter and every `winningRoutes` reference. If G1 keeps a priority queue, replace it with a binary heap that is private to the solver.
- **Review overlap:** H5, M4.

---

## H. Demo

Decided: React with plain CSS and lucide-react; Tailwind, shadcn, react-router and react-query are dropped. Features: new game from a seed or a deal code with chosen rules, click and drag play, undo, hint, a solvability check, a winnable deal, a win display and a move counter. Every control has a `data-testid`. `HeuristicPanel`, `AIAssistant` and `GameStats` are removed. `useStockPile` is deleted.

#### H1. Remove Tailwind, shadcn, react-router and react-query — **L**
- **Where:**
  - Tailwind: `tailwind.config.ts`, `postcss.config.js`, `src/index.css:1-3` (+ the shadcn theme variables in the rest of the file), and utility `className`s in all 11 demo components and `src/pages/Index.tsx`.
  - shadcn: `components.json`, `src/components/ui/*` (49 files), `src/lib/utils.ts`, `src/hooks/use-toast.ts`, `src/hooks/use-mobile.tsx`; used by `src/components/GameActions.tsx:2`, `GameStats.tsx:2`, `AIAssistant.tsx:2`, `HeuristicPanel.tsx:2`.
  - react-router: `src/App.tsx:5,16-22`, `src/pages/NotFound.tsx`.
  - react-query, toasters and tooltip provider: `src/App.tsx:1-4,9-14`.
- **Gap:** Replace with plain React and a small plain-CSS stylesheet; keep lucide-react for suit icons. `App` renders the game page directly. The package removals overlap the pruning already listed in #3; with these gone, the Tailwind 4 and router upgrades from #2 are no longer needed. Sized L because every component's styling is rewritten, even though each piece is simple.
- **Review overlap:** none (not in the review's scope).

#### H2. Delete `HeuristicPanel`, `AIAssistant` and `GameStats` — **S** (deletion)
- **Where:** `src/components/HeuristicPanel.tsx` (unused already), `src/components/AIAssistant.tsx`, `src/components/GameStats.tsx`; used at `src/pages/Index.tsx:5,7,86-99`.
- **Gap:** Delete them. The win display and move counter they provide move to H6.
- **Review overlap:** none.

#### H3. The board is not playable: all interaction handlers are stubs — **M**
- **Where:** `src/components/GameBoard.tsx:18-33` (`handleStockClick`, `handleCardDragStart` and `handleCardDrop` are `// TODO` no-ops; the `onCardMove`, `selectedCards` and `onCardSelect` props from `src/pages/Index.tsx:77-83` are ignored). `src/hooks/useDragAndDrop.ts` and `src/hooks/useStockPile.ts` are never used by any component, only by tests.
- **Gap:** **New finding, not in the review.** Today the demo deals a game but cannot draw, recycle or move a card. Implement click play (select a source, then a target) and drag play, both producing pure-data moves (B3) and sending them to the game object; show `apply`'s rejection reason when a move is illegal. Rewrite `useDragAndDrop` on the new move shape or fold it into the board.
- **Review overlap:** L5 (`any` throughout `useDragAndDrop.ts:9,11,17,42`).

#### H4. No new-game controls for seed, deal code or rules — **M**
- **Where:** `src/hooks/useGameState.ts:72-75,113-119` (every new game, including the first, runs `findWinnableGame`), `src/pages/Index.tsx:53-68` (a blocking "Loading winnable game..." screen), `src/components/GameHeader.tsx:2-5` (takes `onNewGame`/`onRestart` but renders no controls).
- **Gap:** A form to start a game from a seed or a pasted deal code, with draw count, recycle limit and foundation→tableau choices, showing parse errors from D1. Start with a plain random seed rather than a blocking winnable-deal search.
- **Review overlap:** M8.

#### H5. No hint, solvability check or winnable-deal controls; the solver runs on the main thread after every move — **M**
- **Where:** `src/hooks/useGameState.ts:77-111` (auto-runs A\* plus the route counter after each state change, re-running forever on `null`), `:50-55,91-99` (stale results can overwrite current ones), `src/components/AIAssistant.tsx`.
- **Gap:** On-demand Hint, Check solvability and Deal winnable buttons that run the engine solver (G2, G4–G6) in a demo-owned Web Worker, with cancel on new game or a state change and a generation check before results are shown. No automatic solving after moves.
- **Review overlap:** H6, M1.

#### H6. Win display and move counter need new homes — **S**
- **Where:** today in `src/components/GameStats.tsx:31-32,51-55` and `src/components/AIAssistant.tsx:16-17,75-78` (both deleted by H2); the count is `moveHistory.length` (`src/pages/Index.tsx:89,103`), which leaves out recycles (`src/hooks/useGameState.ts:157-160`).
- **Gap:** Show the move count and won/stuck status from the game object (E2, E4, E5). The count includes every move, recycles included.
- **Review overlap:** C3 (recycles missing from history).

#### H7. No `data-testid` anywhere — **S**
- **Where:** `grep -rn data-testid src` finds nothing.
- **Gap:** Add a stable `data-testid` to every control (new game, seed/deal inputs, each rule input, undo, hint, check, winnable deal) and to the piles and cards the e2e tests must address (stock, waste, each foundation, each tableau column, each card by its two-character code).
- **Review overlap:** none.

#### H8. `useGameState` holds the game logic; `useStockPile` must go — **M**
- **Where:** `src/hooks/useGameState.ts:5-179` (all of it), `src/hooks/useStockPile.ts:1-45`, and their tests `src/tests/useGameState.test.ts`, `src/tests/useGameState.integration.test.ts`, `src/tests/useStockPile.test.ts`.
- **Gap:** Reduce `useGameState` to a thin React adapter that holds the engine's game object and re-renders on change. Delete `useStockPile.ts` and its test; a stock click just plays `{type: 'draw'}` or `{type: 'recycle'}`. This also removes `solution: any[]` (L5) and the shared `initialGameState` object reused by `restart` (L6).
- **Review overlap:** C3, H6, M1, M8, L5, L6.

#### H9. "Restart" is not in the decided feature list — **S** (needs a small decision)
- **Where:** `src/hooks/useGameState.ts:121-127`, `src/components/GameActions.tsx:24-31`, `src/components/GameHeader.tsx:4`.
- **Gap:** The decided demo feature list does not include restart. Either drop it, or keep it as "new game from the current deal code and rules", which needs no extra engine API (undo already reaches the start).
- **Review overlap:** L6.

---

## Review findings → gaps

Every finding in `research/engine-review.md` is covered by at least one gap:

| Finding | Gaps |
|---|---|
| C1 | G1 |
| C2 | C2 |
| C3 | E1, E2, E3, H6, H8 |
| H1 | C1 |
| H2 | B3, C2, E1 |
| H3 | B4, C4 |
| H4 | B3, C7, G3 |
| H5 | G3, G5, G6, G7 |
| H6 | G2, H5, H8 |
| M1 | G2, H5, H8 |
| M2 | D1, D3, D4 |
| M3 | C5 |
| M4 | C7, F2, G3, G7 |
| M5 | A4, G2 |
| M6 | E4 |
| M7 | A2, A3, B1, B2, D4, E2 |
| M8 | G6, H4, H8 |
| L1 | C6 |
| L2 | C3 |
| L3 | F2 |
| L4 | D1, F1 |
| L5 | H3, H8 (and the strict-typing work in #7) |
| L6 | H8, H9 |
| L7 | G1 |

The test-quality findings (T-history, tautological tests, coverage gaps) belong to the test-strategy ticket #8. Most of the affected tests are deleted or rewritten anyway when the code under them is replaced: `useStockPile.test.ts` and the two `useGameState` tests go with H8; `UndoFunctionality.test.ts` is replaced by E3's undo test; the solver and `PriorityQueue` tests go with G.

## Open questions for the implementation tickets

These are small and do not block planning, but each must be settled in its ticket before work starts:

1. **Stuck (E5):** the exact definition, especially with unlimited recycles and draw-3.
2. **No-op king moves (C6):** listed as legal or filtered out.
3. **Pile ids (B4):** foundations identified by suit or by index.
4. **Hint fallback (G4):** what a hint returns when the solver finds no winning line within budget.
5. **Restart (H9):** drop or keep as "new game from the same deal code".
6. **Game object surface (E2):** method names and whether it is a class instance or a plain object with functions (state must stay plain either way).
