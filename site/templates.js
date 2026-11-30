// Template gallery: free templates rendered live, plus the Pro pack (previews only until unlocked).
import { PREMIUM, TEMPLATES, templateById } from './src/readme/templates.mjs'
import { $, $$, initPage, track } from './lib/common.js'
import { isUnlocked, loadPremium, openUnlock } from './lib/premium.js'
import { mountThumbs, templateCard } from './lib/tpl-card.js'

initPage()
await loadPremium()

function paint() {
  const unlocked = isUnlocked()
  $('#grid').innerHTML = TEMPLATES.map((t) => templateCard(t)).join('')
  $('#pro-grid').innerHTML = PREMIUM.map((t) => templateCard(t, { premium: true, unlocked })).join('')
  $('#unlock').hidden = unlocked
  mountThumbs($('#grid'), (id) => templateById(id)?.build())
}
paint()

$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('[data-filter]')
  if (!b) return
  $$('#filters button').forEach((x) => x.classList.toggle('on', x === b))
  const f = b.dataset.filter
  if (f === 'pro') return $('#pro').scrollIntoView({ behavior: 'smooth' })
  for (const card of $$('#grid .tpl')) card.hidden = f !== 'all' && card.dataset.cat !== f
})

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-unlock], #unlock')) openUnlock(paint)
  const use = e.target.closest('[data-use]')
  if (use) track('template_pick', { id: use.dataset.use })
})
