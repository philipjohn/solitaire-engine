# Contributing

## Checks

`npm run check` runs the checks that the pre-push hook and CI enforce today. Unit tests are not part of it yet.

- `prettier --check .` — formatting, with Prettier's default config. Run `npm run format` to fix it.
- `tsc -b` — type-checks every tsconfig (app, node and tests) with `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride` and `noFallthroughCasesInSwitch`. Also available on its own as `npm run typecheck`.
- `eslint . --max-warnings 0` — type-aware linting with typescript-eslint `strictTypeChecked` and `stylisticTypeChecked`. Also available on its own as `npm run lint`.

## Lint rules

- Every rule is an error. Nothing is baselined.
- The demo (`src/` outside `src/engine/`) also gets the react-hooks `recommended` rules and `react-refresh/only-export-components`.
- The engine (`src/engine/`) imports only its own modules: no packages, no React, no demo code. Browser globals such as `window`, `document`, `fetch` and `localStorage` are banned there; only `console`, `setTimeout` and `clearTimeout` are allowed. So are dynamic `import()`s, since the import rule can't check them.
- Tests may use non-null assertions (`!`). Nothing else may.
- A rule may be switched off only for one line, with `// eslint-disable-next-line <rule> -- <reason>`. File-wide and block disables are errors, a disable without a reason is an error, and so is a disable that no longer suppresses anything.

CI runs the same command in its `check` job.

## The pre-push hook

`npm ci` (or `npm install`) installs a `pre-push` Git hook with [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks). It runs `npm run check` before every push, so problems show up locally instead of after a CI round trip. If the hook isn't installed, run `npx simple-git-hooks`.

To push without running it, for example a work-in-progress branch, use `git push --no-verify`. CI still runs the checks.

## Test integrity

An assertion is never weakened or deleted to make a test pass unless the change cites the decision or issue that justifies it. This covers loosening an expected value, removing or skipping a test, and wrapping an assertion in a condition that lets it pass silently.
