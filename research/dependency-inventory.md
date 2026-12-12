# Dependency and UI component inventory

Research for issue #3 (map: #1). Investigated on 2026-12-12 at commit `77b1bff`.

## Question

The repo is a Klondike solitaire **engine**; its React UI is only a basic demo and e2e harness. Which packages in `package.json` and which `src/components/ui/*` files are actually needed? Which should be deleted, and which moved to `devDependencies`? What is the smallest dependency set for the demo? Is `lovable-tagger` or `bun.lockb` referenced anywhere?

## Answer

- **The engine has zero runtime dependencies.** Following imports from `src/engine/index.ts` reaches only `src/engine/**`, `src/types/**` and `src/utils/PriorityQueue.ts`. None of them import an npm package.
- **The demo needs 7 runtime packages:** `react`, `react-dom`, `lucide-react`, `class-variance-authority`, `@radix-ui/react-slot`, `clsx`, `tailwind-merge`. It needs 2 shadcn components: `button` and `card`. This assumes `App.tsx` is reduced to render `<Index />` directly. That works because the router, react-query, toasters and tooltip provider currently do nothing (see below).
- **Delete 45 packages (42 dependencies, 3 devDependencies) and 47 of the 49 `ui/*` files**, plus 7 other dead files and `bun.lockb`.
- **Move 5 packages to devDependencies:** `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@vitejs/plugin-react`. Also add the implicit peer `@testing-library/dom` there explicitly.
- **`lovable-tagger` is referenced nowhere** except `package.json` and `package-lock.json`. `vite.config.ts` does not import it. **`bun.lockb` is referenced nowhere.** No script, config or doc uses bun, and the README's bun-free instructions are Lovable boilerplate. Both can be deleted safely.

### Verified by experiment

I applied the full prune to a copy of the repo: deleted the packages and files, moved the test packages to dev, simplified `App.tsx`, removed `NotFound.tsx`, and set `tailwind.config.ts` `plugins: []`. Then I ran `npm install`:

| Check | Baseline | Pruned |
|---|---|---|
| Packages in `node_modules` (top level) | 521 installed | 367 installed |
| `dependencies` / `devDependencies` count | 54 / 17 | 7 / 20 |
| `vite build` | OK, JS 331 kB, CSS 62 kB | OK, JS 198 kB, CSS 16 kB |
| `vitest run` | 72/73 pass (`GameFlow` fails) | 72/73 pass (same failure) |
| `tsc -p tsconfig.app.json --noEmit` | clean | clean |
| `eslint .` | 29 problems (21 errors) | 14 problems (12 errors) |
| `npm audit` | 32 vulns (3 critical, 18 high) | 27 vulns (3 critical, 14 high) |

The remaining audit findings come from the build and test toolchain (vite 5, vitest, eslint, etc.). The staged major upgrades should address them.

## Method

Sources are the repo files themselves:

- I followed static `import` and `require` calls transitively from three entry sets:
  - the demo: `index.html` → `src/main.tsx`
  - the engine: `src/engine/index.ts`
  - the tests: `src/tests/**/*.ts` plus `vite.config.ts` → `setupFiles: src/tests/setup.ts`
- I resolved the `@/` alias to `src/`, as `vite.config.ts` and `tsconfig.json` do.
- I read the config files for plugin use: `vite.config.ts`, `tailwind.config.ts`, `postcss.config.js`, `eslint.config.js` and `components.json`.
- I used `git grep` to check references to `lovable`, `bun` and `swc`.
- The experiment above checks the result.

## Package inventory

Columns: **engine** = reached from `src/engine/index.ts`. **demo** = reached from `src/main.tsx`. **tests/build** = used only by tests or tooling. **unused** = imported by nothing reachable.

### `dependencies` (54)

