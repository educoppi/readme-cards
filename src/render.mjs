// readme-cards card renderer. Pure functions with no Node.js APIs, so the editor site runs exactly the
// same code in the browser as the Action does on GitHub.
//
// Two cards share the same look (theme, font, glows, texture, border):
//   card: stats   -> GitHub stats + most used languages (needs data from the API)
//   card: header  -> a profile banner with name, title and subtitle (no data needed)
//   card: streak  -> total contributions, current and longest streak (needs the contribution calendar)
import { languageColor } from './colors.mjs'
import { textWidth } from './metrics.mjs'
import { decorations, parseEffects, SCENES } from './scenes.mjs'
export { EFFECTS, SCENES } from './scenes.mjs'
import { FONTS, LAYOUTS, PATTERNS, THEMES } from './themes.mjs'
import { checkLocale, STREAK_STYLES, streakParts } from './streak.mjs'
export { computeStreaks, demoStreakData, STREAK_STYLES, streakData } from './streak.mjs'

// Visual inputs, keyed by their action.yml names. An empty string means "use the theme / font default".
export const INPUT_DEFAULTS = {
  card: 'stats',
  theme: 'glow',
  theme_light: '',
  layout: 'full',
  font: 'bebas-neue',
  font_scale: '',
  langs_count: '5',
  title_stats: 'GitHub Stats',
  title_langs: 'Most Used Languages',
  labels: 'Stars Earned,Public Repos,Followers,Following',
  number_format: 'full',
  streak_style: 'ring',
  streak_labels: 'Total Contributions,Current Streak,Longest Streak,Present',
  date_locale: 'en-US',
  name: '',
  title: '',
  subtitle: '',
  align: 'center',
  uppercase: 'true',
  scene: 'none',
  effects: '',
  pattern: 'dots',
  glow: 'true',
  hide_border: 'false',
  animations: 'true',
  accent: '',
  glow_primary: '',
  glow_secondary: '',
  background: '',
  text_color: '',
  muted_color: '',
}

// Inputs that only mean something for some of the cards (an input listed under no card is shared by all).
export const CARD_ONLY_INPUTS = {
  stats: ['layout', 'langs_count', 'title_stats', 'title_langs', 'labels', 'number_format'],
  header: ['name', 'title', 'subtitle', 'align', 'uppercase'],
  streak: ['streak_style', 'streak_labels', 'date_locale', 'number_format'],
}
/** Whether `input` means anything on `card`. */
export const appliesTo = (input, card) =>
  CARD_ONLY_INPUTS[card].includes(input) || !Object.values(CARD_ONLY_INPUTS).some((list) => list.includes(input))
export const CARDS = ['stats', 'header', 'streak']
export const ALIGNS = ['center', 'left']

const COLOR_INPUTS = {
  background: 'background',
  text_color: 'text',
  muted_color: 'muted',
  accent: 'accent',
  glow_primary: 'glowPrimary',
  glow_secondary: 'glowSecondary',
}

function hex(name, value) {
  if (!/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) throw new Error(`${name} must be a hex color, got "${value}"`)
  return value.startsWith('#') ? value : `#${value}`
}

function oneOf(name, value, allowed) {
  if (!allowed.includes(value)) throw new Error(`${name} must be one of ${allowed.join(', ')}, got "${value}"`)
  return value
}

function bool(name, value) {
  return oneOf(name, value.toLowerCase(), ['true', 'false']) === 'true'
}

function theme(name, key) {
  oneOf(name, key, Object.keys(THEMES))
  return THEMES[key]
}

/**
 * Validates the inputs (strings, as action.yml passes them) and resolves themes and defaults.
 * `customFont: true` means the caller supplies its own font file (font_path), so `font` is ignored.
 * `username` is the header's name when `name` is empty.
 */
