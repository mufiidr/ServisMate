import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Terpisah dari `npm test` karena memanggil Gemini asli: npx vitest run --config docs/uji-struk/vitest.config.mts
export default defineConfig({
  root: fileURLToPath(new URL("../..", import.meta.url)),
  resolve: { alias: { "@": fileURLToPath(new URL("../..", import.meta.url)) } },
  test: { include: ["docs/uji-struk/uji.ts"], testTimeout: 1_500_000 },
});
