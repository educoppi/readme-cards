// Editor: renders the card with the same code the Action uses (src/render.mjs) and writes the workflow for it.
import { PT_TITLES, TEXTS } from './i18n.js'
import { createLanding } from './landing.js'

// The card code lives in the repo's src/ and fonts/. Published (and with scripts/serve.mjs) they sit next to
// this page; opened from the repo with a generic server (e.g. VS Code Live Server at /site/) they are one level up.
async function loadShared() {
  if (location.protocol === 'file:') return null
  for (const base of ['./', '../']) {
    try {
      const [renderMod, themesMod] = await Promise.all([import(`${base}src/render.mjs`), import(`${base}src/themes.mjs`)])
      return { base, ...renderMod, ...themesMod }
    } catch {}
  }
  return null
}
const shared = await loadShared()
if (!shared) {
  const pt = (navigator.language || '').toLowerCase().startsWith('pt')
  document.querySelector('#stage').innerHTML = `<div class="setup-error">${
    pt
      ? '<b>O editor não encontrou os arquivos do card.</b><br>Rode na pasta do projeto <code>node scripts/serve.mjs</code> e abra o endereço que ele mostrar.'
      : '<b>The editor could not find the card files.</b><br>In the project folder run <code>node scripts/serve.mjs</code> and open the address it prints.'
  }</div>`
  throw new Error('readme-cards: src/render.mjs not found (serve the site with node scripts/serve.mjs)')
}
const { ALIGNS, appliesTo, DEMO_BYTES, demoStreakData, EFFECTS, fontFace, INPUT_DEFAULTS, renderCard, resolveOptions, SCENES, STREAK_STYLES, toPercentages, FONTS, LAYOUTS, PATTERNS, THEMES } = shared

const DEFAULTS = { ...INPUT_DEFAULTS, exclude_langs: '' }
const COLOR_KEYS = ['background', 'text_color', 'muted_color', 'accent', 'glow_primary', 'glow_secondary']
const PALETTE_KEY = { background: 'background', text_color: 'text', muted_color: 'muted', accent: 'accent', glow_primary: 'glowPrimary', glow_secondary: 'glowSecondary' }
const ACTION = 'educoppi/readme-cards@v1'

const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]

const state = {
  inputs: { ...DEFAULTS, ...readHash() },
  source: { stats: [128, 42, 256, 64], bytes: DEMO_BYTES, user: null },
  status: ['preview.demo'],
  bg: 'dark',
  lang: localStorage.getItem('lang') || ((navigator.language || '').toLowerCase().startsWith('pt') ? 'pt' : 'en'),
}

