#!/usr/bin/env node
// Builds the static site into _site/ (used by .github/workflows/pages.yml).
// The pages import the same src/ modules the Action uses, so every preview matches the real files.
//
// - Header and footer partials go into every page (scripts/pages.mjs).
// - Cache busting: GitHub Pages lets browsers keep files for 10 minutes, so right after a deploy a visitor could get
//   a new page with old scripts. Every local script, stylesheet and module import gets ?v=<hash of the build>.
// - robots.txt, sitemap.xml and (when AdSense is configured) ads.txt are written from site/config.js.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { loadPartials, processHtml } from './pages.mjs'

const root = resolve(fileURLToPath(import.meta.url), '..', '..')
const site = join(root, 'site')
const out = join(root, '_site')
const { CONFIG } = await import(pathToFileURL(join(site, 'config.js')).href)

// Plain recursive copy/remove: fs.cpSync and fs.rmSync crash or fail silently in Node 24 on Windows when the path has
// non-ASCII characters (e.g. a folder named "Programações").
function removeDir(dir) {
  if (!existsSync(dir)) return
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) removeDir(path)
    else unlinkSync(path)
  }
  rmdirSync(dir)
}
function copyDir(from, to, skip = []) {
  mkdirSync(to, { recursive: true })
  for (const name of readdirSync(from)) {
    if (skip.includes(name)) continue
    const src = join(from, name)
    if (statSync(src).isDirectory()) copyDir(src, join(to, name))
    else copyFileSync(src, join(to, name))
  }
}

removeDir(out)
copyDir(site, out, ['partials'])
for (const dir of ['src', 'fonts']) copyDir(join(root, dir), join(out, dir))

const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? files(path) : [path]
  })

// pages first (the hash must cover the final HTML)
const partials = loadPartials(site)
const pages = files(out).filter((f) => f.endsWith('.html'))
for (const page of pages) {
  const depth = relative(out, page).split(sep).length - 1
  writeFileSync(page, processHtml(readFileSync(page, 'utf8'), depth, partials))
}

const hash = createHash('sha256')
for (const file of files(out).sort()) hash.update(readFileSync(file))
const v = hash.digest('hex').slice(0, 10)

const LOCAL = String.raw`(?!https?:|\/\/|data:)((?:\.{1,2}\/)*[\w./-]+\.(?:css|js|mjs))`
for (const page of pages) {
  const text = readFileSync(page, 'utf8').replace(new RegExp(`(href|src)="${LOCAL}"`, 'g'), `$1="$2?v=${v}"`)
  writeFileSync(page, text)
}
for (const file of files(out).filter((f) => /\.(m?js)$/.test(f) && !f.includes(`${sep}fonts${sep}`))) {
  let text = readFileSync(file, 'utf8')
  // relative module paths: import ... from './x.js', import('../src/y.mjs'), new URL('../src/z.mjs', ...)
  text = text.replace(/(['"`])(\.{1,2}\/[\w./-]+\.m?js)\1/g, `$1$2?v=${v}$1`)
  // the Card studio builds its module URLs from a base folder
  text = text.replace(/src\/(render|themes)\.mjs`/g, `src/$1.mjs?v=${v}\``)
  text = text.replace(/fonts\/\$\{FONTS\[key\]\.file\}`/g, `fonts/\${FONTS[key].file}?v=${v}\``)
  writeFileSync(file, text)
}

// SEO and ads files
const siteUrl = (CONFIG.siteUrl || '').replace(/\/?$/, '/')
const urls = pages
  .map((p) => relative(out, p).split(sep).join('/'))
  .filter((p) => !/^(404|editor)\.html$/.test(p))
  .map((p) => (p === 'index.html' ? '' : p.replace(/(^|\/)index\.html$/, '$1')))
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}sitemap.xml\n` : ''}`)
if (siteUrl) {
  writeFileSync(
    join(out, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${siteUrl}${u}</loc></url>`).join('\n')}\n</urlset>\n`,
  )
}
const pub = /^ca-pub-(\d+)$/.exec(CONFIG.adsense?.client || '')
if (pub) writeFileSync(join(out, 'ads.txt'), `google.com, pub-${pub[1]}, DIRECT, f08c47fec0942fa0\n`)

console.log(`site built in ${out} (version ${v}, ${pages.length} pages)`)