| Package | Used by | Evidence | Recommendation |
|---|---|---|---|
| react | demo, tests | everywhere | keep |
| react-dom | demo, tests | `src/main.tsx`; peer of testing-library | keep |
| lucide-react | demo | `PlayingCard.tsx`, `FoundationPile.tsx`, `GameActions.tsx` icons | keep |
| class-variance-authority | demo | `ui/button.tsx` | keep |
| @radix-ui/react-slot | demo | `ui/button.tsx` (`asChild`) | keep |
| clsx | demo | `src/lib/utils.ts` (`cn`) | keep |
| tailwind-merge | demo | `src/lib/utils.ts` (`cn`) | keep |
| react-router-dom | demo (dead weight) | `App.tsx` has one real route `/` plus `NotFound`; no links or navigation | delete (render `<Index />` directly, delete `pages/NotFound.tsx`) |
| @tanstack/react-query | demo (dead weight) | `QueryClientProvider` in `App.tsx`; no `useQuery` or `useMutation` anywhere | delete |
| @radix-ui/react-toast | demo (dead weight) | `ui/toast.tsx` via `<Toaster />` in `App.tsx`; `toast()` is never called | delete |
| sonner | demo (dead weight) | `ui/sonner.tsx` via `<Sonner />` in `App.tsx`; never called | delete |
| next-themes | demo (dead weight) | only `ui/sonner.tsx` (`useTheme`); no `ThemeProvider` | delete |
| @radix-ui/react-tooltip | demo (dead weight) | `TooltipProvider` in `App.tsx`; no `<Tooltip>` used | delete |
| tailwindcss-animate | build (dead weight) | `tailwind.config.ts` plugin; its classes appear only in `ui/toast.tsx` and `ui/tooltip.tsx` (`animate-spin` in `Index.tsx` is core Tailwind) | delete, and remove it from `plugins` |
| vitest | tests | `vite.config.ts` (`vitest/config`), all tests | **move to devDependencies** |
| jsdom | tests | `vite.config.ts` `environment: 'jsdom'` | **move to devDependencies** |
| @testing-library/react | tests | `setup.ts`, hook tests (`renderHook`) | **move to devDependencies** |
| @testing-library/jest-dom | tests | `setup.ts` | **move to devDependencies** |
| @vitejs/plugin-react | build | `vite.config.ts` (the plugin actually used) | **move to devDependencies** |
| @hookform/resolvers | unused | not imported anywhere | delete |
| zod | unused | not imported anywhere | delete |
| date-fns | unused | not imported (only a peer of react-day-picker 8) | delete |
| react-hook-form | unused | only `ui/form.tsx` (unused) | delete |
| react-day-picker | unused | only `ui/calendar.tsx` (unused) | delete |
| embla-carousel-react | unused | only `ui/carousel.tsx` | delete |
| recharts | unused | only `ui/chart.tsx` | delete |
| cmdk | unused | only `ui/command.tsx` | delete |
| input-otp | unused | only `ui/input-otp.tsx` | delete |
| react-resizable-panels | unused | only `ui/resizable.tsx` | delete |
| vaul | unused | only `ui/drawer.tsx` | delete |
| @radix-ui/react-accordion | unused | only `ui/accordion.tsx` | delete |
| @radix-ui/react-alert-dialog | unused | only `ui/alert-dialog.tsx` | delete |
| @radix-ui/react-aspect-ratio | unused | only `ui/aspect-ratio.tsx` | delete |
| @radix-ui/react-avatar | unused | only `ui/avatar.tsx` | delete |
| @radix-ui/react-checkbox | unused | only `ui/checkbox.tsx` | delete |
| @radix-ui/react-collapsible | unused | only `ui/collapsible.tsx` | delete |
| @radix-ui/react-context-menu | unused | only `ui/context-menu.tsx` | delete |
| @radix-ui/react-dialog | unused | `ui/dialog.tsx`, `ui/command.tsx`, `ui/sheet.tsx` | delete |
| @radix-ui/react-dropdown-menu | unused | only `ui/dropdown-menu.tsx` | delete |
| @radix-ui/react-hover-card | unused | only `ui/hover-card.tsx` | delete |
| @radix-ui/react-label | unused | `ui/label.tsx`, `ui/form.tsx` | delete |
| @radix-ui/react-menubar | unused | only `ui/menubar.tsx` | delete |
| @radix-ui/react-navigation-menu | unused | only `ui/navigation-menu.tsx` | delete |
| @radix-ui/react-popover | unused | only `ui/popover.tsx` | delete |
| @radix-ui/react-progress | unused | only `ui/progress.tsx` | delete |
| @radix-ui/react-radio-group | unused | only `ui/radio-group.tsx` | delete |
| @radix-ui/react-scroll-area | unused | only `ui/scroll-area.tsx` | delete |
| @radix-ui/react-select | unused | only `ui/select.tsx` | delete |
| @radix-ui/react-separator | unused | only `ui/separator.tsx` | delete |
| @radix-ui/react-slider | unused | only `ui/slider.tsx` | delete |
| @radix-ui/react-switch | unused | only `ui/switch.tsx` | delete |
| @radix-ui/react-tabs | unused | only `ui/tabs.tsx` | delete |
| @radix-ui/react-toggle | unused | only `ui/toggle.tsx` | delete |
| @radix-ui/react-toggle-group | unused | only `ui/toggle-group.tsx` | delete |

The 6 "dead weight" demo packages (plus `tailwindcss-animate`) are reachable today, but only through providers or mount points that never do anything. Removing them takes a 5-line rewrite of `App.tsx`. If the e2e harness later needs routing (for example, a URL per seeded deal), add a router back then.

### `devDependencies` (17)

