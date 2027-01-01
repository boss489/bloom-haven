import { defineConfig } from 'vite'
import { emitOffline } from './scripts/pwa.mjs'

const base = '/bloom-haven/'
export default defineConfig({
  base,
  build: { target: 'es2022' },
  plugins: [
    {
      name: 'bloom-offline',
      apply: 'build',
      transformIndexHtml() {
        return [
          { tag: 'link', attrs: { rel: 'manifest', href: base + 'manifest.webmanifest' } },
          { tag: 'link', attrs: { rel: 'apple-touch-icon', href: base + 'bloom-192.png' } },
        ]
      },
      async writeBundle({ dir }) {
        await emitOffline(dir, base)
      },
    },
  ],
})
