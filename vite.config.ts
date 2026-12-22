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
    coverage: {
      provider: "v8",
      // Vitest 4 removed `coverage.all`: `include` now decides which
      // files are reported, untested ones included. No thresholds yet;
      // the gate is turned on in #32.
      include: ["src/engine/**/*.ts"],
    },
  },
});
