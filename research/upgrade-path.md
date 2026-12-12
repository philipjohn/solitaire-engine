# Research: breaking changes and upgrade order for major dependencies

Answers issue #2. Researched 2026-12-12. Current versions come from the npm registry (`npm view`). Breaking changes come from each project's own migration guide or changelog, read from the project's source repository (raw.githubusercontent.com), because the docs sites themselves (vite.dev, vitest.dev, react.dev and so on) were not reachable from the research sandbox. Sources are listed at the end with labels like [S1].

## TL;DR

1. **Node floor is 22.22.2** (or 24.15+). jsdom 30+ and React Router 8 require it; Vitest 5 needs at least 22.12. Pin it in `engines` and `.nvmrc` before anything else. [S14][S9][S16]
2. **Prune first. It removes most of the list.** zod, react-hook-form, @hookform/resolvers, @tanstack/react-query, tailwindcss-animate, @tailwindcss/typography, autoprefixer, @vitejs/plugin-react-swc, lovable-tagger and about 25 Radix packages have no imports outside unused shadcn components. **zod 3→4 does not need to happen: zod is pruned.** react-router is used for a single route plus a 404 page, so it is a strong pruning candidate too.
3. **TypeScript: go to 6.0, not 7.** typescript-eslint 8.75 (the latest, canary included) declares `typescript: >=4.8.4 <6.1.0`. TS 7.0.2 (the native Go port, now `latest` on npm) ships no classic JS compiler API: its `main` export is only `lib/version.cjs`. So type-aware linting cannot run on TS 7 yet. [S12][S13]
4. **Vite 8, @vitejs/plugin-react 6, Vitest 5, @vitest/coverage-v8 5 and @testing-library/jest-dom 8 have to move in one stage.** plugin-react 6 peers `vite ^8`. Vitest 3.2 pins its own `vite ^5||^6||^7`, so it can't load a Vite 8 plugin. Vitest 5 needs Vite ≥ 6.4. jest-dom 8 peers `vitest >=5 <6`. (An intermediate Vite 7 + Vitest 4 step is possible but adds nothing.) [S3][S4][S5][S6]
5. **ESLint 10 needs eslint-plugin-react-hooks ≥ 7.1.0.** 7.0.x only peers up to ESLint 9. @eslint/js 10 peers `eslint ^10`. Upgrade the whole lint set together. [S10][S11]
6. **React Router 8 requires react ≥ 19.2.7**, so React 19 must come first (if the router survives pruning). [S16]

## Recommended stage order

Each stage is one PR that leaves `npm run build`, `npm run lint` and `npm run test:run` no worse than before.

| # | Stage | Packages | Why here |
|---|-------|----------|----------|
| 0 | Prereqs (already planned) | Lovable removal, npm-only, **prune**, move test tooling to `devDependencies` | Shrinks the surface. Every later stage touches fewer packages. |
| 1 | Node floor | `engines.node: ">=22.22.2"`, `.nvmrc` | Every later stage needs it. Local Node is 22.23.5, so this already holds. |
| 2 | React 19 | `react`, `react-dom` 19.3, `@types/react` / `@types/react-dom` 19.3, `@testing-library/react` 16.3.x (already compatible), add `@testing-library/dom` 10 explicitly | Independent of the toolchain. Unblocks react-router 8. Low effort. |
| 3 | Build + test toolchain | `vite` 8, `@vitejs/plugin-react` 6, `vitest` 5, `@vitest/coverage-v8` 5 (new; `test:coverage` currently has no provider installed), `jsdom` 31, `@testing-library/jest-dom` 8 (or drop it, see below) | These packages are peer-locked to each other (TL;DR 4). |
| 4 | Tailwind 4 (if kept) | `tailwindcss` 4, `@tailwindcss/vite` 4 (peers Vite ^8 from 4.2.2), `tailwind-merge` 3; delete `autoprefixer`, `postcss.config.js`, `tailwind.config.ts` | Best after Vite 8, so the first-party Vite plugin can replace PostCSS. tailwind-merge 3 supports Tailwind v4 only. [S7][S8] |
| 5 | Lint toolchain | `eslint` 10, `@eslint/js` 10, `typescript-eslint` 8.75, `eslint-plugin-react-hooks` 7.1+, `eslint-plugin-react-refresh` 0.5, `globals` 17 | Peer-locked set. Best done just before the "strict lint" work, because react-hooks 7 adds new React Compiler rules. |
| 6 | TypeScript 6.0 | `typescript` ~6.0.3, `@types/node` 22 | Last, so the TS 6 default changes (strict, `types: []`) land together with the planned `strict: true` work. Capped below 6.1 by typescript-eslint. |
| 7 | (only if kept) React Router 8 | `react-router` 8; uninstall `react-router-dom` | Needs stage 2. Better: prune it in stage 0. |