export function resolveOptions(inputs = {}, { customFont = false, username = '' } = {}) {
  const get = (key) => {
    const value = inputs[key]
    return value === undefined || value === null || String(value).trim() === '' ? INPUT_DEFAULTS[key] : String(value).trim()
  }

  const card = oneOf('card', get('card'), CARDS)
  const base = theme('theme', get('theme'))
  const palette = {}
  for (const [input, key] of Object.entries(COLOR_INPUTS)) {
    palette[key] = get(input) ? hex(input, get(input)) : base[key]
  }
  // Like v1: changing only the accent also moves the top-left glow, unless glow_primary is set.
  if (get('accent') && !get('glow_primary')) palette.glowPrimary = palette.accent
  palette.dark = base.dark

  const lightKey = get('theme_light')
  const light = lightKey ? { ...theme('theme_light', lightKey) } : null

  const labels = get('labels').split(',').map((s) => s.trim())
  if (labels.length !== 4 || labels.some((l) => !l)) {
    throw new Error(`labels needs 4 comma-separated names (stars, repos, followers, following), got "${get('labels')}"`)
  }

  const streakLabels = get('streak_labels').split(',').map((s) => s.trim())
  if (streakLabels.length !== 4 || streakLabels.some((l) => !l)) {
    throw new Error(
      `streak_labels needs 4 comma-separated names (total, current streak, longest streak, and the word for "present"), got "${get('streak_labels')}"`,
    )
  }

  const fontKey = customFont ? null : oneOf('font', get('font'), Object.keys(FONTS))
  const font = fontKey ? FONTS[fontKey] : { name: 'Custom', weight: 400, scale: 1 }
  let fontScale = font.scale
  if (get('font_scale')) {
    fontScale = Number(get('font_scale'))
    if (!(fontScale >= 0.4 && fontScale <= 1.6)) throw new Error(`font_scale must be a number between 0.4 and 1.6, got "${get('font_scale')}"`)
  }

  const name = get('name') || username
  if (card === 'header' && !name) throw new Error('name is required for the header card (or set username).')

  return {
    card,
    palette,
    light,
    layout: oneOf('layout', get('layout'), Object.keys(LAYOUTS)),
    fontKey,
    fontWeight: font.weight,
    fontScale,
    langsCount: Math.min(Math.max(Number(get('langs_count')) || 5, 1), 8),
    titleStats: get('title_stats'),
    titleLangs: get('title_langs'),
    labels,
    numberFormat: oneOf('number_format', get('number_format'), ['full', 'short']),
    streakStyle: oneOf('streak_style', get('streak_style'), STREAK_STYLES),
    streakLabels,
    dateLocale: checkLocale(get('date_locale')),
    name,
    title: get('title'),
    subtitle: get('subtitle'),
    align: oneOf('align', get('align'), ALIGNS),
    uppercase: bool('uppercase', get('uppercase')),
    scene: oneOf('scene', get('scene'), SCENES),
    effects: parseEffects(get('effects')),
    pattern: oneOf('pattern', get('pattern'), PATTERNS),
    glow: bool('glow', get('glow')),
    border: !bool('hide_border', get('hide_border')),
    animations: bool('animations', get('animations')),
  }
}

// ---------- data helpers ----------
export function toPercentages(bytes, count = 5) {
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1
  return Object.entries(bytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([name, size]) => ({ name, pct: (size / total) * 100, color: languageColor(name) }))
}

export const DEMO_BYTES = { JavaScript: 4200, TypeScript: 2600, Java: 1800, CSS: 900, Python: 500, Go: 300, Shell: 200, HTML: 100 }
export const demoData = (count = 5) => ({ stats: [128, 42, 256, 64], languages: toPercentages(DEMO_BYTES, count) })

// ---------- shared pieces ----------
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const FONT_TYPES = {
  ttf: ['font/ttf', 'truetype'],
  otf: ['font/otf', 'opentype'],
  woff: ['font/woff', 'woff'],
  woff2: ['font/woff2', 'woff2'],
}
export const FONT_EXTENSIONS = Object.keys(FONT_TYPES)

/** The @font-face rule that embeds a font (GitHub won't load external fonts in README images). */
export function fontFace(base64, ext, weight = 400) {
  const type = FONT_TYPES[String(ext).replace(/^\./, '').toLowerCase()]
  if (!type) throw new Error(`The font must be a .ttf, .otf, .woff or .woff2 file, got ".${ext}"`)
  return `@font-face{font-family:'CardFont';font-weight:${weight};src:url(data:${type[0]};base64,${base64}) format('${type[1]}');}`
}

