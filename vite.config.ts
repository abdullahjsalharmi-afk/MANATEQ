import fs from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { defineConfig } from 'vitest/config';

/**
 * The browser icon. When the data pack carries the company's logo (see scripts/build-data.mjs), the built page
 * shows the company's emblem; otherwise the prototype's own icon in index.html stays. The artwork is not part
 * of the published source, so it is put in at build time and never written into a tracked file.
 */
function brandIcon(): Plugin {
  return {
    name: 'brand-icon',
    transformIndexHtml(html) {
      const file = fileURLToPath(new URL('./src/data/generated/brand.json', import.meta.url));
      if (!fs.existsSync(file)) return html;
      const icon: unknown = (JSON.parse(fs.readFileSync(file, 'utf8')) as { favicon?: unknown }).favicon;
      if (typeof icon !== 'string' || !icon.startsWith('data:image/')) return html;
      return html.replace(/(<link rel="icon" href=")[^"]*(")/, (_all, open: string, close: string) => open + icon + close);
    },
  };
}

// Two builds from one codebase:
//   npm run build         → dist/     multi-file PWA for any static host
//   npm run build:single  → preview/  one self-contained HTML file (opens from a phone, an email or a file share)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: [react(), brandIcon(), ...(single ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    publicDir: single ? false : 'public',
    build: single
      ? { outDir: 'preview', emptyOutDir: true, assetsInlineLimit: 100_000_000, cssCodeSplit: false, chunkSizeWarningLimit: 10_000 }
      : { outDir: 'dist', emptyOutDir: true },
    define: { __SINGLE_FILE__: JSON.stringify(single) },
    test: {
      environment: 'happy-dom',
      include: ['src/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
    },
  };
});
