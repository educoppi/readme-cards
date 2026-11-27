#!/usr/bin/env node
// Builds the static editor site into _site/ (used by .github/workflows/pages.yml).
// The site imports the same src/render.mjs the Action uses, so the preview matches the real card.
//
// Cache busting: GitHub Pages lets browsers keep files for 10 minutes, so right after a deploy a visitor could get
// the new index.html with the old scripts. Every script, stylesheet and module import gets ?v=<hash of the build>,
// so a new index.html always loads the files of its own build.
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(import.meta.url), '..', '..')
const out = join(root, '_site')
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
cpSync(join(root, 'site'), out, { recursive: true })
for (const dir of ['src', 'fonts']) cpSync(join(root, dir), join(out, dir), { recursive: true })

const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })
const hash = createHash('sha256')
for (const file of files(out).sort()) hash.update(readFileSync(file))
const v = hash.digest('hex').slice(0, 10)

function rewrite(file, replacements) {
  const path = join(out, file)
  let text = readFileSync(path, 'utf8')
  for (const [pattern, replacement] of replacements) {
    const next = text.replace(pattern, replacement)
    if (next === text) throw new Error(`build-site: nothing to version in ${file} for ${pattern}`)
    text = next
  }
  writeFileSync(path, text)
}

rewrite('index.html', [
  [/href="style\.css"/, `href="style.css?v=${v}"`],
  [/src="app\.js"/, `src="app.js?v=${v}"`],
])
rewrite('app.js', [
  [/from '\.\/([\w-]+\.js)'/g, `from './$1?v=${v}'`], // i18n.js, landing.js, ...
  [/src\/render\.mjs`/, `src/render.mjs?v=${v}\``],
  [/src\/themes\.mjs`/, `src/themes.mjs?v=${v}\``],
  [/fonts\/\$\{FONTS\[key\]\.file\}`/, `fonts/\${FONTS[key].file}?v=${v}\``],
])
// relative imports between the shared modules (render.mjs -> scenes.mjs, themes.mjs, ...)
for (const file of readdirSync(join(out, 'src')).filter((f) => f.endsWith('.mjs'))) {
  const path = join(out, 'src', file)
  const text = readFileSync(path, 'utf8').replace(/from '(\.\/[\w-]+\.mjs)'/g, `from '$1?v=${v}'`)
  writeFileSync(path, text)
}

console.log(`site built in ${out} (version ${v})`)