const t = (key, vars = {}) => (TEXTS[state.lang][key] ?? TEXTS.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')

// ---------- URL hash keeps the design, so a link reopens it ----------
function readHash() {
  const params = new URLSearchParams(location.hash.slice(1))
  return Object.fromEntries([...params].filter(([k]) => k in DEFAULTS))
}
function writeHash() {
  const params = new URLSearchParams(changedInputs())
  history.replaceState(null, '', params.size ? `#${params}` : location.pathname)
}
// Only what differs from the defaults, and only what the current card uses.
const uses = (key, card) => (key === 'exclude_langs' ? card === 'stats' : appliesTo(key, card))
function changedInputs() {
  return Object.entries(state.inputs).filter(([k, v]) => uses(k, state.inputs.card) && String(v).trim() !== DEFAULTS[k])
}
// The header falls back to the username; in the preview, to the loaded user or a placeholder.
const currentOptions = () => resolveOptions(state.inputs, { username: state.source.user || t('c.yourName') })
const isHeader = () => state.inputs.card === 'header'
const isStreak = () => state.inputs.card === 'streak'
// Contributions are only in the GraphQL API, which needs a token: the preview always shows sample days.
const streakSample = demoStreakData()

// ---------- fonts ----------
const fontCache = {}
async function fontBase64(key) {
  if (!fontCache[key]) {
    fontCache[key] = fetch(`${shared.base}fonts/${FONTS[key].file}`)
      .then((r) => r.arrayBuffer())
      .then((buf) => {
        let bin = ''
        const bytes = new Uint8Array(buf)
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
        return btoa(bin)
      })
  }
  return fontCache[key]
}

// ---------- preview ----------
let lastUrl = null
let lastSvg = ''
let renderId = 0
async function update() {
  const id = ++renderId
  let options
  try {
    options = currentOptions()
    $('#status').classList.remove('error')
  } catch (err) {
    $('#status').textContent = err.message
    $('#status').classList.add('error')
    return
  }
  // The real card switches by itself; the preview shows the side picked above it.
  if (state.bg === 'light' && options.light) options = { ...options, palette: options.light }
  options = { ...options, light: null }

  const exclude = new Set(state.inputs.exclude_langs.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
  const bytes = Object.fromEntries(Object.entries(state.source.bytes).filter(([name]) => !exclude.has(name.toLowerCase())))
  const data = isStreak() ? streakSample : { stats: state.source.stats, languages: toPercentages(bytes, options.langsCount) }
  const css = fontFace(await fontBase64(options.fontKey), 'woff2', options.fontWeight)
  if (id !== renderId) return

  const svg = renderCard(data, options, css)
  lastSvg = svg
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  $('#card').src = url
  if (lastUrl) URL.revokeObjectURL(lastUrl)
  lastUrl = url
  $('#card').classList.toggle('half', isStreak() || (!isHeader() && options.layout !== 'full'))

  syncControls(options)
  writeCode(options)
  writeHash()
  showStatus()
}

function showStatus() {
  const [key, vars] = isHeader() ? ['preview.header'] : isStreak() ? ['preview.streak'] : state.status
  $('#status').textContent = t(key, vars)
}

// ---------- generated code ----------
const yamlString = (v) => `'${String(v).replace(/'/g, "''")}'`
function writeCode(options) {
  const withLines = changedInputs().map(([k, v]) => `          ${k}: ${yamlString(String(v).trim())}`)
  const header = isHeader()
  const card = state.inputs.card
  const NAMES = { stats: 'Update stats card', header: 'Update profile header', streak: 'Update streak card' }
  // The header has no data to refresh: it runs when this file is committed (and by hand), not on a schedule.
  const trigger = header
    ? `  push:
    paths: ['.github/workflows/header.yml']
  workflow_dispatch:`
    : `  schedule:
    - cron: '0 6 * * *' # every day at 06:00 UTC
  workflow_dispatch:`
  $('#workflow-file').textContent = `.github/workflows/${card}.yml`
  $('#both-hint').textContent = header ? t('code.bothHeader') : isStreak() ? t('code.bothStreak') : ''
  $('#yaml').textContent = `name: ${NAMES[card]}

on:
${trigger}

permissions:
  contents: write

jobs:
  ${card}:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: ${ACTION}${withLines.length ? `\n        with:\n${withLines.join('\n')}` : ''}
`
  if (header) {
    const alt = [options.name, options.title].filter(Boolean).join(' — ').replace(/"/g, '&quot;')
    $('#snippet').textContent = `<img src="assets/header.svg" alt="${alt}" width="100%">`
  } else if (isStreak()) {
    $('#snippet').textContent = `<img src="assets/streak.svg" alt="GitHub contribution streak" width="49%">`
  } else {
    const width = options.layout === 'full' ? '100%' : '49%'
    $('#snippet').textContent = `<img src="assets/stats.svg" alt="GitHub stats" width="${width}">`
  }
}

// ---------- controls ----------
function fillSelects() {
  const opt = (value, label) => `<option value="${value}">${label}</option>`
  const group = (label, entries) => `<optgroup label="${label}">${entries.map(([k, v]) => opt(k, v.name)).join('')}</optgroup>`
  const themes = Object.entries(THEMES)
  const themeOptions = group(t('c.darkThemes'), themes.filter(([, v]) => v.dark)) + group(t('c.lightThemes'), themes.filter(([, v]) => !v.dark))
  $('[data-input=theme]').innerHTML = themeOptions
  $('[data-input=theme_light]').innerHTML = opt('', t('c.none')) + themeOptions
  $('[data-input=layout]').innerHTML = Object.keys(LAYOUTS).map((k) => opt(k, t(`opt.${k}`))).join('')
  $('[data-input=pattern]').innerHTML = PATTERNS.map((k) => opt(k, t(`opt.${k}`))).join('')
  $('[data-input=scene]').innerHTML = SCENES.map((k) => opt(k, t(`scene.${k}`))).join('')
  $('#effects').innerHTML = EFFECTS.map(
    (k) => `<label class="chip"><input type="checkbox" data-effect="${k}"><span>${t(`fx.${k}`)}</span></label>`,
  ).join('')
  $('[data-input=font]').innerHTML = Object.entries(FONTS).map(([k, v]) => opt(k, v.name)).join('')
  $('[data-input=align]').innerHTML = ALIGNS.map((k) => opt(k, t(`opt.${k}`))).join('')
  $('[data-input=streak_style]').innerHTML = STREAK_STYLES.map((k) => opt(k, t(`streak.${k}`))).join('')
  $('[data-input=number_format]').innerHTML = opt('full', t('opt.numFull')) + opt('short', t('opt.numShort'))

  $('#colors').innerHTML = COLOR_KEYS.map(
    (k) => `<div class="color" data-color="${k}">
      <input type="color" id="c-${k}" aria-label="${t(`col.${k}`)}">
      <label for="c-${k}">${t(`col.${k}`)}</label>
      <button type="button" class="restore" title="${t('c.restore')}" aria-label="${t('c.restore')}">↺</button>
    </div>`,
  ).join('')
}

function syncControls(options) {
  for (const el of $$('[data-input]')) {
    const key = el.dataset.input
    const value = state.inputs[key]
    if (el.type === 'checkbox') el.checked = el.hasAttribute('data-invert') ? value !== 'true' : value === 'true'
    else if (key === 'font_scale') el.value = value || options.fontScale
    else if (document.activeElement !== el) el.value = value
  }
  $('#scale-out').textContent = `${Math.round(options.fontScale * 100)}%`
  $('#count-out').textContent = options.langsCount
  for (const el of $$('[data-only]')) el.hidden = !el.dataset.only.split(' ').includes(state.inputs.card)
  for (const b of $$('[data-card]')) b.classList.toggle('on', b.dataset.card === state.inputs.card)
  for (const box of $$('[data-effect]')) box.checked = options.effects.includes(box.dataset.effect)
  const palette = currentOptions().palette
  for (const k of COLOR_KEYS) {
    const row = $(`[data-color=${k}]`)
    $('input', row).value = palette[PALETTE_KEY[k]].slice(0, 7)
    row.classList.toggle('custom', Boolean(state.inputs[k]))
  }
}

function set(key, value) {
  state.inputs[key] = value
  if (key === 'font') state.inputs.font_scale = '' // each font has its own tuned size
  update()
}

function bindControls() {
  $('#controls').addEventListener('input', (e) => {
    const el = e.target
    if (el.type === 'color') return set(el.closest('[data-color]').dataset.color, el.value)
    if (el.dataset.effect) {
      // keep the order of the list, so the same choice always writes the same workflow
      return set('effects', EFFECTS.filter((k) => $(`[data-effect=${k}]`).checked).join(','))
    }
    const key = el.dataset.input
    if (!key) return
    if (el.type === 'checkbox') return set(key, String(el.hasAttribute('data-invert') ? !el.checked : el.checked))
    if (key === 'font_scale') {
      const fontDefault = FONTS[state.inputs.font].scale
      return set(key, Math.abs(Number(el.value) - fontDefault) < 0.001 ? '' : el.value)
    }
    set(key, el.value)
  })
  $('#colors').addEventListener('click', (e) => {
    if (e.target.classList.contains('restore')) set(e.target.closest('[data-color]').dataset.color, '')
  })
  for (const b of $$('[data-card]')) {
    b.addEventListener('click', () => {
      state.inputs.card = b.dataset.card
      // first visit to the header: example texts, so the preview isn't empty
      if (isHeader() && !state.inputs.title && !state.inputs.subtitle) {
        state.inputs.title = 'Software Developer'
        state.inputs.subtitle = 'Backend · Java · Spring Boot'
      }
      update()
    })
  }
  $('#download').addEventListener('click', () => {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([lastSvg], { type: 'image/svg+xml' }))
    link.download = 'header.svg'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  })
  $('#translate').addEventListener('click', () => {
    Object.assign(state.inputs, PT_TITLES)
    update()
  })
  $('#reset').addEventListener('click', () => {
    state.inputs = { ...DEFAULTS, card: state.inputs.card }
    update()
  })
  for (const b of $$('[data-bg]')) {
    b.addEventListener('click', () => {
      state.bg = b.dataset.bg
      $$('[data-bg]').forEach((x) => x.classList.toggle('on', x === b))
      $('#stage').className = `stage ${state.bg}`
      update()
    })
  }
  for (const b of $$('[data-copy]')) {
    b.addEventListener('click', async () => {
      await navigator.clipboard.writeText($(`#${b.dataset.copy}`).textContent)
      b.textContent = t('code.copied')
      b.classList.add('done')
      setTimeout(() => {
        b.textContent = t('code.copy')
        b.classList.remove('done')
      }, 1600)
    })
  }
  $('#user-form').addEventListener('submit', (e) => {
    e.preventDefault()
    loadUser($('#user').value.trim().replace(/^@/, ''))
  })
  $('#lang').addEventListener('click', () => {
    state.lang = state.lang === 'pt' ? 'en' : 'pt'
    localStorage.setItem('lang', state.lang)
    applyLanguage()
  })
}

// ---------- "try with my data": 2-4 anonymous requests, languages estimated from each repo's main language ----------
async function loadUser(user) {
  if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(user)) return
  state.status = ['preview.loading', { user }]
  showStatus()
  const get = async (path) => {
    const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: 'application/vnd.github+json' } })
    if (!res.ok) throw Object.assign(new Error(res.statusText), { status: res.status })
    return res.json()
  }
  try {
    const profile = await get(`/users/${user}`)
    const repos = []
    for (let page = 1; page <= 3; page++) {
      const batch = await get(`/users/${user}/repos?type=owner&per_page=100&page=${page}`)
      repos.push(...batch)
      if (batch.length < 100) break
    }
    const bytes = {}
    for (const r of repos) if (!r.fork && r.language) bytes[r.language] = (bytes[r.language] || 0) + Math.max(r.size, 1)
    state.source = {
      stats: [repos.reduce((s, r) => s + r.stargazers_count, 0), profile.public_repos, profile.followers, profile.following],
      bytes,
      user: profile.login,
    }
    state.status = ['preview.real', { user: profile.login }]
  } catch (err) {
    state.source = { stats: [128, 42, 256, 64], bytes: DEMO_BYTES, user: null }
    state.status = [err.status === 404 ? 'preview.notFound' : err.status === 403 || err.status === 429 ? 'preview.limit' : 'preview.error', { user }]
  }
  update()
}