Stages 2, 4 and 6 are independent of each other, so they can be reordered or run in parallel if needed. The hard edges are: 1 → everything; 3 before 4 (for `@tailwindcss/vite`); 2 before 7.

## Per-package findings

### React 18 → 19 (+ @types, @testing-library)

- **Latest:** react / react-dom 19.3.1, @types/react 19.3.3, @types/react-dom 19.3.0, @testing-library/react 16.3.3 (peers react 18 or 19, and needs `@testing-library/dom ^10` as a peer, which is not in package.json today). [S15]
- **Breaking:** render errors are no longer re-thrown. Removed: `propTypes` / `defaultProps` on function components, string refs, legacy context, `ReactDOM.render` / `hydrate` / `unmountComponentAtNode`, and `react-dom/test-utils` `act` (use `React.act`). UMD builds are gone. TypeScript: the global `JSX` namespace is removed, `useRef` requires an argument, ref callbacks must not implicitly return a value, and `ReactElement` props default to `unknown`. [S1]
- **Codemods:** `npx codemod@latest react/19/migration-recipe` and `npx types-react-codemod@latest preset-19 ./src`. [S1]
- **Effort here:** low. Non-UI code uses none of the removed APIs: no `forwardRef`, `JSX.`, `propTypes`, `ReactDOM.render` or arg-less `useRef` outside `src/components/ui`. Tests import `act` from `@testing-library/react`, which is fine. Leftover shadcn components use `forwardRef`, which still works in 19 (it is not removed).

### Vite 5 → 8 and its React plugin

- **Latest:** vite 8.4.2, @vitejs/plugin-react 6.3.1 (peers `vite ^8.0.0`; Node `^20.19 || >=22.12`). [S3]
- **5→6:** `resolve.conditions` default changed, JSON stringify, Sass modern API default, postcss-load-config. [S2b]
- **6→7:** Node 18 dropped. Default `build.target` changes to `'baseline-widely-available'` (Chrome 107 / Safari 16). Sass legacy API removed. [S2a]
- **7→8:** Rolldown and Oxc replace esbuild and Rollup. `esbuild` and `optimizeDeps.esbuildOptions` options are deprecated (auto-converted). Oxc minifier and Lightning CSS minifier. Consistent CJS default-import interop (escape hatch: `legacy.inconsistentCjsInterop`). Format-sniffing resolution removed. `build.rollupOptions` renamed to `rolldownOptions`. Object-form `manualChunks` removed. Target is Chrome 111 / Safari 16.4. `rolldown-vite` can be used on Vite 7 as a gradual step. [S2]
- **plugin-react 5→6:** Babel removed (use `@rolldown/plugin-babel` if needed), react/react-dom no longer auto-added to `resolve.dedupe`, Node 20.19+. [S4]
- **Codemods:** none. **Effort here:** low. `vite.config.ts` is minimal: an alias plus the `test` block, no esbuild, Rollup or Babel options. Drop `@vitejs/plugin-react-swc`, which is unused (the config imports `@vitejs/plugin-react`). The `__dirname` alias in an ESM config should become `fileURLToPath(new URL('./src', import.meta.url))` or `import.meta.dirname` under strict TS.

### Vitest 3 → 5 (+ coverage provider)

