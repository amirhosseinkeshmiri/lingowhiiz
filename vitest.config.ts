import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const rootDirectory = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(rootDirectory, "src"),
      "server-only": path.resolve(rootDirectory, "src/test/server-only.ts"),
    },
  },
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/config/**/*.ts", "src/server/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/**/*.integration.test.ts"],
    },
    projects: [
      {
        resolve: {
          alias: {
            "@": path.resolve(rootDirectory, "src"),
            "server-only": path.resolve(
              rootDirectory,
              "src/test/server-only.ts",
            ),
          },
        },
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}", "prisma/**/*.test.ts"],
          exclude: ["src/**/*.integration.test.{ts,tsx}"],
          setupFiles: ["./src/test/setup.ts"],
        },
      },
      {
        resolve: {
          alias: {
            "@": path.resolve(rootDirectory, "src"),
            "server-only": path.resolve(
              rootDirectory,
              "src/test/server-only.ts",
            ),
          },
        },
        test: {
          name: "integration",
          environment: "node",
          include: ["src/**/*.integration.test.{ts,tsx}"],
          setupFiles: ["./src/test/setup.ts"],
        },
      },
    ],
  },
});
