# Contributing

## Checks

`npm run check` runs the checks that the pre-push hook and CI enforce today. Linting and unit tests are not part of it yet.

- `prettier --check .` — formatting, with Prettier's default config. Run `npm run format` to fix it.
- `tsc -b` — type-checks every tsconfig (app, node and tests). Also available on its own as `npm run typecheck`.

CI runs the same command in its `check` job.

## The pre-push hook

`npm ci` (or `npm install`) installs a `pre-push` Git hook with [simple-git-hooks](https://github.com/toplenboren/simple-git-hooks). It runs `npm run check` before every push, so problems show up locally instead of after a CI round trip. If the hook isn't installed, run `npx simple-git-hooks`.

To push without running it, for example a work-in-progress branch, use `git push --no-verify`. CI still runs the checks.

## Test integrity

An assertion is never weakened or deleted to make a test pass unless the change cites the decision or issue that justifies it. This covers loosening an expected value, removing or skipping a test, and wrapping an assertion in a condition that lets it pass silently.