- **Latest:** vitest 5.1.2 (peers `vite ^6.4||^7||^8`; Node `^22.12 || ^24 || >=26`), @vitest/coverage-v8 5.1.2 (exact-version peer on vitest). [S5]
- **3→4:** V8 coverage uses AST-based remapping (expect different numbers). `coverage.all` / `coverage.extensions` removed (set `coverage.include` explicitly). Default `exclude` shrinks to node_modules and .git. `workspace` becomes `projects`. Mock changes: `restoreAllMocks` only restores `spyOn` spies, `vi.fn()` name changes, `invocationCallOrder` starts at 1. vite-node replaced by the Module Runner. Pool rework. [S5b]
- **4→5:** `clearMocks` defaults to `true`. Hoisted `vi.mock` must be top-level. Unawaited async assertions fail the test. `toThrow("")` matches any message. Coverage `include` / `exclude` are matched relative to the root. Config is not looked up from parent dirs. Deprecated entrypoints removed (`vitest/coverage`, `vitest/environments`, …). Vitest UI requires a token URL. [S5]
- **Codemods:** none. The guide ships an agent "copy prompt". **Effort here:** low to medium. `useGameState.test.ts` uses a top-level `vi.mock('../engine', …)` with `vi.fn` implementations. That is fine under `clearMocks` (implementations are kept), but recheck any call-count assertions. Add `coverage: { provider: 'v8', include: ['src'] }` explicitly. `test:ui` needs `@vitest/ui`, which is not installed: decide whether to keep the script.

### @testing-library/jest-dom 6 → 8

- v8 peers `vitest >=5 <6` and `@testing-library/dom >=10 <11`, Node ≥ 22. The README says: "As of v8, this library supports vitest 5 or later… stay on v7 which supports up to vitest 4. Upgrade both together." Setup should import `@testing-library/jest-dom/vitest`. [S6]
- **Finding:** no test uses a jest-dom matcher; `setup.ts` only imports it. **It can be pruned instead of upgraded.**

### jsdom 26 → 31

- Latest 31.2.0. Engines over time: 27 → Node ≥ 20, 28 → `^20.19||^22.12||>=24`, 30/31 → `^22.22.2||^24.15||>=26`. 31 has an optional peer `@napi-rs/canvas`. [S14]
- The jsdom changelog could not be reached from the sandbox (GitHub HTML and API blocked, not shipped in the npm tarball), so per-major API breaks are **unverified**. Risk is low: jsdom is only the Vitest environment for `renderHook` tests. Verify by running the suite.

### Tailwind 3 → 4, and whether the demo still needs Tailwind / shadcn

- **Latest:** tailwindcss 4.3.5, @tailwindcss/vite 4.3.5 (Vite ^8 from 4.2.2), tailwind-merge 3.7.3 (v4 only; stay on 2.6 for v3). [S7][S8]
- **Breaking:** needs Safari 16.4+ / Chrome 111+ / Firefox 128+. `@tailwind` directives become `@import "tailwindcss"`. The PostCSS plugin moves to `@tailwindcss/postcss`, and `autoprefixer` / `postcss-import` are no longer needed. JS config becomes CSS-first (`@theme`; JS config only via `@config`). Renamed and removed utilities (`shadow-sm` → `shadow-xs`, `outline-none` → `outline-hidden`, `ring` default width 3px → 1px, and so on). Default border color changes to `currentColor`. `space-*` / `divide-*` selectors changed. Preflight changes (placeholder color, button cursor). [S7]
- **Codemod:** `npx @tailwindcss/upgrade`, which needs Node 20+ and should run on a fresh branch. [S7]
- **Does the demo still need it?** The game components (`src/components/*.tsx`, `src/pages`) have about 90 `className` usages built on Tailwind utilities and the shadcn CSS-variable theme in `index.css`. Of the shadcn kit, only `button` (cva + `@radix-ui/react-slot`) and `card` are imported by game code. `Toaster`, `Sonner` and `TooltipProvider` are mounted in `App.tsx` but never used. **Keeping Tailwind is cheapest** (the upgrade tool does most of it). Removing it means hand-rewriting the demo's styles. Shadcn can shrink to `button` + `card` (or two plain components). No game component uses `animate-*`, so `tailwindcss-animate` simply goes; there is no need to swap it for `tw-animate-css`. `@tailwindcss/typography` is installed but not in `tailwind.config.ts` plugins, so it is unused. Effort: low to medium (visual diff review).

### ESLint 9 → 10 + typescript-eslint + eslint-plugin-react-hooks 7

