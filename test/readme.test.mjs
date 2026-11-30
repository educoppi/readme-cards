// Tests for the Readme Editor modules (src/readme/) and the runtime theme registry.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FONTS, registerThemes, THEMES } from '../src/themes.mjs'
import { absolutize, readmeToBlocks } from '../src/readme/importer.mjs'
import { anchor, markdownToHtml } from '../src/readme/markdown.mjs'
import { DIVIDER_STYLES, renderDivider, renderTitle, renderTyping, TITLE_STYLES } from '../src/readme/ornaments.mjs'
import { ACTION_REF, BLOCK_TYPES, buildProject, CONFIG_PATH, exportable, fontsUsed, newBlock, newProject, normalizeProject, setupGuide, slug, WORKFLOW_PATH } from '../src/readme/project.mjs'
import { extractImages, scoreProfile } from '../src/readme/score.mjs'
import { PREMIUM, TEMPLATES } from '../src/readme/templates.mjs'
import { crc32, makeZip, readZip } from '../src/readme/zip.mjs'

const palette = { text: '#ffffff', muted: '#999999', accent: '#e83151', glowPrimary: '#e83151', glowSecondary: '#147de5' }
const fonts = { 'bebas-neue': readFileSync(new URL('../fonts/bebas-neue.woff2', import.meta.url)).toString('base64') }
const file = (build, path) => build.files.find((f) => f.path === path)
const wellFormed = (svg) => {
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(svg.trim(), /<\/svg>$/)
  assert.ok(!svg.includes('undefined') && !svg.includes('NaN'), 'no undefined/NaN in the SVG')
}

// ---------- ornaments ----------
test('every title style renders, embeds the font and is labelled', () => {
  const css = "@font-face{font-family:'CardFont';src:url(data:font/woff2;base64,AAA)}"
  for (const style of TITLE_STYLES) {
    const svg = renderTitle({ text: 'Experience', style, palette, fontCss: css })
    wellFormed(svg)
    assert.ok(svg.includes('>EXPERIENCE<'), `${style}: uppercase text`)
    assert.ok(svg.includes('aria-label="Experience"'), `${style}: accessible label`)
    assert.ok(svg.includes("font-family:'CardFont'"), `${style}: embedded font`)
  }
  assert.ok(renderTitle({ text: 'Mixed', palette, uppercase: false }).includes('>Mixed<'))
  assert.throws(() => renderTitle({ text: 'x', style: 'nope', palette }), /title style/)
})

test('titles size themselves to the text', () => {
  const short = renderTitle({ text: 'Hi', style: 'boxed', palette })
  const long = renderTitle({ text: 'A much longer section title', style: 'boxed', palette })
  const width = (svg) => Number(/width="(\d+)"/.exec(svg)[1])
  assert.ok(width(long) > width(short) * 3)
})

test('every divider style renders as a decorative, full-width SVG', () => {
  for (const style of DIVIDER_STYLES) {
    const svg = renderDivider({ style, palette })
    wellFormed(svg)
    assert.ok(svg.includes('width="1200"'), style)
    assert.ok(svg.includes('aria-hidden="true"'), `${style}: decorative`)
    assert.ok(!renderDivider({ style, palette, animations: false }).includes('@keyframes'), `${style}: no animation when off`)
  }
})

test('typing text animates each line with SMIL and has a static fallback', () => {
  const svg = renderTyping({ lines: 'One\nTwo', palette })
  wellFormed(svg)
  assert.equal((svg.match(/<clipPath/g) || []).length, 2)
  assert.ok(svg.includes('calcMode="discrete"'))
  for (const kt of svg.matchAll(/keyTimes="([^"]+)"/g)) {
    const times = kt[1].split(';').map(Number)
    assert.equal(times[0], 0)
    assert.equal(times[times.length - 1], 1)
    assert.ok(times.every((t, i) => i === 0 || t > times[i - 1]), 'keyTimes increase')
  }
  const still = renderTyping({ lines: 'One\nTwo', palette, animations: false })
  assert.ok(!still.includes('<animate') && still.includes('>One<'))
})

