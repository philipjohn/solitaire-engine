import js from "@eslint/js";
import comments from "@eslint-community/eslint-plugin-eslint-comments/configs";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";

const engineFiles = ["src/engine/**/*.ts"];
const demoFiles = ["src/**/*.{ts,tsx}"];
const demoEntries = [
  "components",
  "hooks",
  "pages",
  "App",
  "main",
  "index\\.css",
];
const engineImportMessage =
  "The engine imports only its own modules: no packages, no React, no demo code.";
const browserOnlyGlobals = Object.keys(globals.browser).filter(
  (name) =>
    !(name in globals["shared-node-browser"]) && !(name in globals.es2021),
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
        { allow: ["eslint-disable-next-line", "eslint-disable-line"] },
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
    },
  },
  {
    // The engine has zero runtime dependencies and knows nothing of the demo.
    files: engineFiles,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              // Bare specifiers (every package, React included) and `@/`
              // paths outside the engine.
              regex: "^(?!\\.{1,2}/|@/engine/)",
              message: engineImportMessage,
            },
            {
              // Relative paths that climb into the demo.
              regex: `^(\\.\\./)+(${demoEntries.join("|")})(/|\\.|$)`,
              message: engineImportMessage,
            },
          ],
        },
      ],
      // TypeScript's DOM lib declares browser globals, so `no-undef` cannot
      // catch them. Ban the ones Node does not share.
      "no-restricted-globals": ["error", ...browserOnlyGlobals],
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
