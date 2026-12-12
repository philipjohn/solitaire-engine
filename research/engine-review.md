# Engine and solver code review

Research for issue #4 (map: #1). Reviewed on 2026-12-12 at commit `77b1bff`.

**Scope:** every file in `src/engine`, `src/engine/search`, `src/types` and `src/utils`, plus `src/hooks/useGameState.ts`, `src/hooks/useStockPile.ts` and all tests under `src/tests`.

**Method:**
- Read all of the code and ran `npx vitest run`: 1 of 73 tests fails, in `GameFlow`.
- Read `git log -p` for every commit titled "Fix failing test(s)" or "Fix ... test".
- Checked each suspected bug with throwaway Vitest scripts. They were deleted afterwards and are not committed. The **Evidence** line under each finding shows what they printed.

Line references are `file:line` against `77b1bff`.

## Summary

| Severity | Count |
|---|---|
| Critical | 3 |
| High | 6 |
| Medium | 8 |
| Low | 7 |

The worst problems:

1. **The A\* solver searches in the wrong direction (C1).** The heuristic is a score where higher is better, but the min-priority queue always expands the lowest-scoring states first. Across 20 random deals the solver found 0 solutions. It also fails an 8-move endgame. With the heuristic's sign flipped, it solves that endgame in 9 iterations.
2. **The engine never offers the stock-recycle move (C2).** `getLegalMoves` has no DRAW→STOCK move, so the solver and route counter can only go through the stock once.
3. **Undo breaks after a stock recycle (C3).** Undo rebuilds the game by replaying the move history, but recycles are not recorded in that history. Replaying produces 55 cards with duplicates.

**Why the `GameFlow` test fails:** commit `d0e7a6d` ("Fix UI solution status and 3-card draw") hard-coded draw-3 into `SolitaireController.getLegalMoves`. `GameFlow.test.ts:32-33` still expects draw-1 (stock −1, draw = 1). The engine has no draw-mode option, and `ThreeCardDraw.test.ts` asserts the opposite behaviour. The two specs contradict each other because the draw rule should be a configuration option rather than a constant (see H1).

---

## Findings

### Critical

#### C1. A\* expands the worst nodes first (heuristic sign inverted)
- **Where:** `src/engine/search/AStarCore.ts:30,35,37,110-122` (and the duplicate at `151-158,226-238`), `src/engine/SolitaireController.ts:178-224`, `src/utils/PriorityQueue.ts:10-29`
- **Description:** `evaluateHeuristic` returns a "goodness" score. Foundation cards add +15 each, face-up cards +3, and so on, so a higher score means closer to a win. A\* uses it as a cost: `fCost = gCost + hCost`. `PriorityQueue.dequeue()` returns the **lowest** priority first. So the search always picks the least-progressed state, for example one where a card was just pulled back off a foundation. The stagnation check (`AStarCore.ts:71-82`) treats a *rising* `hCost` as progress. Combined with the inverted ordering, it ends the search after 500 iterations. The search also caps each node at its 10 best-ranked moves (`:95`), so it is incomplete as well as mis-ordered.
- **Evidence:**
  - `PriorityQueue` with priorities 100 and 5 dequeues the item with priority 5 first.
  - 20 random deals with `aStarSearchSync(…, 5000)`: 0 solved, about 1.2 s each.
  - An endgame with 44 cards on foundations and K/Q pairs on 4 columns (8 forced moves) gave `null` ("Early termination: no progress for 500 iterations", after 2037 iterations).
  - The same endgame with `getCachedHeuristic` mocked to `1000 − h` was solved in **9 iterations** with 8 moves.
  - The only solver test that passes uses a 1-move position, where the start node itself is the only node expanded before the win.
- **Fix direction:** Turn the heuristic into an estimate of the cost still to go, for example `52 − foundationCards` plus penalties for face-down and stock cards, so that lower is better. Alternatively, enqueue `g − score`. Remove or redefine the stagnation cut-off. Replace the top-10 move cap with real pruning (dominance rules, safe auto-moves to foundation). Add solver tests on known-solvable deals that need many moves.

