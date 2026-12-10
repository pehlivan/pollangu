import { defineConfig } from "vitest/config";

/** Firestore güvenlik kuralı testleri: emülatör gerekir (`npm run test:kurallar`). */
export default defineConfig({
  test: { include: ["kurallar/**/*.test.ts"], testTimeout: 15000, hookTimeout: 30000, fileParallelism: false },
});
