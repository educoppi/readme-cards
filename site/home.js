// Home page: the style carousel (rendered live with the Action's own code), featured templates and the Pro teaser.
import * as render from './src/render.mjs'
import { EFFECTS, SCENES } from './src/scenes.mjs'
import { FONTS, THEMES } from './src/themes.mjs'
import { PREMIUM, templateById } from './src/readme/templates.mjs'
import { TEXTS } from './i18n.js'
import { createLanding } from './landing.js'
import { $, fontBase64, initPage, track, validUser } from './lib/common.js'
import { mountThumbs, templateCard } from './lib/tpl-card.js'

initPage()

const t = (key, vars = {}) => (TEXTS.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
createLanding({
  shared: { ...render, THEMES, FONTS, SCENES, EFFECTS },
  fontCss: async (key, weight) => render.fontFace(await fontBase64(key), 'woff2', weight),
  t,
  lang: () => 'en',
  onUse: (preset) => {
    track('preset', { id: preset.id })
    location.href = `editor.html#preset=${encodeURIComponent(preset.id)}`
  },
})

const featured = ['neon-portfolio', 'medieval', 'gamer'].map(templateById)
const grid = $('#home-templates')
grid.innerHTML = featured.map((tpl) => templateCard(tpl)).join('')
mountThumbs(grid, (id) => templateById(id)?.build())

$('#pro-previews').innerHTML = PREMIUM.slice(0, 2)
  .map((p) => `<a href="templates.html#pro"><img src="premium/${p.id}.svg" alt="${p.name} (Pro) preview" loading="lazy"></a>`)
  .join('')

$('#rate-form').addEventListener('submit', (e) => {
  e.preventDefault()
  const user = $('#rate-user').value.trim().replace(/^@/, '')
  if (validUser(user)) location.href = `rate.html#${encodeURIComponent(user)}`
  else $('#rate-user').focus()
})
