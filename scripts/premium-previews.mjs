#!/usr/bin/env node
// Renders the public previews of the Pro templates (site/premium/<id>.svg): each template's banner with a "PRO"
// watermark. The pack itself (premium/pack.json) stays out of git; only these marketing images are committed.
//   node scripts/premium-previews.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fontFace, renderCard, resolveOptions } from '../src/render.mjs'
import { FONTS, registerThemes } from '../src/themes.mjs'
import { PREMIUM } from '../src/readme/templates.mjs'

const root = resolve(fileURLToPath(import.meta.url), '..', '..')
const packPath = join(root, 'premium', 'pack.json')
if (!existsSync(packPath)) {
  console.error('premium/pack.json not found (copy premium/pack.example.json and fill it).')
  process.exit(1)
}
const pack = JSON.parse(readFileSync(packPath, 'utf8'))
registerThemes(pack.themes)
const out = join(root, 'site', 'premium')
mkdirSync(out, { recursive: true })

for (const card of PREMIUM) {
  const tpl = pack.templates?.[card.id]
  if (!tpl) {
    console.warn(`no template "${card.id}" in the pack, skipped`)
    continue
  }
  const banner = tpl.blocks.find((b) => b.type === 'banner') || {}
  const font = tpl.style.font || 'bebas-neue'
  const o = resolveOptions({
    card: 'header',
    theme: tpl.style.theme,
    font,
    name: card.name,
    title: banner.title || '',
    subtitle: banner.subtitle || '',
    scene: banner.scene || 'none',
    effects: banner.effects || '',
    pattern: banner.pattern || 'dots',
    uppercase: String(tpl.style.uppercase !== false),
  })
  const css = fontFace(readFileSync(join(root, 'fonts', FONTS[font].file)).toString('base64'), 'woff2', FONTS[font].weight)
  const svg = renderCard(null, o, css).replace(
    /<\/svg>\s*$/,
    `<g opacity=".9"><rect x="1032" y="22" width="146" height="40" rx="20" fill="#000" fill-opacity=".55" stroke="${o.palette.accent}" stroke-opacity=".8"/><text x="1105" y="49" text-anchor="middle" font-size="22" fill="${o.palette.accent}" letter-spacing="3">✦ PRO</text></g>\n</svg>\n`,
  )
  writeFileSync(join(out, `${card.id}.svg`), svg)
  console.log(`site/premium/${card.id}.svg`)
}