function formatNumber(value, format) {
  const n = Number(value)
  if (format === 'short' && Math.abs(n) >= 1000) {
    const [div, unit] = Math.abs(n) >= 1e6 ? [1e6, 'M'] : [1e3, 'k']
    return `${(n / div).toFixed(n / div >= 100 ? 0 : 1).replace(/\.0$/, '')}${unit}`
  }
  return n.toLocaleString('en-US')
}

function paletteCss(p, glow) {
  const [a, b] = p.dark ? ['.45', '.42'] : ['.38', '.34']
  return [
    `.bg{fill:${p.background}}`,
    `.tx{fill:${p.text}}`,
    `.mu{fill:${p.muted}}`,
    `.ac{fill:${p.accent}}`,
    `.bd{stroke:${p.accent}}`,
    `.ga{stop-color:${p.glowPrimary};stop-opacity:${glow ? a : 0}}`,
    `.gb{stop-color:${p.glowSecondary};stop-opacity:${glow ? b : 0}}`,
    `.g0{stop-color:${p.glowPrimary}}`,
    `.g1{stop-color:${p.glowSecondary}}`,
    `.c1{fill:${p.glowPrimary}}`,
    `.c2{fill:${p.glowSecondary}}`,
    `.st{stroke:${p.text}}`,
    `.sa{stroke:${p.accent}}`,
    `.s1{stroke:${p.glowPrimary}}`,
  ].join('')
}

/** Everything around the content: styles, glows, texture, bottom gradient and border. */
function frame({ W, H, o, fontCss, summary, body, css = '' }) {
  const patterns = {
    dots: `<pattern id="pt" width="24" height="24" patternUnits="userSpaceOnUse"><circle class="tx" cx="2" cy="2" r="1" fill-opacity=".05"/></pattern>`,
    grid: `<pattern id="pt" width="32" height="32" patternUnits="userSpaceOnUse"><path class="tx" d="M0 0h32v1H1v31H0z" fill-opacity=".045"/></pattern>`,
    none: '',
  }
  const animationCss = o.animations
    ? `.glow{animation:pulse 3.5s ease-in-out infinite}
    .glow.b{animation-delay:-1.75s}
    @keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
    .line,.bar{transform-box:fill-box;transform-origin:left;animation:draw 1.2s cubic-bezier(.22,1,.36,1) both}
    .line.mid{transform-origin:center}
    @keyframes draw{from{transform:scaleX(0)}}
    .rise{animation:rise 1s cubic-bezier(.22,1,.36,1) both}
    @keyframes rise{from{opacity:0;transform:translateY(10px)}}
    ${css}
    @media (prefers-reduced-motion: reduce){*{animation:none!important}}`
    : ''
  const lightCss = o.light ? `\n    @media (prefers-color-scheme: light){${paletteCss(o.light, o.glow)}}` : ''
  const wide = W >= 1200
  const deco = decorations(W, H, o)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t">
<title id="t">${esc(summary)}</title>
<defs>
  <style>
    ${fontCss}
    text{font-family:'CardFont','Trebuchet MS',sans-serif;font-weight:${o.fontWeight}}
    ${paletteCss(o.palette, o.glow)}${lightCss}
    ${animationCss}${deco.css ? `
    ${deco.css}` : ''}
  </style>
  <clipPath id="card"><rect width="${W}" height="${H}" rx="24"/></clipPath>
  <radialGradient id="ga" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(160 40) scale(${wide ? 620 : 440} 400)">
    <stop class="ga" offset="0"/><stop class="ga" offset="1" style="stop-opacity:0"/>
  </radialGradient>
  <radialGradient id="gb" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${W - 140} ${H - 20}) scale(${wide ? 640 : 460} 420)">
    <stop class="gb" offset="0"/><stop class="gb" offset="1" style="stop-opacity:0"/>
  </radialGradient>
  <linearGradient id="grad" x1="0" x2="1"><stop class="g0" offset="0"/><stop class="g1" offset="1"/></linearGradient>
  ${patterns[o.pattern]}
