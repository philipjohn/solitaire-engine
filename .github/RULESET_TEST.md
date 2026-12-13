# Ruleset test (issue #17) — DO NOT MERGE

This branch deliberately breaks `npm run build` (see `src/main.tsx`) to check
that the `main` ruleset blocks merging while `build` fails.

CodeQL is required through the ruleset's "Require code scanning results" rule.
