import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** Firestore güvenlik kuralı testleri: emülatör gerekir (`npm run test:kurallar`). */
export default defineConfig({
  // Kural testleri src/lib'deki kayıt yardımcılarını da yükler; "@" takma adı ana yapılandırmayla aynı.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["kurallar/**/*.test.ts"], testTimeout: 15000, hookTimeout: 30000, fileParallelism: false },
});
