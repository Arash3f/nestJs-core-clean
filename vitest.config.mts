import { resolve } from "node:path"
import swc from "unplugin-swc"
import { defineConfig } from "vitest/config"

const root = import.meta.dirname

export default defineConfig({
  test: {
    globals: true,
    root: "./",
    environment: "node",
    include: ["tests/**/*.spec.ts", "src/**/*.spec.ts"],
    maxWorkers: 1,
    hookTimeout: 75_000,
    pool: "forks",
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["html", "lcov", "text-summary"],
      include: ["src/**/*.ts"],
      exclude: ["**/generated/**"],
      thresholds: { statements: 78, branches: 60, functions: 85, lines: 80 },
    },
  },
  plugins: [
    // Nest DI needs SWC decorator metadata; prefer `.swcrc` + ESM module override.
    swc.vite({
      module: { type: "es6" },
      swcrc: false,
      jsc: {
        parser: { syntax: "typescript", decorators: true },
        transform: {
          legacyDecorator: true,
          decoratorMetadata: true,
          useDefineForClassFields: false,
        },
      },
      tsconfigFile: "./tsconfig.json",
    }),
  ],
  resolve: {
    alias: {
      "@domain": resolve(root, "src/domain"),
      "@infrastructure": resolve(root, "src/infrastructure"),
      "@application": resolve(root, "src/application"),
      "@presentation": resolve(root, "src/presentation"),
      "@src": resolve(root, "src"),
      "@tests": resolve(root, "tests"),
      src: resolve(root, "src"),
    },
  },
})