#### C2. No stock-recycle move is generated, so the solver gets one pass through the stock
- **Where:** `src/engine/SolitaireController.ts:84-94` (generation), `:106-112` (`applyMove` does handle DRAW→STOCK), `src/hooks/useStockPile.ts:189-206`
- **Description:** `getLegalMoves` emits STOCK→DRAW only while the stock is non-empty. It never emits DRAW→STOCK. Recycling exists only as a move that the UI hook builds by hand. As a result:
  - `AStarCore` and `RouteCounter` cannot recycle, so they explore a much harder variant than the game being played.
  - Any engine consumer other than the demo UI cannot recycle through the API.
  - The test that would have caught this was deleted (see T-history).
- **Evidence:** With the stock empty and 24 cards in the draw pile, `getLegalMoves` returned 0 DRAW→STOCK moves.
- **Fix direction:** Generate the recycle move inside the engine (with an optional pass limit as a rule option). Build the recycled stock inside `applyMove` from the current draw pile instead of trusting `move.cards`. Delete the hand-built move in `useStockPile`.

#### C3. Undo after a recycle corrupts the game (lost recycle, duplicated cards)
- **Where:** `src/hooks/useGameState.ts:129-149` (replay-based undo), `:157-160` (recycle excluded from history), `src/engine/SolitaireController.ts:115-124`
- **Description:** Undo rebuilds the game from the initial state by replaying `moveHistory`. Recycle moves are deliberately left out of that history. So any undo after a recycle replays draws against the wrong stock. The STOCK→DRAW branch of `applyMove` makes this worse. It splices `move.cards.length` cards off the end of the stock, whatever they are, even when the stock is empty. Then it pushes the move's own `move.cards`. A stale move therefore silently creates cards.
- **Evidence:** Starting from a new deal:
  1. Draw until the stock is empty (8 draws).
  2. Recycle the same way `useStockPile` does.
  3. Draw twice.
  4. Undo once using the hook's replay.

  The live state is valid (52 cards; stock 18, draw 6). The undone state has **55 cards; stock 0, draw 27**, and duplicates `A♣`, `8♣` and `2♦`.
- **Fix direction:**
  - Record every state-changing move, recycles included.
  - Better still, make undo a stack of prior states, or of invertible moves that the engine owns, instead of a replay inside the UI hook.
  - Make `applyMove` validate the move against the current state (see H2), so that a stale move fails loudly.
  - Move undo/history into the engine's public API, since this repo is the engine.

### High

#### H1. Draw count is hard-coded to 3, with no rule options (root cause of the GameFlow failure)
- **Where:** `src/engine/SolitaireController.ts:84-94`, `src/tests/integration/GameFlow.test.ts:28-34`
- **Description:** `Math.min(3, stock.length)` is a constant. The engine has no game-options or rules object, so it cannot express draw-1, recycle limits, scoring or foundation-to-tableau moves. `GameFlow` was written for draw-1 at `3102443` and broke when `d0e7a6d` switched the engine to draw-3. Some tests and hook code also still build 1-card STOCK→DRAW moves by hand (`SolitaireController.test.ts:284-299`), and `applyMove` accepts them.
- **Evidence:** `vitest run` reports `GameFlow.test.ts:32`: "expected 21 to be 23". The commit history is described above.
- **Fix direction:** Add a `GameRules` / options object (`drawCount: 1 | 3`, `maxRecycles`, …) to game state or to engine construction. Make move generation and `applyMove` respect it. Parametrize `GameFlow` and `ThreeCardDraw` over both modes. This also settles a gap-analysis question for the map.

#### H2. `applyMove` performs no validation
- **Where:** `src/engine/SolitaireController.ts:103-137,282-318`
- **Description:** Any `Move` is applied as given. The source is spliced by `from.position` and count, and the destination receives copies of `move.cards`, which may not even be the cards that were removed. As a result:
  - Illegal moves succeed.
  - Moves whose cards are not in the state succeed.
  - Stale moves succeed, which is what makes C3 possible.
  - Recycle sets `stock.cards = move.cards` directly. That copies caller data into the state, including face-up flags, and leaves the move and the state sharing one array.
- **Evidence:** Moving the column-7 top card (not an ace) to the hearts foundation was applied. Moving a K♠ that did not exist from column 0 removed the real card and inserted a duplicate K♠, and the state still counted 52 cards.
- **Fix direction:** Have `applyMove` (or a separate `isLegalMove`) check that the move's source cards match the state and that the destination's `canAccept` allows them. Throw an error or return a `Result` on failure. Derive the cards being moved from the state, not from `move.cards`.

