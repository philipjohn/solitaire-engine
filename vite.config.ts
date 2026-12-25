import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/engine/**/*.test.ts"],
    // Tests are measured in iterations, never time (#8), and the property
    // tests run about three times slower under coverage than the default
    // 5s allows. The timeout only catches a hang.
    testTimeout: 30_000,
    coverage: {
      provider: "v8",
      // Vitest 4 removed `coverage.all`: `include` now decides which
      // files are reported, untested ones included.
      include: ["src/engine/**/*.ts"],
      // The gate decided in #8.
      thresholds: { lines: 90, functions: 90, statements: 90, branches: 85 },
      // The table is also written to a file for CI's job summary.
      reporter: ["text", ["text", { file: "coverage.txt" }], "html"],
    },
  },
});
