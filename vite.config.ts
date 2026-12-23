import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: './',
  // Тот же CREDITS.md, что лежит в корне проекта, попадает и в собранный сайт.
  plugins: [
    {
      name: 'studio-sveta-copy-credits',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'CREDITS.md',
          source: readFileSync(resolve(rootDir, 'CREDITS.md'), 'utf8'),
        });
      },
    },
  ],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    // Three.js вместе с PBR-окружением и LTC-таблицами площадных источников
    // лежит одним бандлом ~1 МБ: предупреждение поднято выше фактического размера.
    chunkSizeWarningLimit: 1100,
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
