# Contributing

## Checks

`npm run check` runs the static checks that the pre-push hook and CI enforce. The unit tests run separately (see [Tests](#tests)).

- `prettier --check .` — formatting, with Prettier's default config. Run `npm run format` to fix it.
- `tsc -b` — type-checks every tsconfig (app, node and tests) with `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride` and `noFallthroughCasesInSwitch`. Also available on its own as `npm run typecheck`.
- `eslint . --max-warnings 0` — type-aware linting with typescript-eslint `strictTypeChecked` and `stylisticTypeChecked`. Also available on its own as `npm run lint`.

## Lint rules

- Every rule is an error. Nothing is baselined.
- The demo (`src/` outside `src/engine/`) also gets the react-hooks `recommended` rules and `react-refresh/only-export-components`.
- The engine (`src/engine/`) imports only its own modules: no packages, no React, no demo code. Every browser global, such as `window`, `document`, `fetch`, `localStorage`, `setTimeout` and `console`, is banned there: a library must not log. So are dynamic `import()`s, since the import rule can't check them.
- The demo imports the engine only through its entry point, `@/engine`.
- Tests may use non-null assertions (`!`). Nothing else may.
- A rule may be switched off only for one line, with `// eslint-disable-next-line <rule> -- <reason>`. File-wide and block disables are errors, a disable without a reason is an error, and so is a disable that no longer suppresses anything.

CI runs the same command in its `check` job.

## Tests

`npm run test:run` runs the Vitest unit tests in `tests/engine/` once. `npm run test:coverage` runs them with v8 coverage of the engine (`src/engine/`) only, and fails below 90% of lines, functions and statements or 85% of branches. CI runs it in its `test` job, writes the coverage table to the job summary and uploads the HTML report as the `coverage-report` artifact. Locally the report is in `coverage/`.

## The pre-push hook

`npm ci` (or `npm install`) installs a `pre-push` Git hook with [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks). It runs `npm run check` and then `npm run test:run` (without coverage) before every push, so problems show up locally instead of after a CI round trip. If the hook isn't installed, run `npx simple-git-hooks`.

To push without running it, for example a work-in-progress branch, use `git push --no-verify`. CI still runs the checks.

## Test integrity

An assertion is never weakened or deleted to make a test pass unless the change cites the decision or issue that justifies it. This covers loosening an expected value, removing or skipping a test, and wrapping an assertion in a condition that lets it pass silently.