- **Latest:** eslint 10.17.0 (Node `^20.19||^22.13||>=24`), @eslint/js 10.0.1 (peers eslint ^10), typescript-eslint 8.75.0 (eslint `^8.57||^9||^10`), eslint-plugin-react-hooks 7.1.1 (adds ESLint 10 in 7.1.0), eslint-plugin-react-refresh 0.5.8 (eslint `^9||^10`; new `configs.vite()` preset), globals 17.15. [S9][S10][S11]
- **ESLint 10:** eslintrc fully removed (the repo already uses flat config). `eslint:recommended` adds `no-unassigned-vars`, `no-useless-assignment` and `preserve-caught-error`. Config lookup starts from each file's directory. JSX references are tracked, so `no-unused-vars` behaviour changes. `eslint-env` comments become errors. Codemod: `npx codemod @eslint/v9-to-v10`. [S9]
- **react-hooks 5 → 7:** flat `recommended` is the default. `recommended-latest-legacy` and `flat/recommended` are removed. **All React Compiler rules are on in `recommended`** (`set-state-in-effect`, refs, purity…), so expect new violations in hooks like `useGameState`. The current config spreads `reactHooks.configs.recommended.rules`; switch to `reactHooks.configs.flat.recommended` / `recommended`. [S10]
- **typescript-eslint:** no major. `tseslint.config()` still works; ESLint's own `defineConfig` (from `eslint/config`) is the documented style in plugin READMEs. [S11]
- Effort: low for the upgrade, medium for the new rule violations. Fold the violations into the planned strict-lint ticket.

### TypeScript 5 → latest (6 vs 7 / native)

- **npm `latest` is 7.0.2** (Go native port, July 2026). 6.0.3 is the last JS-based compiler. [S12]
- **Blocker:** typescript-eslint (latest and canary) peers `typescript <6.1.0`, and TS 7's package exports no compiler API (`"."` → `lib/version.cjs`; only `./unstable/*` APIs). **Target 6.0.x now.** Revisit TS 7 when typescript-eslint widens its range. Possible future split: `tsc` 7 for the CI type-check and TS 6 for lint. [S11][S12][S13]
- **TS 6 breaking changes / deprecations (removed in 7):** `strict` defaults to `true`. `types` defaults to `[]`, which is the most likely source of errors: this repo needs `"types": ["node"]` in `tsconfig.node.json`, and probably `vite/client` / `vitest/globals` in the app config, because `globals: true` is used. `module` defaults to esnext and `target` floats to es2025. `noUncheckedSideEffectImports` defaults to `true` (the CSS side-effect imports in `main.tsx` are covered by `vite/client` types). `rootDir` defaults to `.`. **`baseUrl` is deprecated**, and both `tsconfig.json` and `tsconfig.app.json` set it, so remove it (`paths` already works without it). Also deprecated: `moduleResolution node10/classic`, `target es5`, `esModuleInterop false`, `outFile`. `"ignoreDeprecations": "6.0"` silences them temporarily. Tool: experimental `ts5to6` (fixes `baseUrl` / `rootDir`). [S13]
- Effort: low for the bump itself. The strict-mode fallout belongs to the planned strict ticket.

### react-router 6 → 7 (→ 8)

- **Latest:** react-router 8.5.4 (peers react ≥ 19.2.7, Node ≥ 22.22). react-router-dom tops out at 7.18.7. **v8 deletes `react-router-dom`**: import from `react-router` / `react-router/dom`. [S16]
- **6→7:** `react-router-dom` collapses into `react-router` (v7 keeps `react-router-dom` as a re-export). `v7_*` future flags become defaults (`startTransition`, relative splat paths and so on). `defer` removed. Node 18+. [S17]
- **7→8:** adopt v8 future flags on latest 7.x first (mostly data/framework mode: middleware, Vite environment API). Declarative `<BrowserRouter><Routes>` usage is barely affected. [S16]
- **Effort here:** very low (two files: `App.tsx`, `NotFound.tsx`), but **recommended: prune**. A one-page demo with a 404 route does not need a router.

### zod 3 → 4

- **Pruned anyway.** Zero imports anywhere in `src`, including `src/components/ui`. For the record, v4 changes the error-customisation API (`message` becomes `error`; `errorMap`, `invalid_type_error` and `required_error` are dropped), the `ZodError` shape, `.email()` etc. move to top-level `z.email()`, `.strict()` / `.merge()` are deprecated, and `z.nativeEnum` is deprecated. There is only an unofficial codemod, `zod-v3-to-v4`. [S18]

### Other surviving packages (minor notes)

- `lucide-react` 0.462 → 1.91: all six icons used (`Heart`, `Diamond`, `Club`, `Spade`, `Undo`, `RotateCcw`) still exist in 1.91.0's type declarations. Peers React 19. [S15]
- `@radix-ui/react-slot` 1.5.3 and `class-variance-authority` 0.7.1 peer React 19, so there are no blockers. [S15]