// ---------- projects ----------
test('a project with every block type builds README, SVGs, workflow and config', () => {
  const blocks = BLOCK_TYPES.map((t) => newBlock(t))
  blocks.find((b) => b.type === 'image').src = 'https://example.com/a.png'
  blocks.find((b) => b.type === 'image').alt = 'A picture'
  const p = newProject(blocks, { owner: 'octocat' })
  const build = buildProject(p, { fonts, today: '2026-11-29' })
  assert.deepEqual(build.warnings, [])
  assert.equal(build.files[0].path, 'README.md')
  for (const path of ['assets/banner.svg', 'assets/title-about-me.svg', 'assets/title-about-me-light.svg', 'assets/divider-gradient.svg', 'assets/typing.svg', 'assets/stats.svg', 'assets/streak.svg', WORKFLOW_PATH, CONFIG_PATH]) {
    assert.ok(file(build, path), `has ${path}`)
  }
  for (const f of build.files.filter((f) => f.path.endsWith('.svg'))) wellFormed(f.data)
  const md = build.readme
  assert.ok(md.includes('<source media="(prefers-color-scheme: light)" srcset="assets/title-about-me-light.svg">'))
  assert.ok(md.includes('https://skillicons.dev/icons?i=js,ts'))
  assert.ok(md.includes('https://img.shields.io/badge/GitHub-181717'), 'github badge filled from the owner')
  assert.ok(md.includes('href="https://github.com/octocat"'))
  assert.ok(md.includes('alt="Made with Readme Editor"'))
  assert.ok(build.dynamic)
  assert.equal(`${build.chunks.map((c) => c.md).join('\n\n')}\n`, md, 'chunks rebuild the README exactly')
  assert.ok(build.chunks.every((c) => c.ids.length >= 1))
})

test('half-width stats and streak share one row', () => {
  const p = newProject([newBlock('stats', { layout: 'stats' }), newBlock('streak')])
  const { readme, chunks } = buildProject(p, { fonts, today: '2026-11-29' })
  assert.match(readme, /<p align="center">\n {2}<img src="assets\/stats\.svg"[^\n]*width="49%">\n {2}<img src="assets\/streak\.svg"[^\n]*width="49%">\n<\/p>/)
  assert.equal(chunks[0].ids.length, 2)
})

test('the workflow uses the Action, commits once and passes unknown themes as colors', () => {
  const p = newProject([newBlock('stats')], { style: { theme: 'medieval', theme_light: '', font: 'anton', accent: '', animations: true, uppercase: true, madeWith: false } })
  const yaml = file(buildProject(p, { fonts }), WORKFLOW_PATH).data
  assert.ok(yaml.includes(`uses: ${ACTION_REF}`))
  assert.ok(yaml.includes("theme: 'glow'"), 'falls back to a theme the Action knows')
  assert.ok(yaml.includes(`background: '${THEMES.medieval.background}'`))
  assert.ok(yaml.includes(`accent: '${THEMES.medieval.accent}'`))
  assert.ok(yaml.includes("output: 'assets/stats.svg'"))
  assert.ok(yaml.includes("commit: 'false'"))
  assert.equal((yaml.match(/git push/g) || []).length, 1)
  const known = file(buildProject(newProject([newBlock('stats')], { style: { theme: 'nord' } }), { fonts }), WORKFLOW_PATH).data
  assert.ok(known.includes("theme: 'nord'") && !known.includes('background:'))
})

test('no workflow without dynamic cards; the badge can be turned off', () => {
  const p = newProject([newBlock('title'), newBlock('text')], { style: { madeWith: false } })
  const build = buildProject(p, { fonts })
  assert.ok(!file(build, WORKFLOW_PATH))
  assert.ok(!build.readme.includes('Made with Readme Editor'))
  assert.equal(build.dynamic, false)
})

test('organization READMEs go in profile/ and skip the streak', () => {
  const p = newProject([newBlock('banner', { name: 'Acme' }), newBlock('streak'), newBlock('stats')], { target: 'org', owner: 'acme' })
  const build = buildProject(p, { fonts })
  assert.ok(file(build, 'profile/README.md'))
  assert.ok(file(build, 'profile/assets/banner.svg'))
  assert.ok(build.readme.includes('src="assets/banner.svg"'), 'paths relative to profile/README.md')
  assert.ok(file(build, WORKFLOW_PATH).data.includes("output: 'profile/assets/stats.svg'"))
  assert.ok(!file(build, 'profile/assets/streak.svg'))
  assert.ok(build.warnings.some((w) => /streak/.test(w.message)))
})

