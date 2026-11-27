// node --test   (no dependencies)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { demoData, INPUT_DEFAULTS, render, renderCard, renderHeader, resolveOptions } from '../src/render.mjs'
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
