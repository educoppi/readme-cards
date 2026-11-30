// Template cards with a live, scaled-down render of the README (lazy: rendered when scrolled into view).
import { CATEGORIES } from '../src/readme/templates.mjs'
import { esc } from './common.js'
import { renderProject } from './readme-view.js'

export function templateCard(t, { premium = false, unlocked = false } = {}) {
  const thumb = premium
    ? `<img src="premium/${esc(t.id)}.svg" alt="${esc(t.name)} preview" loading="lazy">`
    : `<div class="mini"><article class="gh-md" data-thumb="${esc(t.id)}"></article></div><div class="fade"></div>`
  const action = premium && !unlocked
    ? `<button type="button" class="btn-primary small-primary" data-unlock="${esc(t.id)}">Unlock with Pro</button>`
    : `<a class="btn-primary small-primary" href="editor.html#template=${encodeURIComponent(t.id)}" data-use="${esc(t.id)}">Use this template</a>`
  return `<article class="tpl" data-cat="${esc(t.category)}${premium ? ' pro' : ''}">
    <div class="thumb">${thumb}${premium ? '<span class="pill pro lock">✦ Pro</span>' : ''}</div>
    <div class="body">
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.desc)}</p>
      <div class="tags"><span class="pill">${esc(CATEGORIES[t.category] || t.category)}</span>${(t.tags || []).slice(0, 2).map((x) => `<span class="pill">${esc(x)}</span>`).join('')}</div>
      <div class="actions">${action}</div>
    </div>
  </article>`
}

/** Renders every [data-thumb] inside `root` when it becomes visible. `get(id)` returns the project. */
export function mountThumbs(root, get) {
  const scale = (el) => {
    const box = el.closest('.mini')
    el.style.width = '900px'
    el.style.transformOrigin = 'top left'
    el.style.transform = `scale(${(box.clientWidth - 28) / 900})`
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        io.unobserve(e.target)
        const project = get(e.target.dataset.thumb)
        if (!project) continue
        e.target.style.padding = '0'
        e.target.style.background = 'transparent'
        renderProject(e.target, project).then(() => scale(e.target))
      }
    },
    { rootMargin: '200px' },
  )
  for (const el of root.querySelectorAll('[data-thumb]')) io.observe(el)
  new ResizeObserver(() => root.querySelectorAll('[data-thumb]').forEach(scale)).observe(root)
}