test('project READMEs keep their images under .github/readme', () => {
  const build = buildProject(newProject([newBlock('divider')], { target: 'project' }), { fonts })
  assert.ok(file(build, '.github/readme/divider-gradient.svg'))
  assert.ok(build.readme.includes('src=".github/readme/divider-gradient.svg"'))
})

test('a light theme adds light copies of the banner and dividers', () => {
  const p = newProject([newBlock('banner'), newBlock('divider'), newBlock('divider')], { style: { theme: 'glow', theme_light: 'paper' } })
  const build = buildProject(p, { fonts })
  assert.ok(file(build, 'assets/banner-light.svg').data.includes(THEMES.paper.background))
  assert.ok(file(build, 'assets/divider-gradient-light.svg'))
  assert.equal(build.files.filter((f) => /divider-gradient\.svg$/.test(f.path)).length, 1, 'same divider style shared')
})

test('uploaded images become files and keep a warning-free alt text', () => {
  const png = 'data:image/png;base64,iVBORw0KGgo='
  const p = newProject([newBlock('image', { data: png, fileName: 'My Photo.PNG', alt: 'Me' }), newBlock('image')])
  const build = buildProject(p, { fonts })
  const img = file(build, 'assets/images/my-photo.png')
  assert.ok(img && img.data instanceof Uint8Array && img.data[1] === 0x50)
  assert.ok(build.readme.includes('src="assets/images/my-photo.png"'))
  assert.equal(build.warnings.length, 1, 'the empty image block warns')
  assert.equal(exportable(p).blocks[0].data, '', 'image data is not duplicated in the config')
})

test('a broken block becomes a warning instead of breaking the build', () => {
  const p = newProject([newBlock('banner', { effects: 'lasers' }), newBlock('text')])
  const build = buildProject(p, { fonts })
  assert.ok(build.warnings[0].message.includes('lasers'))
  assert.ok(build.readme.includes("Hi! I'm a developer"))
})

test('normalizeProject drops unknown data and repairs the style', () => {
  const p = normalizeProject({ target: 'nope', style: { theme: 'nope', font: 'comic', accent: 'red' }, blocks: [{ type: 'evil' }, { type: 'text', markdown: 'x' }, null] })
  assert.equal(p.target, 'profile')
  assert.equal(p.style.theme, 'glow')
  assert.equal(p.style.font, 'bebas-neue')
  assert.equal(p.style.accent, '')
  assert.equal(p.blocks.length, 1)
  assert.ok(p.blocks[0].id)
  assert.deepEqual(fontsUsed(newProject([newBlock('title', { font: 'oswald' })])), ['bebas-neue', 'oswald'])
  assert.equal(slug('Olá, Mundo!'), 'ola-mundo')
})

test('the setup guide explains where files go and the workflow permission', () => {
  const guide = setupGuide(newProject([], { owner: 'octocat' }), { dynamic: true })
  assert.ok(guide.includes('octocat/octocat'))
  assert.ok(guide.includes('Read and write permissions'))
})

// ---------- templates ----------
test('every template builds without errors', () => {
  for (const t of TEMPLATES) {
    const build = buildProject({ ...t.build(), owner: 'octocat' }, { fonts, today: '2026-11-29' })
    const errors = build.warnings.filter((w) => !/link/.test(w.message))
    assert.deepEqual(errors, [], t.id)
    assert.ok(build.readme.length > 100, t.id)
  }
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length, 'unique ids')
  assert.ok(PREMIUM.every((p) => !TEMPLATES.some((t) => t.id === p.id)))
  const a = TEMPLATES[0].build()
  const b = TEMPLATES[0].build()
  assert.notEqual(a.blocks[0].id, b.blocks[0].id, 'fresh ids each time')
})

test('registerThemes adds valid new themes only', () => {
  const added = registerThemes({
    glow: { name: 'Fake', background: '#000000', text: '#000000', muted: '#000000', accent: '#000000', glowPrimary: '#000000', glowSecondary: '#000000' },
    'test-pro': { name: 'Test Pro', background: '#000000', text: '#ffffff', muted: '#888888', accent: '#ff0000', glowPrimary: '#ff0000', glowSecondary: '#00ff00' },
    broken: { name: 'Broken', background: 'red' },
  })
  assert.deepEqual(added, ['test-pro'])
  assert.equal(THEMES.glow.name, 'Glow')
  assert.equal(THEMES['test-pro'].premium, true)
  delete THEMES['test-pro']
})

