import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: der fertige Bau läuft auch aus einem Unterordner.
  base: './',
  test: { include: ['tests/**/*.test.ts'], environment: 'node', /** Ganze Partien dauern auf langsamen Rechnern länger als die üblichen 5 Sekunden. */ testTimeout: 60_000, hookTimeout: 60_000 },
});
