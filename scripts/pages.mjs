// Shared by scripts/build-site.mjs and scripts/serve.mjs: puts the header/footer partials into every page and fixes
// relative links for pages in sub-folders (guides/...). Pages write {{root}} where they need the site root.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

export function loadPartials(siteDir) {
  const read = (name) => readFileSync(join(siteDir, 'partials', `${name}.html`), 'utf8')
  return { header: read('header'), footer: read('footer') }
}

/**
 * @param html     the page
 * @param depth    how many folders below the site root the page is (guides/x.html -> 1)
 * @param partials from loadPartials()
 */
export function processHtml(html, depth, partials) {
  const root = depth ? '../'.repeat(depth) : './'
  return html
    .replace(/<!--\s*@header\s*-->/g, partials.header)
    .replace(/<!--\s*@footer\s*-->/g, partials.footer)
    .replace(/\{\{root\}\}/g, root)
    .replace(/\{\{year\}\}/g, String(new Date().getFullYear()))
}
