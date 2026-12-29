// prepare.mjs — builds the plugin's Node half and browser client bundle.
// Runs on `pnpm prepare` (git install) and `pnpm build`.
//
// Structure mirrors official client plugins:
//   package.json   → declares main/exports/dsh.client manifest (root)
//   dist/index.js  → Node half (host entry, ESM, external deps resolved by Harness)
//   dist/client.js → Browser half (CJS self-contained, served as /plugins/<id>/client.js)
//   dist/cordis.patch.yml → bundle patch
// Note: dist/ intentionally has NO package.json — the root manifest is authoritative.
import { existsSync, mkdirSync, rmSync, copyFileSync, readdirSync, renameSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { resolveHarness } from './scripts/harness-resolve.mjs'

// Resolve tsdown from a Harness checkout (it is not a dependency of this
// package). The resolver checks $DSH_HARNESS, then ancestor and sibling
// directories of the cwd — no machine-specific paths. Fail loudly with guidance.
const root = dirname(fileURLToPath(import.meta.url))
const dist = resolve(root, 'dist')
const required = ['dist/index.js', 'dist/client.js', 'dist/cordis.patch.yml']
const found = resolveHarness()
if (found === null) {
  const missing = required.filter(file => !existsSync(resolve(root, file)))
  if (missing.length > 0) {
    console.error(
      `dsh-yizi-themes: cannot build or publish without a Harness checkout (missing ${missing.join(', ')}).\n` +
      'Set $DSH_HARNESS to the root of your DeepSeek Harness checkout (with dependencies installed),\n' +
      'or place this plugin next to / inside that checkout so node_modules/tsdown resolves automatically.',
    )
    process.exit(1)
  }
  console.warn(
    'dsh-yizi-themes: no Harness checkout with tsdown found; keeping the existing dist/ build.\n' +
    'Set $DSH_HARNESS to rebuild dist/ from source.',
  )
  process.exit(0)
}
const require = createRequire(import.meta.url)
const { build } = require(found.tsdown)

rmSync(dist, { recursive: true, force: true })
mkdirSync(dist, { recursive: true })

// Copy the patch file into dist so the installed package ships it alongside
// the bundle artifacts.
copyFileSync(resolve(root, 'cordis.patch.yml'), resolve(dist, 'cordis.patch.yml'))

// ── Node half (host) ──────────────────────────────────────────────────────
// ESM entry; dependency imports stay external (Harness resolves them).
await build({
  entry: resolve(root, 'src/index.ts'),
  outDir: resolve(dist),
  format: ['esm'],
  platform: 'node',
  target: 'es2024',
  dts: false,
  clean: false,
  silent: true,
})
for (const file of readdirSync(dist)) {
  if (file === 'index.mjs') {
    renameSync(resolve(dist, 'index.mjs'), resolve(dist, 'index.js'))
    break
  }
}

// ── Browser half (client) ─────────────────────────────────────────────────
// Must emit `client.js` wrapped in the loader registration handoff:
//   window.__ModuleLoader__.load({ id: 'dsh-yizi-themes', factory: (require) => { ... } })
// The client loader (dsh-client-modules) serves /plugins/dsh-yizi-themes/client.js
// and fails the bundle if it does not register via __ModuleLoader__.load.
await build({
  entry: { client: resolve(root, 'src/client/index.ts') },
  outDir: resolve(dist),
  format: 'cjs',
  platform: 'browser',
  target: 'es2024',
  dts: false,
  clean: false,
  silent: true,
  outputOptions: {
    entryFileNames: 'client.js',
    banner: 'window.__ModuleLoader__.load({ id: "dsh-yizi-themes", factory: (require) => {',
    footer: 'return module.exports; } });',
    intro: 'var module = { exports: {} }; var exports = module.exports;',
  },
  // External only the platform seed modules the loader's module table provides
  // (`@deepseek-ai/dsh-client-modules` → PLATFORM_MODULES: React, Cordis, the
  // client store, and the static UI libraries); everything else (our own code)
  // is inlined into the bundle. A specifier outside that table fails at
  // runtime with "missed the module table", so keep this list exact — type-only
  // imports (cordis, ui-slots, ui-theme, ui-settings) are erased and must NOT
  // appear here.
  external: [
    '@deepseek-ai/dsh-client-store',
    '@deepseek-ai/dsh-client-ui-primitives',
    'react',
    'react/jsx-runtime',
    'react-dom/client',
  ],
  noExternal: (id) => ([
    '@deepseek-ai/dsh-client-store',
    '@deepseek-ai/dsh-client-ui-primitives',
    'react',
    'react/jsx-runtime',
    'react-dom/client',
  ].includes(id) ? undefined : true),
})
for (const file of readdirSync(dist)) {
  if (file === 'client.cjs') {
    renameSync(resolve(dist, 'client.cjs'), resolve(dist, 'client.js'))
    break
  }
}

console.log('dsh-yizi-themes: built dist/index.js + dist/client.js + dist/cordis.patch.yml')
