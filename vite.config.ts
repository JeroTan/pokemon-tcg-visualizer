import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  base: "/pokemon-tcg-visualizer/",
  plugins: [react()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    rolldownOptions: {
      output: {
        // Vite 8's native equivalent of manualChunks. Match dependencies first so
        // React cannot be pulled into a deferred query/vendor group.
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /node_modules\/(react|react-dom|scheduler)\//,
              priority: 30,
            },
            {
              name: "vendor-storage",
              test: "node_modules/dexie/",
              priority: 20,
            },
            {
              name: "vendor-router",
              test: /node_modules\/react-router/,
              priority: 20,
            },
            {
              name: "vendor-query",
              test: /node_modules\/@tanstack\/(?!.*virtual)/,
              priority: 10,
            },
            {
              name: "vendor-virtual",
              test: /node_modules\/@tanstack\/.*virtual/,
              priority: 10,
            },
            {
              name: "vendor-styles",
              test: /node_modules\/(clsx|tailwind-merge|class-variance-authority)\//,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
