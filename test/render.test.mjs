// node --test   (no dependencies)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  appliesTo,
  computeStreaks,
  demoData,
  demoStreakData,
  INPUT_DEFAULTS,
  render,
  renderCard,
  renderHeader,
  resolveOptions,
  STREAK_STYLES,
  streakData,
} from '../src/render.mjs'
import { textWidth } from '../src/metrics.mjs'
import { EFFECTS, SCENES } from '../src/scenes.mjs'
import { FONTS, LAYOUTS, PATTERNS, THEMES } from '../src/themes.mjs'

const fontsDir = new URL('../fonts/', import.meta.url)
const card = (inputs) => render(demoData(8), resolveOptions(inputs))

function assertSane(svg, label) {
  assert.match(svg, /^<svg [^>]*viewBox="0 0 (1200|600) 380"/, label)
  assert.ok(svg.trim().endsWith('</svg>'), label)
  assert.doesNotMatch(svg, /undefined|NaN|null|\[object/, label)
}

test('every theme, layout, font and pattern renders', () => {
  for (const theme of Object.keys(THEMES))
    for (const layout of Object.keys(LAYOUTS))
      for (const font of Object.keys(FONTS))
        for (const pattern of PATTERNS) assertSane(card({ theme, layout, font, pattern }), `${theme}/${layout}/${font}/${pattern}`)
})

test('every bundled font and its license exist', () => {
  for (const font of Object.values(FONTS)) {
    assert.ok(existsSync(new URL(font.file, fontsDir)), font.file)
    assert.ok(existsSync(new URL(`licenses/${font.file.replace('.woff2', '.txt')}`, fontsDir)), `license of ${font.file}`)
  }
})

test('defaults keep the v1 look', () => {
  const o = resolveOptions({})
  assert.deepEqual(
    { ...o.palette },
    { background: '#141414', text: '#ffffff', muted: '#9a9a9a', accent: '#e83151', glowPrimary: '#e83151', glowSecondary: '#147de5', dark: true },
  )
  assert.equal(o.layout, 'full')
  assert.equal(o.fontKey, 'bebas-neue')
  const svg = card({})
  assert.match(svg, /GITHUB STATS/)
  assert.match(svg, /MOST USED LANGUAGES/)
  assert.match(svg, /class="glow"/)
  assert.match(svg, /class="bd"/)
})

test('setting only accent also moves the first glow (v1 behavior)', () => {
  const o = resolveOptions({ accent: 'b191ff' })
  assert.equal(o.palette.accent, '#b191ff')
  assert.equal(o.palette.glowPrimary, '#b191ff')
  assert.equal(resolveOptions({ accent: '#b191ff', glow_primary: '#111111' }).palette.glowPrimary, '#111111')
})

test('color inputs override the theme', () => {
  const o = resolveOptions({ theme: 'nord', background: '#000000' })
  assert.equal(o.palette.background, '#000000')
  assert.equal(o.palette.text, THEMES.nord.text)
})

test('theme_light adds a light color scheme block', () => {
  assert.match(card({ theme: 'dracula', theme_light: 'paper' }), /prefers-color-scheme: light/)
  assert.doesNotMatch(card({}), /prefers-color-scheme/)
})

test('layouts show only their part', () => {
  const stats = card({ layout: 'stats' })
  assert.match(stats, /GITHUB STATS/)
  assert.doesNotMatch(stats, /MOST USED LANGUAGES/)
  const langs = card({ layout: 'langs' })
  assert.doesNotMatch(langs, /GITHUB STATS/)
  assert.match(langs, /MOST USED LANGUAGES/)
})

test('switches turn things off', () => {
  const svg = card({ glow: 'false', hide_border: 'true', animations: 'false', pattern: 'none' })
  assert.doesNotMatch(svg, /class="glow/)
  assert.doesNotMatch(svg, /class="bd"/)
  assert.doesNotMatch(svg, /@keyframes/)
  assert.doesNotMatch(svg, /url\(#pt\)/)
})

test('short numbers', () => {
  const svg = render({ stats: [1234, 999, 25400, 1500000], languages: [] }, resolveOptions({ number_format: 'short' }))
  for (const n of ['1.2k', '999', '25.4k', '1.5M']) assert.match(svg, new RegExp(`>${n.replace('.', '\\.')}<`))
})

test('text is escaped', () => {
  const svg = card({ title_stats: '<script>&"', labels: 'a,b,c,<d>' })
  assert.match(svg, /&lt;SCRIPT&gt;&amp;&quot;/)
  assert.doesNotMatch(svg, /<script>/i)
})

test('invalid inputs fail with a clear message', () => {
  assert.throws(() => resolveOptions({ theme: 'nope' }), /theme must be one of/)
  assert.throws(() => resolveOptions({ layout: 'wide' }), /layout must be one of/)
  assert.throws(() => resolveOptions({ font: 'comic' }), /font must be one of/)
  assert.throws(() => resolveOptions({ accent: 'red' }), /accent must be a hex color/)
  assert.throws(() => resolveOptions({ labels: 'a,b' }), /labels needs 4/)
  assert.throws(() => resolveOptions({ font_scale: '3' }), /font_scale/)
  assert.throws(() => resolveOptions({ glow: 'yes' }), /glow must be one of/)
})

test('header: every theme, font, align and pattern renders', () => {
  for (const theme of Object.keys(THEMES))
    for (const font of Object.keys(FONTS))
      for (const align of ['center', 'left'])
        for (const pattern of PATTERNS) {
          const svg = renderHeader(resolveOptions({ card: 'header', name: 'Ana', title: 'Dev', subtitle: 'Java · Go', theme, font, align, pattern }))
          assert.match(svg, /^<svg [^>]*viewBox="0 0 1200 340"/)
          assert.doesNotMatch(svg, /undefined|NaN|null|\[object/, `${theme}/${font}/${align}/${pattern}`)
        }
})

test('header texts, uppercase and optional lines', () => {
  const full = renderHeader(resolveOptions({ card: 'header', name: 'Eduardo Coppi', title: 'Software Developer', subtitle: 'Backend · Java' }))
  for (const s of ['>EDUARDO COPPI<', '>SOFTWARE DEVELOPER<', '>BACKEND · JAVA<']) assert.ok(full.includes(s), s)
  const lower = renderHeader(resolveOptions({ card: 'header', name: 'Eduardo Coppi', uppercase: 'false' }))
  assert.ok(lower.includes('>Eduardo Coppi<'))
  assert.equal((lower.match(/<text /g) || []).length, 1, 'no empty title/subtitle lines')
})

test('header name falls back to the username, and is required', () => {
  assert.equal(resolveOptions({ card: 'header' }, { username: 'octocat' }).name, 'octocat')
  assert.throws(() => resolveOptions({ card: 'header' }), /name is required/)
})

test('header shrinks a name that would not fit', () => {
  const svg = renderHeader(resolveOptions({ card: 'header', name: 'Maria das Graças Albuquerque Ferreira de Souza Lima' }))
  const size = Number(svg.match(/font-size="([\d.]+)" letter-spacing="1.5"/)[1])
  assert.ok(size < 92, `got ${size}`)
  assert.ok(textWidth('MARIA DAS GRAÇAS ALBUQUERQUE FERREIRA DE SOUZA LIMA', 'bebas-neue', size, 1.5) <= 1040.5)
})

test('renderCard picks the card', () => {
  assert.match(renderCard(null, resolveOptions({ card: 'header', name: 'X' })), /viewBox="0 0 1200 340"/)
  assert.match(renderCard(demoData(), resolveOptions({})), /viewBox="0 0 1200 380"/)
})

test('every scene and effect renders on both cards and layouts', () => {
  for (const scene of SCENES)
    for (const effect of EFFECTS)
      for (const [card, layout] of [['stats', 'full'], ['stats', 'stats'], ['header', 'full']]) {
        const svg = renderCard(demoData(), resolveOptions({ card, layout, name: 'Ana', scene, effects: effect }))
        assert.doesNotMatch(svg, /undefined|NaN|null|\[object|Infinity/, `${scene}/${effect}/${card}/${layout}`)
        if (scene !== 'none') assert.match(svg, /class="scene"/)
      }
})

test('scenes and effects are deterministic (no commits when nothing changed)', () => {
  const inputs = { card: 'header', name: 'Ana', scene: 'city', effects: 'rain,snow,stars,fireflies,embers,binary' }
  assert.equal(renderCard(null, resolveOptions(inputs)), renderCard(null, resolveOptions(inputs)))
})

test('effects can be combined, are validated and de-duplicated', () => {
  assert.deepEqual(resolveOptions({ effects: ' Rain, fireflies ,rain' }).effects, ['rain', 'fireflies'])
  assert.throws(() => resolveOptions({ effects: 'rain,lava' }), /effects must be/)
  assert.throws(() => resolveOptions({ scene: 'beach' }), /scene must be one of/)
  const svg = card({ effects: 'rain,snow' })
  assert.match(svg, /id="rnA"/)
  assert.match(svg, /id="snA"/)
})

test('without animations, scenes and effects stay but motion-only parts go', () => {
  const svg = card({ scene: 'circuit', effects: 'rain', animations: 'false' })
  assert.match(svg, /class="scene"/)
  assert.match(svg, /id="rnA"/)
  assert.doesNotMatch(svg, /@keyframes/)
  assert.doesNotMatch(svg, /class="pulse"/)
})

test('a custom font ignores the font input', () => {
  assert.equal(resolveOptions({ font: 'whatever' }, { customFont: true }).fontKey, null)
})

test('action.yml declares every visual input', async () => {
  const { readFileSync } = await import('node:fs')
  const yml = readFileSync(new URL('../action.yml', import.meta.url), 'utf8')
  for (const key of Object.keys(INPUT_DEFAULTS)) {
    assert.match(yml, new RegExp(`^  ${key}:$`, 'm'), `input ${key}`)
    assert.match(yml, new RegExp(`${key.toUpperCase()}: \\$\\{\\{ inputs\\.${key} \\}\\}`), `env ${key}`)
  }
})

// ---------- streak card ----------
const day = (offset, base = '2026-03-10') => new Date(Date.parse(`${base}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10)
const days = (list) => list.map(([offset, count]) => ({ date: day(offset), count }))

test('streaks: longest, current and total', () => {
  // record of 3 days, a gap, then 2 days ending today
  const s = computeStreaks(days([[-10, 1], [-9, 2], [-8, 1], [-5, 0], [-1, 4], [0, 1]]), day(0))
  assert.equal(s.total, 9)
  assert.equal(s.first, day(-10))
  assert.deepEqual(s.longest, { length: 3, start: day(-10), end: day(-8) })
  assert.deepEqual(s.current, { length: 2, start: day(-1), end: day(0) })
})

test('streaks: today without contributions does not break the streak yet', () => {
  const s = computeStreaks(days([[-3, 1], [-2, 1], [-1, 1], [0, 0]]), day(0))
  assert.deepEqual(s.current, { length: 3, start: day(-3), end: day(-1) })
  assert.equal(computeStreaks(days([[-3, 1], [-2, 1]]), day(0)).current.length, 0)
})

test('streaks: future and repeated days, empty calendar', () => {
  const s = computeStreaks(days([[0, 2], [0, 2], [1, 5]]), day(0))
  assert.equal(s.total, 2, 'repeated days count once, future days not at all')
  const none = computeStreaks([], day(0))
  assert.deepEqual([none.total, none.first, none.current.length, none.longest.length], [0, null, 0, 0])
})

test('streak: every style, theme and font renders', () => {
  const data = demoStreakData('2026-03-10')
  for (const streak_style of STREAK_STYLES)
    for (const theme of Object.keys(THEMES))
      for (const font of Object.keys(FONTS)) {
        const svg = renderCard(data, resolveOptions({ card: 'streak', streak_style, theme, font }))
        assert.match(svg, /^<svg [^>]*viewBox="0 0 600 380"/)
        assert.doesNotMatch(svg, /undefined|NaN|null|\[object|Infinity/, `${streak_style}/${theme}/${font}`)
      }
})

test('streak: texts, dates and locale', () => {
  const data = demoStreakData('2026-03-10')
  const svg = renderCard(data, resolveOptions({ card: 'streak' }))
  for (const s of ['>TOTAL CONTRIBUTIONS<', '>CURRENT STREAK<', '>LONGEST STREAK<', `>${data.current.length}<`, `>${data.longest.length}<`, '- Present<'])
    assert.ok(svg.includes(s), s)
  const pt = renderCard(data, resolveOptions({ card: 'streak', date_locale: 'pt-BR', streak_labels: 'Total,Atual,Maior,Hoje' }))
  assert.match(pt, />ATUAL</)
  assert.match(pt, /de mar\.|mar\./)
  assert.throws(() => resolveOptions({ card: 'streak', streak_labels: 'a,b' }), /streak_labels needs 4/)
  assert.throws(() => resolveOptions({ card: 'streak', streak_style: 'neon' }), /streak_style must be one of/)
  assert.throws(() => resolveOptions({ card: 'streak', date_locale: 'not a locale!' }), /date_locale/)
})

test('streak: no streak going shows the last active day, so the card does not change every day', () => {
  const data = streakData(days([[-20, 1], [-19, 1], [-6, 3]]), day(0))
  const svg = renderCard(data, resolveOptions({ card: 'streak' }))
  assert.equal(data.current.length, 0)
  assert.match(svg, />Mar 4</)
  assert.doesNotMatch(svg, />Mar 10</)
  assert.doesNotMatch(svg, /class="sk-arc"/, 'an empty ring has no progress arc')
})

test('streak: ring progress follows current / longest, calendar marks today', () => {
  const ring = renderCard(streakData(days([[-9, 1], [-8, 1], [-7, 1], [-6, 1], [-1, 1], [0, 1]]), day(0)), resolveOptions({ card: 'streak' }))
  assert.match(ring, /class="sk-arc"[^>]*stroke-dasharray="44 100"/)
  const cal = renderCard(demoStreakData('2026-03-10'), resolveOptions({ card: 'streak', streak_style: 'calendar' }))
  assert.equal((cal.match(/class="sk-pop"/g) || []).length, 26)
  assert.match(cal, /class="st sk-today"/)
})

test('streak: scenes, effects and the no-animation fallback', () => {
  const data = demoStreakData('2026-03-10')
  for (const streak_style of STREAK_STYLES) {
    const svg = renderCard(data, resolveOptions({ card: 'streak', streak_style, scene: 'space', effects: 'stars', animations: 'false' }))
    assert.match(svg, /class="scene"/)
    assert.doesNotMatch(svg, /@keyframes/)
  }
  assert.equal(renderCard(data, resolveOptions({ card: 'streak' })), renderCard(data, resolveOptions({ card: 'streak' })))
})

test('inputs belong to the right cards', () => {
  assert.ok(appliesTo('number_format', 'stats') && appliesTo('number_format', 'streak'))
  assert.ok(!appliesTo('number_format', 'header'))
  assert.ok(!appliesTo('streak_style', 'stats') && appliesTo('streak_style', 'streak'))
  assert.ok(appliesTo('theme', 'header') && appliesTo('theme', 'streak'))
})
