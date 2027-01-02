import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  // Relative Pfade: der fertige Bau läuft auch aus einem Unterordner.
  base: './',
  // Das Gefecht wird erst nachgeladen, wenn es beginnt. Für die eine Seite zum Doppelklicken (`npm run datei`) muss alles in ein Programm.
  build: mode === 'datei' ? { rolldownOptions: { output: { codeSplitting: false } } } : {},
  test: { include: ['tests/**/*.test.ts'], environment: 'node', /** Ganze Partien dauern auf langsamen Rechnern länger als die üblichen 5 Sekunden. */ testTimeout: 60_000, hookTimeout: 60_000 },
}));