// ---------- zip ----------
test('zip archives round-trip with correct CRCs', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926)
  const files = [
    { path: 'README.md', data: '# Hi ✨' },
    { path: 'assets/a.bin', data: new Uint8Array([0, 1, 2, 255]) },
  ]
  const zip = makeZip(files, new Date(2026, 10, 29, 12, 0, 0))
  assert.equal(new DataView(zip.buffer).getUint32(zip.length - 22, true), 0x06054b50)
  const entries = readZip(zip)
  assert.deepEqual(entries.map((e) => e.path), ['README.md', 'assets/a.bin'])
  assert.equal(new TextDecoder().decode(entries[0].data), '# Hi ✨')
  assert.deepEqual([...entries[1].data], [0, 1, 2, 255])
  for (const e of entries) assert.equal(e.crc, crc32(e.data))
})

// ---------- markdown ----------
test('markdown renders the GitHub basics', () => {
  const html = markdownToHtml('# Hi 👋\n\n**b** *i* `c` ~~s~~ [l](https://x.dev) ![a](img.png)\n\n- [x] done\n- todo\n\n1. one\n\n> [!TIP]\n> tip\n\n| a | b |\n|:-|-:|\n| 1 | 2 |\n\n```js\n1 < 2\n```\n\n---', { resolve: (u) => (u === 'img.png' ? 'blob:img' : u) })
  for (const s of ['<h1 id="hi-">', '<strong>b</strong>', '<em>i</em>', '<code>c</code>', '<del>s</del>', '<a href="https://x.dev">l</a>', '<img src="blob:img" alt="a">', 'checked', '<ol><li>one</li></ol>', 'markdown-alert-tip', '<th align="left">a</th>', '1 &lt; 2', '<hr>']) {
    assert.ok(html.includes(s), s)
  }
  assert.ok(markdownToHtml('<p align="center">\n  <img src="assets/x.svg">\n</p>', { resolve: (u) => `R:${u}` }).includes('src="R:assets/x.svg"'))
  assert.equal(anchor('About me!'), 'about-me')
})

// ---------- importer ----------
test('import turns headings into titles and makes URLs absolute', () => {
  const blocks = readmeToBlocks('# Hello\nIntro ![x](img/a.png)\n## Two\n```\n# not a heading\n```', { rawBase: 'https://raw.example/u/u/HEAD/' })
  assert.deepEqual(blocks.map((b) => b.type), ['title', 'text', 'title', 'text'])
  assert.equal(blocks[0].text, 'Hello')
  assert.ok(blocks[1].markdown.includes('https://raw.example/u/u/HEAD/img/a.png'))
  assert.ok(blocks[3].markdown.includes('# not a heading'))
  assert.equal(readmeToBlocks('# A\ntext', { titles: false }).length, 1)
  assert.equal(absolutize('<img src="https://x/a.png"> [a](#top)', { rawBase: 'R/' }), '<img src="https://x/a.png"> [a](#top)')
})

// ---------- score ----------
test('profile score rewards a complete profile and explains failures', () => {
  const empty = scoreProfile({ profile: { login: 'x' }, readme: null, repos: [] })
  assert.ok(empty.score < 40)
  assert.equal(empty.checks.find((c) => c.id === 'readme').pass, false)

  const build = buildProject(TEMPLATES.find((t) => t.id === 'neon-portfolio').build(), { fonts })
  const good = scoreProfile({ profile: { login: 'x', name: 'X', bio: 'Dev', blog: 'https://x.dev' }, readme: build.readme, repos: [{ description: 'a' }, { description: 'b' }], broken: [] })
  assert.ok(good.score >= 85, `score ${good.score}`)
  assert.ok(['A', 'A+'].includes(good.grade))

  const fragile = scoreProfile({ profile: {}, readme: '# Hi\n![](https://github-readme-stats.vercel.app/api?username=x)', repos: [] })
  assert.equal(fragile.checks.find((c) => c.id === 'fragile').pass, false)
  assert.equal(fragile.checks.find((c) => c.id === 'alt').pass, false)
  assert.equal(extractImages('<img src="a.svg" alt="" width="100%">')[0].decorative, true)
})

test('bundled fonts are all usable by the ornaments', () => {
  for (const key of Object.keys(FONTS)) wellFormed(renderTitle({ text: 'Title', palette, fontKey: key }))
})