</defs>
<g clip-path="url(#card)">
  <rect class="bg" width="${W}" height="${H}"/>
  ${o.pattern === 'none' ? '' : `<rect width="${W}" height="${H}" fill="url(#pt)"/>`}
  ${o.glow ? `<rect class="glow" width="${W}" height="${H}" fill="url(#ga)"/>
  <rect class="glow b" width="${W}" height="${H}" fill="url(#gb)"/>` : ''}
  ${deco.svg}
${body}
  <rect y="${H - 4}" width="${W}" height="4" fill="url(#grad)"/>
</g>
${o.border ? `<rect class="bd" x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="none" stroke-opacity=".35"/>` : ''}
</svg>
`
}

// ---------- stats card ----------
/**
 * Builds the stats SVG.
 * @param data    { stats: [stars, repos, followers, following], languages: [{ name, pct, color }] }
 * @param options the result of resolveOptions()
 * @param fontCss the @font-face rule from fontFace(), or '' to fall back to system fonts
 */
export function render({ stats: values, languages }, options, fontCss = '') {
  const o = options
  const H = 380
  const W = LAYOUTS[o.layout].width
  const fs = (size) => +(size * o.fontScale).toFixed(1)
  const showStats = o.layout !== 'langs'
  const showLangs = o.layout !== 'stats'
  const langs = languages.slice(0, o.langsCount)
  const stats = values.map((value, i) => [o.labels[i], value])

  const statsX = 56
  const statsEnd = W === 1200 ? 530 : W - 56
  const statRows = stats
    .map(
      ([label, value], i) => `
    <g class="rise" style="animation-delay:${(0.15 + i * 0.1).toFixed(2)}s">
      <text class="mu" x="${statsX}" y="${172 + i * 52}" font-size="${fs(18)}" letter-spacing="1.5">${esc(label.toUpperCase())}</text>
      <text class="tx" x="${statsEnd}" y="${174 + i * 52}" font-size="${fs(30)}" text-anchor="end">${formatNumber(value, o.numberFormat)}</text>
    </g>`,
    )
    .join('')

  const barX = showStats ? 650 : 56
  const barW = showStats ? 494 : W - 112
  const langStep = Math.min(46, Math.floor(220 / Math.max(langs.length, 1)))
  const langRows = langs
    .map((l, i) => {
      const y = 154 + i * langStep
      const w = Math.max(6, (l.pct / 100) * barW)
      return `
    <g class="rise" style="animation-delay:${(0.2 + i * 0.1).toFixed(2)}s">
      <text class="tx" x="${barX}" y="${y}" font-size="${fs(18)}" fill-opacity=".86">${esc(l.name.toUpperCase())}</text>
      <text class="mu" x="${barX + barW}" y="${y}" font-size="${fs(16)}" text-anchor="end">${l.pct.toFixed(1)}%</text>
    </g>
    <rect class="tx" x="${barX}" y="${y + 10}" width="${barW}" height="8" rx="4" fill-opacity=".08"/>
    <rect class="bar" style="animation-delay:${(0.35 + i * 0.12).toFixed(2)}s" x="${barX}" y="${y + 10}" width="${w.toFixed(1)}" height="8" rx="4" fill="${l.color}"/>`
    })
    .join('')

  const summary = [
    showStats && `GitHub stats: ${stats.map(([l, v]) => `${l} ${v}`).join(', ')}.`,
    showLangs && `Most used languages: ${langs.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(', ') || 'none'}.`,
  ]
    .filter(Boolean)
    .join(' ')

  const body = [
    showStats &&
      `  <text class="tx" x="${statsX}" y="84" font-size="${fs(34)}">${esc(o.titleStats.toUpperCase())}</text>
  <rect class="line ac" x="${statsX}" y="100" width="240" height="4" rx="2"/>
  ${statRows}`,
    showStats && showLangs && `  <rect class="tx" x="599" y="70" width="1" height="270" fill-opacity=".08"/>`,
    showLangs &&
      `  <text class="tx" x="${barX}" y="84" font-size="${fs(34)}">${esc(o.titleLangs.toUpperCase())}</text>
  <rect class="line ac" x="${barX}" y="100" width="${showStats ? 340 : 300}" height="4" rx="2"/>
  ${langRows}`,
  ]
    .filter(Boolean)
    .join('\n')

  return frame({ W, H, o, fontCss, summary, body })
}

// ---------- header card ----------
/**
 * Builds the header (profile banner) SVG: name, an accent underline, then optional title and subtitle.
 * @param options the result of resolveOptions() (card: 'header')
 * @param fontCss the @font-face rule from fontFace(), or '' to fall back to system fonts
 */
export function renderHeader(options, fontCss = '') {
  const o = options
  const W = 1200
  const H = 340
  const left = o.align === 'left'
  const x = left ? 80 : W / 2
  const maxWidth = W - 160
  const caseOf = (s) => (o.uppercase ? s.toUpperCase() : s)
  const CAP = 0.72 // cap height / font size, close enough for every bundled font

  // Each line starts at its design size and shrinks if it would not fit the card.
  const line = (text, size, spacing) => {
    if (!text) return null
    const t = caseOf(text)
    let s = size * o.fontScale
    const w = textWidth(t, o.fontKey, s, spacing)
    const gaps = spacing * Math.max([...t].length - 1, 0) // letter-spacing doesn't shrink with the size
    if (w > maxWidth) s *= (maxWidth - gaps) / (w - gaps)
    return { text: t, size: +s.toFixed(1), spacing, width: Math.min(w, maxWidth) }
  }
  const name = line(o.name, 92, 1.5)
  const title = line(o.title, 40, 1)
  const subtitle = line(o.subtitle, 22, 3)

  const lineGap = 22
  const ruleH = 4
  const titleGap = 26
  const subGap = 20
  const total =
    name.size * CAP + lineGap + ruleH + (title ? titleGap + title.size * CAP : 0) + (subtitle ? subGap + subtitle.size * CAP : 0)
  const nameY = (H - total) / 2 + name.size * CAP
  const ruleY = nameY + lineGap
  const titleY = title ? ruleY + ruleH + titleGap + title.size * CAP : ruleY + ruleH
  const subY = subtitle ? titleY + subGap + subtitle.size * CAP : titleY

  const ruleW = left ? Math.min(name.width, 260) : Math.min(name.width + 48, maxWidth)
  const ruleX = left ? x : x - ruleW / 2
  const anchor = left ? '' : ' text-anchor="middle"'
  const text = (l, y, cls, delay) =>
    `  <text class="${cls} rise" style="animation-delay:${delay}s" x="${x}" y="${y.toFixed(1)}" font-size="${l.size}" letter-spacing="${l.spacing}"${anchor}>${esc(l.text)}</text>`

  const body = [
    text(name, nameY, 'tx', '0.10'),
    `  <rect class="line ac${left ? '' : ' mid'}" style="animation-delay:.25s" x="${ruleX.toFixed(1)}" y="${ruleY.toFixed(1)}" width="${ruleW.toFixed(1)}" height="${ruleH}" rx="2"/>`,
    title && text(title, titleY, 'tx', '0.30'),
    subtitle && text(subtitle, subY, 'mu', '0.42'),
  ]
    .filter(Boolean)
    .join('\n')

  const summary = [o.name, o.title, o.subtitle].filter(Boolean).join(' — ')
  return frame({ W, H, o, fontCss, summary, body })
}

// ---------- streak card ----------
/**
 * Builds the streak SVG (600 x 380, the size of the stats-only card, so the two sit side by side).
 * @param data    the result of streakData() or demoStreakData()
 * @param options the result of resolveOptions() (card: 'streak')
 * @param fontCss the @font-face rule from fontFace(), or '' to fall back to system fonts
 */
export function renderStreak(data, options, fontCss = '') {
  const { body, summary, css } = streakParts(data, options, formatNumber)
  return frame({ W: 600, H: 380, o: options, fontCss, summary, body, css })
}

/** Renders whichever card the options ask for. The header card needs no `data`. */
export function renderCard(data, options, fontCss = '') {
  if (options.card === 'header') return renderHeader(options, fontCss)
  if (options.card === 'streak') return renderStreak(data, options, fontCss)
  return render(data, options, fontCss)
}
