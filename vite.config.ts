import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative Pfade: der fertige Bau läuft auch aus einem Unterordner.
  base: './',
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