function applyLanguage() {
  document.documentElement.lang = state.lang === 'pt' ? 'pt-BR' : 'en'
  $('#lang').textContent = state.lang === 'pt' ? 'EN' : 'PT'
  for (const el of $$('[data-i18n]')) el.textContent = t(el.dataset.i18n)
  for (const el of $$('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml)
  for (const el of $$('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder)
  fillSelects()
  landing.relabel()
  update()
}

// ---------- landing: "Use this style" ----------
// Texts the visitor already typed stay; every look input goes back to its default, then the preset applies.
const KEEP_ON_PRESET = ['card', 'name', 'title', 'subtitle', 'title_stats', 'title_langs', 'labels', 'langs_count', 'exclude_langs', 'number_format', 'layout', 'streak_style', 'streak_labels', 'date_locale']
const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'

function applyPreset(preset, name) {
  const next = { ...DEFAULTS }
  for (const key of KEEP_ON_PRESET) next[key] = state.inputs[key]
  state.inputs = Object.assign(next, preset.inputs)
  update()
  $('#editor-head').scrollIntoView({ behavior: smooth, block: 'start' })
  const code = $('.code')
  code.classList.remove('flash')
  void code.offsetWidth // restart the highlight animation
  code.classList.add('flash')
  toast(t('land.applied', { name }))
}

let toastTimer = null
function toast(message) {
  const el = $('#toast')
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), 4200)
}

const landing = createLanding({
  shared,
  fontCss: async (key, weight) => fontFace(await fontBase64(key), 'woff2', weight),
  t,
  lang: () => state.lang,
  onUse: applyPreset,
})

// A shared link (#theme=...) opens straight on the editor with that design.
const openedWithDesign = Object.keys(readHash()).length > 0
bindControls()
applyLanguage()
if (openedWithDesign) $('#editor-head').scrollIntoView({ block: 'start' })
