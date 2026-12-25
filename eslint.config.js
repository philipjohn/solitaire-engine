import js from "@eslint/js";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";

const engineFiles = ["src/engine/**/*.{ts,tsx}"];
const demoFiles = ["src/**/*.{ts,tsx}"];
const engineImportMessage =
  "The engine imports only its own modules: no packages, no React, no demo code.";

// Every browser global the language itself doesn't define, `console`
// included: a library must not log. `globalThis` and `self` would reach the
// rest.
const engineBannedGlobals = [
  ...Object.keys(globals.browser).filter((name) => !(name in globals.es2021)),
  "globalThis",
];

// `no-restricted-imports` doesn't resolve paths, so a relative import's reach
// depends on how deep the importing file sits. One block per depth: a file
// `depth` folders below `src/engine/` may climb at most `depth` levels.
const engineMaxDepth = 6;
/** @type {import("eslint").Linter.Config[]} */
const engineImportBlocks = Array.from(
  { length: engineMaxDepth + 1 },
  (_, depth) => ({
    files: [`src/engine/${"*/".repeat(depth)}*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              // Bare specifiers (every package, React included), absolute
              // paths and `@/` paths outside the engine.
              regex: "^(?!\\.{1,2}/|@/engine/)",
              message: engineImportMessage,
            },
            {
              // Paths that aren't normalised, such as `.././../b` or
              // `../a/../../b`, would hide how far they really climb.
              regex: "./\\.(?:/|$)",
              message: engineImportMessage,
            },
            {
              regex: "(?:^|/)(?!\\.\\.(?:/|$))[^/]+/\\.\\.(?:/|$)",
              message: engineImportMessage,
            },
            {
              // Climbing out of `src/engine/`.
              regex: `^(?:\\./)?(?:\\.\\./){${String(depth + 1)}}`,
              message: engineImportMessage,
            },
          ],
        },
      ],
    },
  }),
);

export default defineConfig(
  globalIgnores(["dist", "coverage"]),
  {
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
  },
  {
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      comments.recommended,
    ],
    files: ["**/*.{js,ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Inline disables only, one line at a time, each with a reason after
      // `--`. Unused ones are reported by `reportUnusedDisableDirectives`.
      "@eslint-community/eslint-comments/require-description": "error",
      "@eslint-community/eslint-comments/no-use": [
        "error",
        { allow: ["eslint-disable-next-line"] },
      ],
    },
  },
  {
    files: ["*.{js,ts}"],
    languageOptions: { globals: globals.node },
  },
  {
    files: demoFiles,
    ignores: engineFiles,
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { "react-refresh": reactRefresh },
    rules: {
      // The preset leaves some rules as warnings; every rule is an error here.
      ...Object.fromEntries(
        Object.keys(reactHooks.configs.flat.recommended.rules).map((rule) => [
          rule,
          "error",
        ]),
      ),
      "react-refresh/only-export-components": [
        "error",
        { allowConstantExport: true },
      ],
      // The demo is a consumer: it sees only the engine's public API.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/engine/*", "**/engine/*"],
              message: "Import the engine from its entry point, @/engine.",
            },
          ],
        },
      ],
    },
  },
  // The engine has zero runtime dependencies and knows nothing of the demo.
  ...engineImportBlocks,
  {
    files: engineFiles,
    rules: {
      // TypeScript's DOM lib declares browser globals, so `no-undef` cannot
      // catch them.
      "no-restricted-globals": ["error", ...engineBannedGlobals],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportExpression",
          message: `${engineImportMessage} Dynamic imports aren't checked, so none are allowed.`,
        },
      ],
    },
  },
  {
    files: ["tests/**/*.ts"],
    languageOptions: { globals: globals.node },
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  eslintConfigPrettier,
);
