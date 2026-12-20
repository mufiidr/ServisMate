import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Alias "@/" sama dengan tsconfig, agar route handler bisa diuji langsung.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
});
