# Security and supply-chain review

Research for issue #5 (map: #1). Snapshot taken 2026-12-12 at commit `77b1bff`. This is investigation only; no code was changed.

**Scope.** The code, its dependencies, the supply chain, and GitHub Actions. Deployment is out of scope (the demo is not deployed). Remember the threat model: this repo is a **client-side game engine**. The React UI is a local demo and e2e harness. It has no server, no auth, no network calls, no persistence and no user-supplied content beyond the URL path and mouse input. That is why most dependency advisories turn out to be **dev or build-time exposure** and not risk to end users.

## Summary

| # | Finding | Severity |
|---|---------|----------|
| S1 | 32 `npm audit` advisories (3 critical, 18 high). Only 3 packages reach the browser bundle, all from `react-router-dom` | Medium overall (see triage) |
| S2 | Test tooling (`vitest`, `jsdom`, `@testing-library/*`, `@vitejs/plugin-react`) sits in `dependencies`, so `npm audit --omit=dev` still reports 25/32 | Medium (process) |
| S3 | Unused packages carry advisories and install scripts (`zod`, `recharts`→`lodash`, `cmdk`→`@babel/runtime`, `@tailwindcss/typography`, `lovable-tagger`, `@vitejs/plugin-react-swc`) | Medium |
| S4 | Dev server and test UI advisories (`vite` 5.4.10, `vitest` 3.2.3 UI, `esbuild`) can expose local files to a malicious web page while `npm run dev` / `test:ui` runs | Medium (developer machine) |
| S5 | Engine `SolitaireController.applyMove` trusts any `Move`; the demo's `useStockPile` builds a `Move` by hand and bypasses `getLegalMoves` | Medium (engine integrity, not exploitable) |
| S6 | Unbounded / blocking computation on the main thread (`countWinningRoutesOptimized` is synchronous; search results can race state) | Low–Medium (self-DoS / UX) |
| S7 | Module-global caches with time-gated clearing can grow without bound in a long session | Low |
| S8 | Two lockfiles (`bun.lockb` + `package-lock.json`), plus a third-party sync app (Lovable) with push access | Medium (supply chain, already decided: remove) |
| S9 | No CI exists, so there is no Actions attack surface yet, but also no gate. Repo is **private on a free plan**: branch protection and rulesets return HTTP 403 "Upgrade to GitHub Pro or make this repository public" | High (blocks "PR-gating" goal) |
| S10 | `index.html` has Lovable branding and third-party `og:image` URLs; `NotFound` logs the path to the console; `ui/chart.tsx` uses `dangerouslySetInnerHTML` (unused) | Info / Low |