#### H3. Foundations accept any suit's ace
- **Where:** `src/types/CardPile.ts:22-30`
- **Description:** Every empty foundation accepts any Ace. `FOUNDATION_HEARTS` can hold A♠ and then the rest of the spades. `getLegalMoves` emits 4 foundation moves for every ace, which multiplies the branching factor. The UI and `useDragAndDrop` look foundations up by suit, so the display can drift out of step with the state.
- **Evidence:** `new CardPile(FOUNDATION_HEARTS).canAccept(A♠)` returned `true`. For an A♠ on the draw pile, `getLegalMoves` generated moves to all 4 foundations.
- **Fix direction:** Tie each foundation pile to its suit (check the location against the card's suit). Alternatively, keep suit-agnostic foundations on purpose and stop keying them by suit. Add a test for an empty foundation with a wrong-suit ace (`CardPile.test.ts` only tests wrong suit on a non-empty foundation).

#### H4. `getLegalMoves` cache returns moves bound to a different state object, as a shared mutable array
- **Where:** `src/engine/SolitaireController.ts:10,50-54,96-98`; `src/engine/search/MovePrioritization.ts:8`
- **Description:** The cache is a process-global static. Its key is the state hash, and its value is the `Move[]` computed for the *first* state object that had that hash. A second, equal-but-distinct state gets back moves whose `cards` are object references from the first state. The same array instance is returned every time, and `MovePrioritization` sorts it **in place**, so callers mutate each other's results. Reference-based logic (`indexOf`, `===`) breaks, and tests interfere with each other through this global state.
- **Evidence:** For `b = cloneState(a)`, after calling `getLegalMoves(a)`, 0 of 6 moves from `getLegalMoves(b)` referenced cards in `b`. Two calls on `b` returned the same array instance.
- **Fix direction:** Remove the static caches. Generating moves is cheap compared with hashing a 52-card string. If memoization is needed, scope it to a single search, return copies or frozen values, and make moves refer to cards by identity (rank and suit) rather than object reference.

#### H5. `RouteCounter` "winning routes" is not a meaningful count and caches truncated results globally
- **Where:** `src/engine/search/RouteCounter.ts:20-66`, `src/engine/search/SearchCache.ts:22-28`
- **Description:**
  - It counts root-to-win *paths* in a tree cut off at depth 50, 8 moves per node and `maxStates`. Mid-recursion states are not marked, so it walks cycles until it hits the depth limit (e.g. tableau↔tableau moves, or foundation↔tableau).
  - Any result cut short by `maxStates` (0 or a partial count) is written to the global `SearchCache.routeCache` as if it were exact. Later calls with a bigger budget return that stale value.
  - The counts explode on easy positions and are 0 on real deals.
  - `useGameState.findWinnableGame` reads `routes > 0` as "winnable", so the "deal a winnable game" feature (`8291cda`) almost never deals one.
- **Evidence:**
  - Routes were 0 on 30 of 30 random deals at `maxStates=1000`. In the normal test run, all 10 attempts also logged "0 winning routes", so the code fell back to an unvetted deal.
  - On a 4-move endgame: `maxStates=1` gave 0, then `maxStates=100000` on the same state still gave 0 because the cached value was returned. An equivalent state with permuted columns, which is not in the cache, gave **3,302,217,774** routes.
  - The 8-move endgame gave 1785 "routes".
- **Fix direction:** Replace this with a solvability check: a correct solver with a node budget that returns `solved / unsolvable / unknown`. Do not cache results that were cut off by the budget. If a route-count metric is really wanted, define it precisely in a spec first.

#### H6. `useGameState` re-runs the full solver forever when no solution is found
- **Where:** `src/hooks/useGameState.ts:77-111`
- **Description:** The effect exits early only when `solution !== null && winningRoutes !== null`. When the solver returns `null`, which is the usual case (C1), the `finally` block sets `isSearching(false)`. That change is a dependency of the effect, so the effect schedules another full A\* + RouteCounter run, about every 350 ms, for as long as the page is open.
- **Evidence:** With `AStarSearch.aStarSearchOptimized` mocked to return `null` and the state left unchanged, it was called **11 times in 4 s**.
- **Fix direction:** Track "computed for hash X" separately from the result value. Cancel searches that are in flight (AbortSignal) when the state changes. This belongs in a demo harness only; the engine should expose a cancellable solve API.

### Medium

#### M1. A stale async solution can overwrite the current one
- **Where:** `src/hooks/useGameState.ts:50-55,91-99`
- **Description:** The background `aStarSearchOptimized` calls write `setSolution` / `setWinningRoutes` when they finish, even if the player has moved or started a new game in the meantime. The effect cleanup only clears the outer timeout, so a solution for an old position can be shown against the current state.
- **Fix direction:** Make searches cancellable, and check the state hash or a generation counter before writing the result.

#### M2. No seeding or deal identity: games cannot be reproduced
- **Where:** `src/engine/GameStateFactory.ts:8-13,65-70`
- **Description:** The Fisher–Yates shuffle is implemented correctly, but it uses `Math.random`. There is no seed, deal number or serialization. That rules out deterministic tests, sharing or replaying deals, and checking solver results. Tests depend on random deals and guard themselves with `if (...)` (see T-list).
- **Fix direction:** `createNewGame({ seed })` with a small seeded PRNG (e.g. mulberry32 or xorshift), and possibly Microsoft-style deal numbers. Expose the seed on the state.

#### M3. Draw-3 deals the packet in the wrong order
- **Where:** `src/engine/SolitaireController.ts:90-91,115-124`
- **Description:** In standard Klondike draw-3, the top three stock cards are turned over as a packet, so the **third** card down is the one that can be played. The engine keeps the stock's order and leaves the former top card playable. That changes which cards are reachable, and the game is not standard draw-3.
- **Evidence:** With stock top cards `[J♣, 8♣, 4♣]` (bottom to top), the playable card after drawing was `4♣`. Under standard rules it would be `J♣`.
- **Fix direction:** Reverse the drawn slice before pushing it onto the draw pile. Add a test that pins the order.

#### M4. Unbounded global caches and an O(n) priority queue
- **Where:** `src/engine/SolitaireController.ts:10-12,226-238`; `src/engine/search/SearchCache.ts:6-9,30-42`; `src/utils/PriorityQueue.ts:10-29`
- **Description:** The caches are module-level statics. They are only cleared when at least 30 or 60 seconds have passed **and** they exceed a size limit, so they grow without bound in the meantime. Every state's heuristic is cached twice (`SearchCache` and `SolitaireController`). The cache keys are about 300-character strings. `PriorityQueue.enqueue` does a linear scan plus `splice`, and `dequeue` uses `shift`, so a search is O(n²) in the size of the open set.
- **Evidence:**
  - One 5000-iteration search left 1373 `moveCache` and 2756 `heuristicCache` entries behind.
  - Draining the queue took 10 ms for 5,000 items, 250 ms for 20,000 and 1,795 ms for 40,000.
- **Fix direction:** Use a binary heap. Use per-search caches or a bounded LRU. Use a compact state key (e.g. a 52-byte array or Zobrist hashing).

#### M5. The solver is not cancellable and logs heavily; sync and async copies are duplicated
- **Where:** `src/engine/search/AStarCore.ts:12-131` vs `133-247`, and `console.log` calls throughout `search/*`, `useGameState`, `useStockPile` and `useDragAndDrop`
- **Description:** About 120 lines are copied between the sync and async variants. The async version yields with `setTimeout(0)` every 100 iterations but takes no AbortSignal and has no time budget. A library logs to the console on every call.
- **Fix direction:** One generator-based core with sync and async drivers, an `AbortSignal` / budget parameter, and an injectable logger.

#### M6. `isWinState` only counts cards
- **Where:** `src/engine/SolitaireController.ts:170-176`
- **Description:** Any 52 cards spread across the foundations count as a win, whatever their order or suit. Because of H2 and H3, invalid states are reachable. The test at `SolitaireController.test.ts:351-371` deals cards round-robin into the foundations and asserts a win.
- **Fix direction:** Check that each foundation holds 13 cards of its own suit, running Ace to King. Alternatively, keep the check cheap and rely on state invariants plus a debug `assertValidState`.

#### M7. The public API is static classes with hidden global state, and history lives in the UI
- **Where:** `src/engine/index.ts`, `SolitaireController` (all static), `AStarSearch`, `useGameState`
- **Description:** The engine has no game object. It exposes static functions plus process-global caches, and leaves undo history, new-game and restart to a React hook. Consumers of the engine cannot get undo, recycling, rule options or validated moves without re-implementing the hook. `Card.position` and `location` are not kept up to date: stock cards keep position 0, and every card in a multi-card move gets the same `to.position` (`:300-304`). The fields exist but cannot be relied on.
- **Fix direction:** This is input for the gap analysis on the map. Define a `Game` (or reducer) API that owns rules, state, history and win detection. Drop or maintain the `position` and `location` fields.

#### M8. "Deal a winnable game" fallback deals a new unvetted game, and the difficulty filter is dead code
- **Where:** `src/hooks/useGameState.ts:33-38,62-69`
- **Description:**
  - A starting deal's heuristic is about +9 (7 face-up cards ×3, minus 24 stock cards ×0.5), so the `heuristic < -30` filter can never fire.
  - The comment says the fallback uses "the last generated one", but the code deals a brand-new game.
  - Because of H5, the fallback runs almost every time. The "winnable game" feature therefore does nothing while still costing about 1 s per new game.
- **Fix direction:** Follow from C1 and H5. Once a real solver exists, run it with a budget, or use seeds from a list of deals known to be solvable.

### Low

- **L1.** Moving a King or a King-led sequence from position 0 to another empty column is generated as a legal move. It achieves nothing and adds branching (`SolitaireController.ts:63-69`).
- **L2.** Foundation → tableau moves are always generated (`:38-44`). This is a valid variant but should be a rule option. It also creates cycles that the search must absorb.
- **L3.** `hashState` leaves out face-up flags for the draw pile and the foundations (`:157,164`). That is harmless today, but the hash is fragile if invariants change. `Card.toString`-based keys are also slow.
- **L4.** `Card.fromString` cannot round-trip the `U`/`D` suffix that `hashState` appends, and there is no state (de)serialization at all (`Card.ts:59-94`).
- **L5.** `useGameState` types `solution` as `any[]` (`useGameState.ts:9`), `useDragAndDrop` uses `any` throughout, and comparisons use the string literals `'DRAW'` and `'STOCK'` instead of the enum (`useGameState.ts:158`, `MovePrioritization.ts:19,24`).
- **L6.** `restart` reuses the `initialGameState` object directly (`useGameState.ts:121-127`). This is safe only because `applyMove` clones, and `findWinnableGame` passes the same object to the background search.
- **L7.** `MovePrioritization` adds `rank × 10` to each move's score (`MovePrioritization.ts:33-35`), so it prefers moving high cards. That is arbitrary and works against the "foundation first" intent for low cards.

---

## Test-quality findings

### T-history: "Fix failing test" commits changed tests, not code

Every commit titled "Fix … test(s)" touched only test or config files. None of them fixed the engine defects that the failures were pointing at.

| Commit | What changed | Assessment |
|---|---|---|
| `f8d1fb1`, `78401ca` "Fix failing (AStarSearch) test" | Rebuilt the 2-card scenario (A♥ on foundation, 2♥ on draw) with different constructors and added debug logging | The scenario could never pass: the solver only stops on a full 52-card win. The failure was real signal that the solver could not reach the goal. |
| `161bead` "Fix AStarSearch test failures" | Replaced the scenario with a 51-on-foundations / K♠-on-draw position that needs 1 move | The test was weakened until it only exercises the start node and its single child. It cannot detect the inverted heuristic (C1). |
| `5aca2c0` "Remove unnecessary cycling test" | Deleted the integration test that looked up a DRAW→STOCK move from `getLegalMoves` | That test was vacuous (everything was inside `if (cyclingMove)`), but the move it looked for does not exist (C2). The test was deleted instead of fixing the engine. |
| `d2e3902`, `77b1bff` "Fix failing useGameState test" / "TypeError" | Changed STOCK→DRAW and DRAW→TABLEAU moves to STOCK→TABLEAU and TABLEAU→TABLEAU, and added more mocked engine methods (`hashState` returns `Math.random()`) | The test was made to pass by mocking more of the engine and changing its inputs. It now tests only array length and checks nothing about state. |
| `b38c862` "Fix failing tests" | Rewrote `vite.config.ts` and **removed the coverage configuration** | The `test:coverage` script remains but has no settings. |
| `1c0efaf` "Fix failing tests" | Reverted the setup import changed in `b38c862` | Churn. |

The `GameFlow` failure (H1) is the one red test that was never "fixed" this way. It should be fixed by adding a draw-mode option, not by changing the assertion to 3.

### Tautological or vacuous tests

- **`integration/UndoFunctionality.test.ts`** (all 4 tests) never calls the real undo (`useGameState.undo`). Three tests replay moves recorded on one random deal onto a **different** `createNewGame()` deal (`:42,64,136,147-160`). They compare only pile lengths, which match for any two deals.
  - "preserve face-up states" (`:102-141`) compares a fresh deal's face-up pattern with the original deal's pattern, which is always identical.
  - "undo when cycling" (`:59-100`) re-applies the cycling move to the original state and asserts the same lengths again.

  None of them could detect C3.
- **`integration/ThreeCardDraw.test.ts:40-66`** "cycle draw cards back to stock": builds the recycled cards inside the test and asserts on its own construction. The engine is never called, and the `moves` variable is unused.
- **`AStarSearch.test.ts:14-32`** "should return null for complex random state" asserts `solution === null || Array.isArray(solution)`, which is always true. The name contradicts the assertion. It also costs about 1 s.
- **`useGameState.test.ts`** mocks the whole engine with objects of the wrong shape (`rank: 'ACE'` strings, `Array(7).fill({cards: []})` sharing one object, `hashState` → `Math.random()`). It can only check `moveHistory.length`. The undo test cannot see replay bugs. `newGame` is called inside a synchronous `act` without being awaited.
- **Silent `if` guards:** `GameFlow.test.ts:28,57,80`, `ThreeCardDraw.test.ts:21,84`, `UndoFunctionality.test.ts:126-141`, `useGameState.integration.test.ts:23-59` and `AStarSearch.test.ts:24,142,159` put their assertions inside `if (x)` with no `expect(x).toBeDefined()` first. Whenever the guard is false, the test passes without checking anything.
- **Tests that set up invalid states:**
  - `GameFlow.test.ts:46` and `SolitaireController.test.ts:270`: an A♥ is placed on the draw pile while the deck may still contain another A♥.
  - `SolitaireController.test.ts:301-319`: "flip exposed cards" applies an illegal move (Q♠ onto a random column). It passes only because of H2.
  - `SolitaireController.test.ts:351-371`: deals cards round-robin into the foundations to assert a win. It codifies M6.
  - `SolitaireController.test.ts:284-299`: builds a 1-card STOCK→DRAW move by hand, which contradicts the engine's draw-3.
- **`useGameState.integration.test.ts`** runs the real `findWinnableGame`: 10 RouteCounter runs and about 1.3 s per file. It is non-deterministic (random deals) and depends on timing (`setTimeout(200)`).

### Coverage gaps

- **No tests at all for:** `RouteCounter`, `SearchCache`, `MovePrioritization`, `aStarSearchOptimized`, or the hook's auto-search effect (H6, M1).
- **No solver test on a position that needs more than one move.** Any multi-move test would have exposed C1.
- **No test for any of these:**
  - recycling via `getLegalMoves` (C2)
  - undo across a recycle (C3)
  - an empty foundation with a wrong-suit ace (H3)
  - draw-3 packet order (M3)
  - `applyMove` rejecting illegal moves (H2)
  - card conservation (52 unique cards) after a random sequence of legal moves. A property or fuzz test of that invariant would catch C3 and H2.
- **No deterministic deal fixtures**, because the engine has no seed (M2).

### Recommendations for the test-suite work on the map

1. Add a seeded `createNewGame` and use fixed deals in all engine tests.
2. Add a reusable `assertValidState` invariant (52 unique cards, valid foundations and tableau runs, face-down cards only below face-up cards). Call it after every move in fuzz or property tests.
3. Delete or rewrite the tautological tests listed above. Replace the mock-heavy `useGameState.test.ts` with engine-level history and undo tests once undo moves into the engine.
4. Treat a test that has been "fixed" by editing only the test as a review flag in CI and PR policy. The commit history shows that pattern hid C1 and C2.
5. Restore the coverage configuration and set a threshold for `src/engine`, `src/types` and `src/utils`.
