import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { initWasm, Resvg } from '@resvg/resvg-wasm'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
let renderer

// Run after Vite has emitted both the hashed bundles and the public assets.
export async function emitOffline(dir, base) {
  renderer ??= initWasm(readFile(new URL(import.meta.resolve('@resvg/resvg-wasm/index_bg.wasm'))))
  await renderer
  const svg = await readFile(join(dir, 'bloom.svg'), 'utf8')
  for (const size of [192, 512]) {
    const icon = new Resvg(size === 512 ? svg.replace('0 0 64 64', '-12 -12 88 88') : svg, {
      fitTo: { mode: 'width', value: size },
      background: '#37826d',
    })
    const image = icon.render()
    await writeFile(join(dir, 'bloom-' + size + '.png'), image.asPng())
    image.free()
    icon.free()
  }

  const files = [
    'index.html',
    'manifest.webmanifest',
    'bloom.svg',
    'bloom-192.png',
    'bloom-512.png',
    'sound/petals.mp3',
    'sound/gardenloop.mp3',
    ...(await readdir(join(dir, 'assets')))
      .filter((f) => /\.(js|css)$/.test(f))
      .sort()
      .map((f) => 'assets/' + f),
  ]
  const entries = []
  for (const file of files) entries.push([base + file, hash(await readFile(join(dir, file)))])
  const worker = await readFile('src/worker.js', 'utf8')
  // A worker-only change also needs an independent staging cache.
  const config = JSON.stringify({ base, entries })
  const version = hash(config + worker)
  await writeFile(
    join(dir, 'sw.js'),
    `const VERSION = '${version}'\nconst { base, entries } = ${config}\n${worker}`,
  )
}
