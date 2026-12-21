import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// Only use packaged copies when the API's original matches byte for byte.
function imageManifest() {
  const root = fileURLToPath(new URL('./public/assets/', import.meta.url));
  const images = {};
  for (const dir of ['b', 'c', 'img', 'p', 'v']) {
    let files;
    try { files = new Set(readdirSync(join(root, dir))); }
    catch { continue; }
    for (const file of files) {
      if (!/\.(webp|png|jpe?g)$/i.test(file)) continue;
      let hash;
      try { hash = createHash('sha256').update(readFileSync(join(root, dir, file))).digest('hex'); }
      catch { continue; }
      const path = '/assets/' + dir + '/';
      const small = file.replace(/-l\.webp$/, '-s.webp');
      images[hash] = { url: path + file };
      if (dir === 'p' && small !== file && files.has(small)) images[hash].thumb = path + small;
    }
  }
  return images;
}

export default defineConfig({
  define: { __BUNDLED_IMAGES__: JSON.stringify(imageManifest()) },
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
  },
});