## Pruned anyway (no upgrade research needed)

zod, @hookform/resolvers, react-hook-form, @tanstack/react-query, date-fns, react-day-picker, recharts, embla-carousel-react, cmdk, input-otp, vaul, next-themes, sonner, react-resizable-panels, all `@radix-ui/*` except `react-slot` (if `button` is kept), tailwindcss-animate, @tailwindcss/typography, autoprefixer (Tailwind 4), @vitejs/plugin-react-swc, lovable-tagger. Likely also react-router-dom and @testing-library/jest-dom (see above).

## Sources

- [S1] React 19 upgrade guide: https://raw.githubusercontent.com/reactjs/react.dev/main/src/content/blog/2024/04/25/react-19-upgrade-guide.md
- [S2] Vite migration from v7: https://raw.githubusercontent.com/vitejs/vite/main/docs/guide/migration.md. [S2a] from v6: …/vite/v7.0.0/docs/guide/migration.md. [S2b] from v5: …/vite/v6.0.0/docs/guide/migration.md
- [S3] npm registry: `npm view vite@8.4.2`, `npm view @vitejs/plugin-react@6.3.1 peerDependencies engines`
- [S4] @vitejs/plugin-react changelog: https://raw.githubusercontent.com/vitejs/vite-plugin-react/main/packages/plugin-react/CHANGELOG.md
- [S5] Vitest 5 migration: https://raw.githubusercontent.com/vitest-dev/vitest/main/docs/guide/migration/index.md. [S5b] Vitest 4 migration: …/vitest/v4.1.0/docs/guide/migration.md. Registry: `npm view vitest@3.2 dependencies.vite`, `npm view vitest@5.1.2 peerDependencies engines`
- [S6] @testing-library/jest-dom 8.0.0 package README and package.json (npm tarball); `npm view @testing-library/jest-dom@8 peerDependencies engines`
- [S7] Tailwind upgrade guide: https://raw.githubusercontent.com/tailwindlabs/tailwindcss.com/main/src/docs/upgrade-guide.mdx; `npm view @tailwindcss/vite peerDependencies`
- [S8] tailwind-merge 3.7.3 README (npm tarball)
- [S9] ESLint v10 migration: https://raw.githubusercontent.com/eslint/eslint/main/docs/src/use/migrate-to-10.0.0.md
- [S10] eslint-plugin-react-hooks changelog: https://raw.githubusercontent.com/facebook/react/main/packages/eslint-plugin-react-hooks/CHANGELOG.md; `npm view eslint-plugin-react-hooks@7 peerDependencies`
- [S11] typescript-eslint dependency-versions doc: https://raw.githubusercontent.com/typescript-eslint/typescript-eslint/main/docs/users/Dependency_Versions.mdx; `npm view typescript-eslint@8.75.0 peerDependencies` and `@canary`
- [S12] `npm view typescript dist-tags`, `npm view typescript@7.0.2 exports`
- [S13] TypeScript 6.0 release notes: https://raw.githubusercontent.com/microsoft/TypeScript-Website/v2/packages/documentation/copy/en/release-notes/TypeScript%206.0.md
- [S14] `npm view jsdom@<27..31>.0.0 engines`, `npm view jsdom@31 peerDependencies` (changelog not reachable)
- [S15] `npm view react-dom@19.3.1 / @testing-library/react@16.3.3 / lucide-react@1.91.0 / @radix-ui/react-slot@1.5.3 peerDependencies`; lucide-react 1.91.0 type declarations (npm tarball)
- [S16] React Router "Upgrading from v7": https://raw.githubusercontent.com/remix-run/react-router/main/docs/upgrading/v7.md; `npm view react-router@8.5.4 peerDependencies engines`
- [S17] react-router package changelog (7.0.0 entry): https://raw.githubusercontent.com/remix-run/react-router/main/packages/react-router/CHANGELOG.md
- [S18] Zod v4 changelog: https://raw.githubusercontent.com/colinhacks/zod/main/packages/docs/content/v4/changelog.mdx
- Repo usage: `grep` over `src/` (imports outside `src/components/ui`), `package.json`, `vite.config.ts`, `eslint.config.js`, `tsconfig*.json`, `tailwind.config.ts`.
