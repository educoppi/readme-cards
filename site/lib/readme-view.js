// Renders a whole project as GitHub would show it (used by the template gallery and the home page thumbnails).
import { markdownToHtml } from '../src/readme/markdown.mjs'
import { buildProject, fontsUsed, TARGETS } from '../src/readme/project.mjs'
import { CONFIG, loadFonts, sanitize } from './common.js'

const MIME = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }

/** Fills `el` (a .gh-md element) with the rendered README of `project`. Returns a function that frees the blob URLs. */
export async function renderProject(el, project, { mode = 'dark' } = {}) {
  const fonts = await loadFonts(fontsUsed(project))
  const build = buildProject(project, { fonts, siteUrl: CONFIG.siteUrl })
  const target = TARGETS[project.target] || TARGETS.profile
  const dir = target.readme.includes('/') ? target.readme.replace(/[^/]+$/, '') : ''
  const urls = []
  const map = new Map(build.files.map((f) => [f.path, f]))
  const resolve = (u) => {
    if (/^([a-z]+:|\/\/|#)/i.test(u)) return u
    const f = map.get(dir + u)
    if (!f) return u
    const url = URL.createObjectURL(new Blob([f.data], { type: MIME[f.path.split('.').pop()] || 'text/plain' }))
    urls.push(url)
    return url
  }
  el.innerHTML = sanitize(markdownToHtml(build.readme, { resolve }))
  for (const pic of el.querySelectorAll('picture')) {
    const img = pic.querySelector('img')
    const source = [...pic.querySelectorAll('source')].find((s) => (s.getAttribute('media') || '').includes(mode))
    if (img && source) img.src = source.getAttribute('srcset')
    pic.querySelectorAll('source').forEach((s) => s.remove())
  }
  for (const a of el.querySelectorAll('a')) a.removeAttribute('href')
  return () => urls.forEach((u) => URL.revokeObjectURL(u))
}