| Package | Used by | Evidence | Recommendation |
|---|---|---|---|
| vite | build | `dev`, `build`, `preview` scripts | keep |
| typescript | build | `tsc` / editor; type-check in CI (map decision) | keep |
| tailwindcss | build | `postcss.config.js`, `src/index.css` | keep |
| postcss | build | `postcss.config.js` | keep |
| autoprefixer | build | `postcss.config.js` | keep |
| eslint | build | `lint` script | keep |
| @eslint/js | build | `eslint.config.js` | keep |
| typescript-eslint | build | `eslint.config.js` | keep |
| eslint-plugin-react-hooks | build | `eslint.config.js` | keep |
| eslint-plugin-react-refresh | build | `eslint.config.js` | keep |
| globals | build | `eslint.config.js` | keep |
| @types/react | build | types | keep |
| @types/react-dom | build | types | keep |
| @types/node | build | `vite.config.ts` uses `path` / `__dirname` | keep |
| @vitejs/plugin-react-swc | unused | not imported; `vite.config.ts` uses `@vitejs/plugin-react` | delete |
| @tailwindcss/typography | unused | not in `tailwind.config.ts` plugins; no `prose` classes | delete |
| lovable-tagger | unused | referenced only in `package.json` / `package-lock.json`; not in `vite.config.ts` | delete (map decision: cut Lovable) |

Add `@testing-library/dom` (^10) as a devDependency. It is a required peer of `@testing-library/react` 16, and today npm installs it only implicitly as an auto-installed peer (`"peer": true` in `package-lock.json`).

## UI component inventory (`src/components/ui/*`, 49 files)

| File | Used by | Recommendation |
|---|---|---|
| button.tsx | demo (`GameActions.tsx`) | keep |
| card.tsx | demo (`AIAssistant.tsx`, `GameStats.tsx`) | keep |
| toast.tsx, toaster.tsx | demo mount only; nothing calls `toast()` | delete |
| use-toast.ts (ui) | unused (re-export of `hooks/use-toast`) | delete |
| sonner.tsx | demo mount only; never called | delete |
| tooltip.tsx | demo `TooltipProvider` only; no tooltips | delete |
| accordion, alert, alert-dialog, aspect-ratio, avatar, badge, breadcrumb, calendar, carousel, chart, checkbox, collapsible, command, context-menu, dialog, drawer, dropdown-menu, form, hover-card, input-otp, input, label, menubar, navigation-menu, pagination, popover, progress, radio-group, resizable, scroll-area, select, separator, sheet, sidebar, skeleton, slider, switch, table, tabs, textarea, toggle, toggle-group (42 files) | unused | delete |

Unused shadcn components also leave dead config behind. After pruning, these can go too:

- the `sidebar` colors and `accordion-*` keyframes in `tailwind.config.ts`
- the `--sidebar-*` CSS variables in `src/index.css`

`components.json` (shadcn CLI config) is not read by the build. Keep it only if components will be re-added with the CLI. Otherwise delete it.

## Other dead files (not asked, found while tracing)

| File | Status | Recommendation |
|---|---|---|
| `src/App.css` | imported nowhere (Vite template leftover) | delete |
| `src/components/HeuristicPanel.tsx` | imported nowhere | delete (or wire into demo; UI work out of scope) |
| `src/hooks/useDragAndDrop.ts` | imported nowhere | delete |
| `src/hooks/use-mobile.tsx` | only `ui/sidebar.tsx` | delete |
| `src/hooks/use-toast.ts` | only toast UI | delete |
| `src/pages/NotFound.tsx` | only via router | delete with router |
| `src/hooks/useStockPile.ts` | **tests only** (`useStockPile.test.ts`, `ThreeCardDraw.test.ts`); not used by the demo | decide: keep as tested logic or fold into the engine |
| `public/placeholder.svg` | referenced nowhere | delete |
| `bun.lockb` | referenced nowhere | delete (map decision: npm only) |

## Newly surfaced questions

1. `src/hooks/useStockPile.ts` and `src/hooks/useGameState.ts` contain game logic in React hooks. `useGameState` drives the demo, and both are covered by tests. Should that logic move into the engine (framework-free), so the engine API is the thing under test? This affects the gap analysis and the engine public-API decision.
2. Should the demo keep Tailwind and shadcn at all? With only `button` and `card`, both are about 30 lines and could be plain elements. That would also remove `class-variance-authority`, `@radix-ui/react-slot`, `clsx` and `tailwind-merge`, leaving `react`, `react-dom` and `lucide-react`. The Tailwind 3 → 4 major upgrade would then be optional rather than required.
3. `index.html` carries Lovable title, meta and OG tags (`lovable.dev` images, `@lovable_dev`). These belong in the Lovable-removal ticket.