No XSS sinks are reachable. `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, storage, `postMessage` and `fetch` are absent from `src/hooks`, `src/components` (non-`ui`), `src/pages` and `src/engine`. The only hit is `src/components/ui/chart.tsx:79`, and nothing imports that file (it is tree-shaken out of the build, as verified below).

## S1–S4: `npm audit` triage

Commands: `npm ci`, `npm audit --json` (npm 10.9.9, Node 22.23.5). Totals: **32 = 3 critical, 18 high, 8 moderate, 3 low**. Each advisory is a GitHub Advisory (GHSA) link from the audit output. I traced dependency paths with `npm ls <pkg> --all`. I checked "reaches the browser" by running `vite build --sourcemap` and listing every `node_modules` package in the emitted source map. The bundle contains only: react, react-dom, scheduler, react-router(-dom), @remix-run/router, @tanstack/react-query(+core), radix toast/tooltip (+primitives, floating-ui), lucide-react, sonner, next-themes, class-variance-authority, clsx, tailwind-merge.

### A. Shipped to the browser (3)

| Package | Sev | Via | Advisories | Reachability in this app | Fix |
|---|---|---|---|---|---|
| `react-router-dom` 6.27.0 | high | direct | (aggregates below) | Used only in `App.tsx` (`BrowserRouter`, two static routes) and `NotFound.tsx` (`useLocation`) | 6.30.x clears some; full fix needs **7.18.3+** (major) or **removing the router** |
| `react-router` | high | react-router-dom | [GHSA-9jcx-v3wj-wh4m](https://github.com/advisories/GHSA-9jcx-v3wj-wh4m), [GHSA-wrjc-x8rr-h8h6](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6), [GHSA-337j-9hxr-rhxg](https://github.com/advisories/GHSA-337j-9hxr-rhxg), [GHSA-2j2x-hqr9-3h42](https://github.com/advisories/GHSA-2j2x-hqr9-3h42), [GHSA-7m2v-44vx-v55w](https://github.com/advisories/GHSA-7m2v-44vx-v55w), [GHSA-x8j4-g9rr-8j87](https://github.com/advisories/GHSA-x8j4-g9rr-8j87) | Open redirects and constructor injection need `redirect()`, loaders/actions, data routers or untrusted `<Link to>`. **None are used.** The matchPath ReDoS takes the user's own URL, so at worst it is self-DoS | as above |
| `@remix-run/router` 1.20.0 | high | react-router | [GHSA-2w69-qvjg-hvjx](https://github.com/advisories/GHSA-2w69-qvjg-hvjx), GHSA-2j2x-hqr9-3h42 | Same: no redirects or data APIs are used | as above |

**Assessment: Low effective risk; the advisories are real but not reachable.** A demo with one screen does not need a router, so removing `react-router-dom` (together with the shadcn/`react-query` scaffolding in `App.tsx`) clears the **only** browser-reachable advisories. If routing stays, upgrade to v7.

### B. Declared as runtime `dependencies` but not in the bundle (7)

| Package | Sev | Pulled by | Advisory examples | Disappears by |
|---|---|---|---|---|
| `vitest` 3.2.3 | **critical** | direct (wrongly in `dependencies`) | [GHSA-5xrq-8626-4rwp](https://github.com/advisories/GHSA-5xrq-8626-4rwp) (UI server file read), [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) | move to devDeps; upgrade ≥4.1.12 (major) |
| `@vitest/mocker` | moderate | vitest | GHSA-82fw-gwwq-j7x9, [GHSA-qxg6-89mg-rqv8](https://github.com/advisories/GHSA-qxg6-89mg-rqv8) | vitest upgrade |
| `tinypool` | **critical** | vitest | [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3), [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr) (prototype-pollution gadget → RCE; needs a pollution primitive in the test process) | vitest upgrade |
| `ws` 8.18.2 | high | jsdom (test env) | [GHSA-58qx-3vcg-4xpx](https://github.com/advisories/GHSA-58qx-3vcg-4xpx), [GHSA-96hv-2xvq-fx4p](https://github.com/advisories/GHSA-96hv-2xvq-fx4p), [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) | jsdom upgrade / `npm update`; no websocket server exists |
| `zod` 3.23.8 | high | direct, **never imported** | [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) (fix only in 4.6.6+) | **prune** |
| `lodash` 4.17.21 | high | `recharts` (only `ui/chart.tsx`, unused) and `@testing-library/jest-dom` | [GHSA-r5fr-rjxr-66jc](https://github.com/advisories/GHSA-r5fr-rjxr-66jc), [GHSA-xxjr-mmjv-4gpg](https://github.com/advisories/GHSA-xxjr-mmjv-4gpg) | prune recharts + `npm update` jest-dom |
| `@babel/runtime` 7.25.9 | moderate | `cmdk` (only `ui/command.tsx`, unused) and `@testing-library/react` | [GHSA-968p-4wvh-cqc8](https://github.com/advisories/GHSA-968p-4wvh-cqc8) | prune cmdk + `npm update` |

### C. Build, lint and dev-server toolchain only (22)

| Package | Sev | Pulled by | Note | Disappears by |
|---|---|---|---|---|
| `cross-spawn` | **critical** | eslint; tailwind→sucrase→glob | All three advisories are **Windows-only** command/argument injection | `npm update` |
| `vite` 5.4.10 | high | direct (dev) | 17 advisories: `server.fs.deny` bypasses, [GHSA-vg6x-rcgg-rjx6](https://github.com/advisories/GHSA-vg6x-rcgg-rjx6) (any website can query the dev server), launch-editor issues, [GHSA-9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw). **Dev-server only**; `vite build` output is unaffected | some by 5.4.21; all need ≥6.4.4 (major) |
| `esbuild` | moderate | vite | [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99), dev server | vite upgrade |
| `rollup` | high | vite | [GHSA-mw96-cpmx-2vgc](https://github.com/advisories/GHSA-mw96-cpmx-2vgc), path traversal on write while building | `npm update` |
| `postcss` 8.4.47 | high | direct (dev) | 4 advisories, file read via source maps; build-time | `npm update` (8.5.35) |
| `nanoid` 3.3.7, `source-map-js` | high | postcss | build-time | postcss update |
| `@tailwindcss/typography` | moderate | direct, **not in `tailwind.config.ts` plugins** | via `postcss-selector-parser` | **prune** |
| `postcss-selector-parser` | moderate | typography | | prune typography |
| `yaml` | moderate | tailwind→postcss-load-config | | `npm update` |
| `glob`, `picomatch`, `brace-expansion`, `minimatch` | high | eslint, tailwind (sucrase, chokidar) | ReDoS / CLI-only issues on developer-controlled patterns | `npm update` / eslint+tailwind upgrades |
| `browserslist`, `@babel/core` | high / low | `@vitejs/plugin-react`, autoprefixer | build-time | `npm update` |
| `eslint` 9.13.0, `@eslint/plugin-kit`, `@humanfs/node`, `ajv`, `js-yaml`, `flatted` | low–high | eslint | lint-time on trusted config | eslint ≥9.39 (`npm update`) or 10.x |

### What pruning and upgrading achieve

- **`npm update` within current ranges** (no majors) should clear most of group C plus ws, lodash, @babel/runtime and cross-spawn. I did not apply it, so a re-audit is required.
- **Prune** (already decided in #1, before upgrading): `zod`, `recharts`, `cmdk`, `@tailwindcss/typography`, `lovable-tagger` (not referenced in `vite.config.ts`), `@vitejs/plugin-react-swc` (the config uses `@vitejs/plugin-react`; swc adds the `@swc/core` install script), and the ~43 shadcn `ui/*` files nothing imports. Outside `ui/`, only `button`, `card`, `toast`/`toaster`, `sonner` and `tooltip` are imported. Probably unused as well: `react-hook-form`, `@hookform/resolvers`, `date-fns`, `react-day-picker`, `embla-carousel-react`, `input-otp`, `vaul`, `react-resizable-panels`, `next-themes`, most `@radix-ui/*`, and `@tanstack/react-query` (a provider with no queries).
- **Majors still needed after that**: vite ≥6.4.4 (realistically 8.x), vitest ≥4.1.12 (5.x), and react-router 7 (or removing the router).
- **S2 (Medium, process):** `npm audit --omit=dev` reports 25 vulnerabilities because test tooling sits in `dependencies`. Until the tooling moves to `devDependencies`, a production-only audit gate is pure noise.
- **Install scripts present:** `@swc/core`, `esbuild` (twice, one nested under `lovable-tagger`), `fsevents`. Pruning removes two of them.
- **Lockfile integrity is good:** `package-lock.json` is v3, all 590 entries resolve to `registry.npmjs.org`, and every entry has an `integrity` hash. `npm audit signatures` could not run here because the sigstore TUF CDN is blocked by this sandbox's proxy, so it should run in CI instead.

## S5: Engine trusts caller-supplied moves (Medium)

- `SolitaireController.applyMove` (`src/engine/SolitaireController.ts:103`) does not check that a `Move` is legal or that `move.cards` matches what is at `move.from`:
  - The DRAW→STOCK branch sets `newState.stock.cards = move.cards` outright, so a caller can inject arbitrary cards or duplicates.
  - `removeCardsFromSource` splices by `from.position` and the length of `cards`, not by identity.
  - `state.tableau[from.column]` with an out-of-range column throws a `TypeError`.
- `src/hooks/useStockPile.ts` builds the recycle `Move` itself instead of taking it from `getLegalMoves`. Engine consumers will copy that pattern.
- There is no confidentiality impact, because the game is single-player and local. It is an **integrity/robustness** issue at the engine's public API boundary, and it is the engine's main "unvalidated input" surface. Recommendation for the fix ticket: either validate in `applyMove` (or add a `tryApplyMove`), or make `Move`s obtainable only from `getLegalMoves`.
- `useDragAndDrop` is fine: it matches drops against `getLegalMoves` and catches errors. Its `any` types (`draggedCard`, `sourceInfo`, `targetInfo`) and the throwing `getFoundationLocation` default are lint/strict issues, not security issues.

## S6–S7: Main-thread computation and caches (Low–Medium)

- `useGameState.findWinnableGame` runs `AStarSearch.countWinningRoutesOptimized(state, 1000)` **synchronously**, in a recursive DFS of up to 1000 states and depth 50, for up to 5 deals on mount and on every "New game". After each state change it runs again with 500 states. This freezes the UI. The bound is fixed (not attacker-controlled), so it is a jank/self-DoS problem, not a vulnerability.
- `aStarSearchOptimized` yields only every 100 iterations (up to 5000). `AStarSearch.aStarSearch` is the fully synchronous variant.
- The effect in `useGameState.ts:79–113` does not cancel the inner async search, and its dependency array omits `gameState`/`solution`. A stale solution can therefore land after the player has moved, a race. Correctness, Low.
- `SearchCache` and `SolitaireController` keep **static, module-global** `Map`s. They are cleared only when a size threshold **and** a 30–60 s timer have both passed, and only when a search starts, so memory grows in long sessions. Low.
- Recommendation: run search in a Web Worker (or give it a time budget plus `AbortSignal`), and make caches per-instance or LRU.

## S8: Supply-chain hygiene (Medium)

- `bun.lockb` and `package-lock.json` both exist. With two lockfiles, a reviewer cannot tell which one resolved the shipped tree. Already decided: npm only.
- The README, `index.html` metadata and `lovable-tagger` tie the repo to Lovable, whose GitHub sync pushes commits to the repo. Already decided: cut ties. The fix ticket should also **revoke the Lovable GitHub App installation / deploy access** in GitHub settings, not just delete files. I could not confirm via API which apps are installed (the endpoint is not reachable from this session).

## S9: GitHub Actions and repository settings

There is no `.github/` directory today, so there are no workflows to audit. Repo facts from `gh api repos/philipjohn/solitaire-engine`: `visibility: private`, `security_and_analysis: null`. `GET .../branches/main/protection` and `GET .../rulesets` both return **403 "Upgrade to GitHub Pro or make this repository public to enable this feature."** So on the current plan, **required status checks cannot be enforced** on `main`. CI can run on PRs, but nothing stops a merge when it fails. **High** with respect to the map's "PR-gating" destination; this is a decision for the owner (see questions).

### Actions hardening checklist

Primary source: GitHub Docs, *Secure use reference* (`content/actions/reference/security/secure-use.md` in [github/docs](https://github.com/github/docs)), the `permissions` reusable used by *Workflow syntax*, and *Events that trigger workflows → pull_request_target*.

- [ ] **Least-privilege `GITHUB_TOKEN`.** Set `permissions: contents: read` at the workflow top level and widen per job only where needed. The docs say: "make sure that the `GITHUB_TOKEN` is granted the minimum required permissions" and that `permissions` can be "a top-level key, to apply to all jobs in the workflow, or within specific jobs." Also set the repo default token permission to read-only in Settings → Actions.
- [ ] **Pin every third-party action to a full-length commit SHA,** with the version in a trailing comment (e.g. `actions/checkout@<40-char-sha> # v5`). The docs: "Pin references to actions to a commit SHA … mitigate the risk of a bad actor adding a backdoor." Tags only for creators you trust; prefer `actions/*`.
- [ ] **Do not use `pull_request_target`** (or `workflow_run`) for build/test; use `pull_request`. The docs: under `pull_request_target` "the `GITHUB_TOKEN` is granted read/write repository permission, even when it is triggered from a public fork", and workflows using it "must not explicitly check out untrusted code."
- [ ] **No script injection.** Never interpolate `${{ github.event.* }}` (PR titles, branch names, bodies) into `run:`; pass it through an intermediate `env:` variable, as the docs recommend.
- [ ] **Lockfile integrity:** install with `npm ci` (it errors if `package.json` and the lockfile disagree and never writes the lockfile, per [npm-ci docs](https://github.com/npm/cli/blob/latest/docs/lib/content/commands/npm-ci.md)). Use `actions/setup-node` with `cache: npm`, run `npm audit signatures`, and consider `--ignore-scripts` plus an explicit allowlist.
- [ ] **Audit gate:** `npm audit --omit=dev --audit-level=high` only after S2 is fixed. Until then, run a full audit as a non-blocking report.
- [ ] **Dependabot** `version-updates` for both `npm` and `github-actions` ecosystems (the latter keeps SHA pins fresh); enable Dependabot alerts and security updates.
- [ ] **`CODEOWNERS`** covering `.github/workflows/` so workflow changes need owner review (docs: "Using `CODEOWNERS` to monitor changes"). This is only enforceable with branch protection, see S9.
- [ ] **No secrets needed** for lint/type-check/test/build. Keep it that way; do not add `secrets:` to PR workflows.
- [ ] **GitHub-hosted runners only** (the docs warn self-hosted runners should "almost never be used for public repositories").
- [ ] Set `timeout-minutes` on jobs and use `concurrency` with `cancel-in-progress` for PRs (cost/DoS hygiene).
- [ ] Optional: OpenSSF Scorecard action (the docs list it as a way to flag risky workflow patterns) and CodeQL for JS/TS. CodeQL on private repos needs GitHub Advanced Security / Code Security, so treat it as optional.
- [ ] Required status checks plus branch protection on `main`, **blocked by the plan/visibility issue above**.

## S10: Minor / informational

- `index.html`: title `solitaire-code-genesis`, "Lovable Generated Project" description and author, plus `og:image`/`twitter:image` pointing at `lovable.dev`. These are metadata only, with no third-party scripts, but they belong to the Lovable removal.
- There is no CSP. Not needed while undeployed; note it if the demo is ever hosted.
- `NotFound.tsx` logs `location.pathname` via `console.error`. Harmless, but it is noise, and the many `console.log` calls in the engine and hooks leak search internals in the console. Lint (`no-console`) ticket.
- `GameStateFactory.shuffleDeck` uses `Math.random()`. Fine for a game, but if seeded/reproducible deals become an engine API requirement, use an injectable PRNG (not a security requirement).
- `vite.config.ts`: no `server.host` set (defaults to localhost; good). Do not add `host: true` / `0.0.0.0` while vite < 6.4.4.

## Limits of this review

- `docs.github.com` and the sigstore TUF CDN are blocked in this sandbox. I read GitHub's docs from their source in the public `github/docs` repo (raw.githubusercontent.com), and `npm audit signatures` was not run.
- I could not query repo Actions settings or app installations (proxy-blocked endpoints).
- The advisory list reflects the GitHub Advisory DB on 2026-12-12; re-run `npm audit` after each prune/upgrade stage.
