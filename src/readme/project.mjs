// Readme Editor projects: a list of blocks plus a global style, turned into README.md and every file it needs.
// Pure functions (no Node.js or DOM APIs): the editor runs them in the browser, the tests run them in Node.
import { demoData, demoStreakData, fontFace, renderCard, resolveOptions } from '../render.mjs'
import { SCENES } from '../scenes.mjs'
import { STREAK_STYLES } from '../streak.mjs'
import { FONTS, LAYOUTS, PATTERNS, THEMES } from '../themes.mjs'
import { DIVIDER_STYLES, GITHUB_LIGHT, renderDivider, renderTitle, renderTyping, TITLE_STYLES } from './ornaments.mjs'

export const APP = 'readme-editor'
export const VERSION = 1
// The GitHub Action that refreshes the dynamic cards. GitHub redirects renamed repositories, so this keeps working
// after readme-cards becomes readme-editor; switch it to 'educoppi/readme-editor@v1' once the rename is done.
export const ACTION_REF = 'educoppi/readme-editor@v1'
export const WORKFLOW_PATH = '.github/workflows/readme-editor.yml'
export const CONFIG_PATH = '.readme-editor.json'
// Themes every published version of the Action knows. Others (new or premium) are sent as explicit colors.
const ACTION_THEMES = ['glow', 'midnight', 'sunset', 'forest', 'ocean', 'mono', 'dracula', 'nord', 'tokyo-night', 'catppuccin', 'gruvbox', 'paper', 'snow', 'catppuccin-latte']

// ---------- targets ----------
export const TARGETS = {
  profile: {
    name: 'Profile README',
    hint: 'Shown on your GitHub profile. Lives in the public repository named exactly like your username.',
    readme: 'README.md',
    assets: 'assets',
    ref: 'assets',
    repo: (owner) => owner,
  },
  project: {
    name: 'Project README',
    hint: 'The front page of any repository: badges, install, usage and contributing sections.',
    readme: 'README.md',
    assets: '.github/readme',
    ref: '.github/readme',
    repo: (owner, repo) => repo,
  },
  org: {
    name: 'Organization README',
    hint: "Shown on your organization's page. Lives in profile/README.md of the organization's .github repository.",
    readme: 'profile/README.md',
    assets: 'profile/assets',
    ref: 'assets',
    repo: () => '.github',
  },
}

// ---------- blocks ----------
export const SOCIALS = {
  github: { label: 'GitHub', color: '181717', logo: 'github', url: (v) => `https://github.com/${v}` },
  linkedin: { label: 'LinkedIn', color: '0A66C2', logo: '', url: (v) => `https://www.linkedin.com/in/${v}` },
  x: { label: 'X', color: '000000', logo: 'x', url: (v) => `https://x.com/${v}` },
  bluesky: { label: 'Bluesky', color: '0285FF', logo: 'bluesky', url: (v) => `https://bsky.app/profile/${v}` },
  youtube: { label: 'YouTube', color: 'FF0000', logo: 'youtube', url: (v) => `https://www.youtube.com/@${v.replace(/^@/, '')}` },
  instagram: { label: 'Instagram', color: 'E4405F', logo: 'instagram', url: (v) => `https://www.instagram.com/${v}` },
  devto: { label: 'dev.to', color: '0A0A0A', logo: 'devdotto', url: (v) => `https://dev.to/${v}` },
  discord: { label: 'Discord', color: '5865F2', logo: 'discord', url: (v) => v },
  email: { label: 'Email', color: 'EA4335', logo: 'gmail', url: (v) => `mailto:${v}` },
  website: { label: 'Website', color: '', logo: '', url: (v) => (/^https?:/.test(v) ? v : `https://${v}`) },
}

export const BLOCKS = {
  banner: {
    name: 'Banner',
    desc: 'Profile header with your name, title and an animated scene.',
    defaults: () => ({ name: '', title: 'Software Developer', subtitle: 'Building things for the web', align: 'center', uppercase: true, scene: 'none', effects: '', pattern: 'dots', glow: true, border: true }),
  },
  title: {
    name: 'Section title',
    desc: 'A heading in any bundled font, as an SVG (GitHub cannot change fonts otherwise).',
    defaults: () => ({ text: 'About me', style: 'underline', align: 'left', font: '' }),
  },
  divider: {
    name: 'Divider',
    desc: 'A full-width line between sections.',
    defaults: () => ({ style: 'gradient' }),
  },
  text: {
    name: 'Text',
    desc: 'Markdown: paragraphs, lists, links, code, tables.',
    defaults: () => ({ markdown: "Hi! I'm a developer who loves building useful things.\n\n- 🔭 Working on **something cool**\n- 🌱 Learning **TypeScript**\n- 💬 Ask me about **web development**", align: 'left' }),
  },
  typing: {
    name: 'Typing text',
    desc: 'Lines that type and erase themselves.',
    defaults: () => ({ lines: 'Full-stack developer\nOpen source enthusiast\nAlways learning', align: 'center', color: 'accent', font: '' }),
  },
  image: {
    name: 'Image',
    desc: 'Upload a picture or GIF, or link one.',
    defaults: () => ({ src: '', data: '', fileName: '', alt: '', width: '100%', align: 'center', link: '' }),
  },
  stats: {
    name: 'GitHub stats',
    desc: 'Stars, repositories, followers and top languages. Updated daily by a workflow in your repository.',
    dynamic: true,
    defaults: () => ({ layout: 'full', langs_count: '5', exclude_langs: '', title_stats: 'GitHub Stats', title_langs: 'Most Used Languages', number_format: 'full', scene: 'none', effects: '', pattern: 'dots' }),
  },
  streak: {
    name: 'Contribution streak',
    desc: 'Total contributions, current and longest streak. Updated daily by a workflow in your repository.',
    dynamic: true,
    defaults: () => ({ streak_style: 'ring', date_locale: 'en-US', pattern: 'dots' }),
  },
  techstack: {
    name: 'Tech stack',
    desc: 'Technology icons from skillicons.dev.',
    defaults: () => ({ icons: 'js,ts,react,nodejs,python,docker,git,vscode', perline: '8' }),
  },
  socials: {
    name: 'Social links',
    desc: 'Contact badges from shields.io.',
    defaults: () => ({ links: [{ kind: 'github', value: '' }, { kind: 'linkedin', value: '' }, { kind: 'email', value: '' }], badge: 'for-the-badge' }),
  },
  spacer: {
    name: 'Spacer',
    desc: 'Extra vertical space.',
    defaults: () => ({ lines: 1 }),
  },
}
export const BLOCK_TYPES = Object.keys(BLOCKS)
export const ALIGNS = ['left', 'center', 'right']

let seq = 0
export const newId = () => `b${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`

export function newBlock(type, props = {}) {
  if (!BLOCKS[type]) throw new Error(`unknown block type "${type}"`)
  return { id: newId(), type, ...BLOCKS[type].defaults(), ...props }
}

export const DEFAULT_STYLE = { theme: 'glow', theme_light: '', font: 'bebas-neue', accent: '', animations: true, uppercase: true, madeWith: true }

export function newProject(blocks = [], extra = {}) {
  return { app: APP, version: VERSION, target: 'profile', owner: '', repo: '', style: { ...DEFAULT_STYLE }, blocks, ...extra }
}

/** Fills missing fields and drops anything unknown, so a project from localStorage or a repository is safe to use. */
export function normalizeProject(raw) {
  const p = raw && typeof raw === 'object' ? raw : {}
  const style = { ...DEFAULT_STYLE, ...(p.style || {}) }
  if (!THEMES[style.theme]) style.theme = DEFAULT_STYLE.theme
  if (style.theme_light && !THEMES[style.theme_light]) style.theme_light = ''
  if (!FONTS[style.font]) style.font = DEFAULT_STYLE.font
  if (style.accent && !/^#[0-9a-f]{6}$/i.test(style.accent)) style.accent = ''
  const blocks = (Array.isArray(p.blocks) ? p.blocks : [])
    .filter((b) => b && BLOCKS[b.type])
    .map((b) => ({ ...BLOCKS[b.type].defaults(), ...b, id: typeof b.id === 'string' && b.id ? b.id : newId() }))
  return {
    app: APP,
    version: VERSION,
    target: TARGETS[p.target] ? p.target : 'profile',
    owner: typeof p.owner === 'string' ? p.owner : '',
    repo: typeof p.repo === 'string' ? p.repo : '',
    style,
    blocks,
  }
}

// ---------- helpers ----------
const attr = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const slug = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'title'

const wrapAlign = (align, html) => `<p align="${ALIGNS.includes(align) ? align : 'center'}">\n  ${html}\n</p>`

/** <picture> that GitHub switches with its own light/dark setting; a plain <img> when there is no light copy. */
export function picture(dark, light, alt, extra = '') {
  const img = `<img src="${attr(dark)}" alt="${attr(alt)}"${extra}>`
  if (!light) return img
  return `<picture>\n    <source media="(prefers-color-scheme: dark)" srcset="${attr(dark)}">\n    <source media="(prefers-color-scheme: light)" srcset="${attr(light)}">\n    ${img}\n  </picture>`
}

/** Theme, light theme, font and accent of the project, resolved once. */
export function resolveStyle(style = DEFAULT_STYLE) {
  const s = { ...DEFAULT_STYLE, ...style }
  const base = resolveOptions({ card: 'header', name: 'x', theme: s.theme, accent: s.accent, font: s.font })
  const light = s.theme_light ? resolveOptions({ card: 'header', name: 'x', theme: s.theme_light, accent: '', font: s.font }).palette : null
  const dark = base.palette
  // Transparent ornaments (titles, dividers, typing) sit right on GitHub's page, so their text must suit each mode.
  const onDark = dark.dark ? dark : { ...dark, text: '#e6edf3', muted: '#9198a1' }
  const onLight = light || { ...dark, ...GITHUB_LIGHT }
  return { s, dark, light, onDark, onLight, fontKey: base.fontKey, fontWeight: base.fontWeight, fontScale: base.fontScale }
}

function fontCssFor(fonts, key) {
  const b64 = fonts?.[key]
  return b64 ? fontFace(b64, 'woff2', FONTS[key].weight) : ''
}

/** Font keys a project needs embedded (so the browser can load them before building). */
export function fontsUsed(project) {
  const keys = new Set([project.style?.font || DEFAULT_STYLE.font])
  for (const b of project.blocks || []) if (b.font && FONTS[b.font]) keys.add(b.font)
  return [...keys]
}

function dataUrlBytes(dataUrl) {
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(dataUrl || '')
  if (!m) return null
  const raw = m[2] ? atob(m[3]) : decodeURIComponent(m[3])
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i) & 0xff
  return { mime: m[1] || 'application/octet-stream', bytes }
}

const yaml = (v) => `'${String(v).replace(/'/g, "''")}'`

// ---------- build ----------
/**
 * Turns a project into the files of a repository.
 * @param project  a normalized project
 * @param ctx.fonts      { fontKey: base64 woff2 } for every key in fontsUsed(project)
 * @param ctx.statsData  data for the first stats SVG (the workflow replaces it with real numbers)
 * @param ctx.streakData data for the first streak SVG
 * @param ctx.siteUrl    link for the "Made with" badge
 * @param ctx.today      YYYY-MM-DD for the sample streak
 * @returns { readme, files: [{ path, data, kind, note, blockId }], warnings }
 */
export function buildProject(project, ctx = {}) {
  const p = normalizeProject(project)
  const target = TARGETS[p.target]
  const st = resolveStyle(p.style)
  const fonts = ctx.fonts || {}
  const files = []
  const warnings = []
  const used = new Set()
  const unique = (name) => {
    let n = name
    for (let i = 2; used.has(n); i++) n = name.replace(/(\.\w+)$/, `-${i}$1`)
    used.add(n)
    return n
  }
  const add = (name, data, kind, note, blockId) => {
    files.push({ path: `${target.assets}/${name}`, data, kind, note, blockId })
    return `${target.ref}/${name}`
  }
  const fontOf = (key) => {
    const k = key && FONTS[key] ? key : st.fontKey
    return { fontKey: k, fontWeight: FONTS[k].weight, fontScale: k === st.fontKey ? st.fontScale : FONTS[k].scale, fontCss: fontCssFor(fonts, k) }
  }
  // A light copy only when it would look different.
  const needsLight = (b) => b.type === 'title' || b.type === 'typing' || Boolean(st.light)

  const dividerCache = new Map()
  const steps = []
  const chunks = []
  const chunkIds = []
  const emit = (id, md) => {
    chunks.push(md)
    chunkIds.push([id])
  }
  let halfIds = []
  let pendingHalves = []
  const flushHalves = () => {
    if (pendingHalves.length) {
      chunks.push(`<p align="center">\n  ${pendingHalves.join('\n  ')}\n</p>`)
      chunkIds.push(halfIds)
    }
    pendingHalves = []
    halfIds = []
  }

  for (const b of p.blocks) {
    const isHalf = (b.type === 'stats' && b.layout !== 'full') || b.type === 'streak'
    if (!isHalf) flushHalves()
    try {
      if (b.type === 'banner') {
        const opts = (theme) =>
          resolveOptions(
            {
              card: 'header',
              theme,
              accent: theme === p.style.theme ? p.style.accent : '',
              font: p.style.font,
              name: b.name,
              title: b.title,
              subtitle: b.subtitle,
              align: b.align === 'left' ? 'left' : 'center',
              uppercase: String(b.uppercase !== false),
              scene: SCENES.includes(b.scene) ? b.scene : 'none',
              effects: b.effects,
              pattern: PATTERNS.includes(b.pattern) ? b.pattern : 'dots',
              glow: String(b.glow !== false),
              hide_border: String(b.border === false),
              animations: String(p.style.animations !== false),
            },
            { username: p.owner || 'Your Name' },
          )
        const css = fontCssFor(fonts, st.fontKey)
        const name = unique('banner.svg')
        const dark = add(name, renderCard(null, opts(p.style.theme), css), 'svg', 'Profile banner', b.id)
        const light = st.light ? add(unique('banner-light.svg'), renderCard(null, opts(p.style.theme_light), css), 'svg', 'Profile banner (light mode)', b.id) : ''
        const alt = [b.name || p.owner, b.title].filter(Boolean).join(' — ') || 'Banner'
        emit(b.id, wrapAlign('center', picture(dark, light, alt, ' width="100%"')))
      } else if (b.type === 'title') {
        const style = TITLE_STYLES.includes(b.style) ? b.style : 'underline'
        const f = fontOf(b.font)
        const common = { text: b.text, style, ...f, uppercase: p.style.uppercase !== false, animations: p.style.animations !== false }
        const base = `title-${slug(b.text)}`
        const dark = add(unique(`${base}.svg`), renderTitle({ ...common, palette: st.onDark }), 'svg', `Title “${b.text}”`, b.id)
        const light = add(unique(`${base}-light.svg`), renderTitle({ ...common, palette: st.onLight }), 'svg', `Title “${b.text}” (light mode)`, b.id)
        emit(b.id, wrapAlign(b.align, picture(dark, light, b.text || 'Title')))
      } else if (b.type === 'divider') {
        const style = DIVIDER_STYLES.includes(b.style) ? b.style : 'gradient'
        if (!dividerCache.has(style)) {
          const anim = p.style.animations !== false
          const dark = add(unique(`divider-${style}.svg`), renderDivider({ style, palette: st.onDark, animations: anim }), 'svg', `Divider (${style})`, b.id)
          const light = st.light ? add(unique(`divider-${style}-light.svg`), renderDivider({ style, palette: st.onLight, animations: anim }), 'svg', `Divider (${style}, light mode)`, b.id) : ''
          dividerCache.set(style, [dark, light])
        }
        const [dark, light] = dividerCache.get(style)
        emit(b.id, wrapAlign('center', picture(dark, light, '', ' width="100%"')))
      } else if (b.type === 'text') {
        const md = String(b.markdown || '').trim()
        if (!md) continue
        emit(b.id, b.align === 'center' || b.align === 'right' ? `<div align="${b.align}">\n\n${md}\n\n</div>` : md)
      } else if (b.type === 'typing') {
        const f = fontOf(b.font)
        const common = { lines: b.lines, ...f, align: b.align === 'left' ? 'left' : 'center', colored: b.color === 'text' ? 'text' : 'accent', animations: p.style.animations !== false }
        const name = unique('typing.svg')
        const dark = add(name, renderTyping({ ...common, palette: st.onDark }), 'svg', 'Typing text', b.id)
        const light = needsLight(b) ? add(unique(name.replace('.svg', '-light.svg')), renderTyping({ ...common, palette: st.onLight }), 'svg', 'Typing text (light mode)', b.id) : ''
        const alt = String(b.lines || '').split('\n').map((s) => s.trim()).filter(Boolean).join(' · ')
        emit(b.id, wrapAlign(b.align === 'left' ? 'left' : 'center', picture(dark, light, alt || 'Typing text')))
      } else if (b.type === 'image') {
        let src = String(b.src || '').trim()
        if (b.data) {
          const parsed = dataUrlBytes(b.data)
          if (parsed) {
            const ext = (b.fileName && /\.(\w+)$/.exec(b.fileName)?.[1]) || parsed.mime.split('/')[1]?.replace('svg+xml', 'svg').replace('jpeg', 'jpg') || 'png'
            const base = slug(String(b.fileName || 'image').replace(/\.\w+$/, '')) || 'image'
            src = add(unique(`images/${base}.${ext.toLowerCase()}`), parsed.bytes, 'image', 'Uploaded image', b.id)
          }
        }
        if (!src) {
          warnings.push({ blockId: b.id, message: 'Image block has no picture yet.' })
          continue
        }
        if (!b.alt) warnings.push({ blockId: b.id, message: 'Add alternative text to the image, so screen readers can describe it.' })
        const width = /^\d+(%|px)?$/.test(String(b.width || '').trim()) ? String(b.width).trim().replace(/px$/, '') : ''
        const img = `<img src="${attr(src)}" alt="${attr(b.alt)}"${width ? ` width="${width}"` : ''}>`
        emit(b.id, wrapAlign(b.align, b.link ? `<a href="${attr(b.link)}">${img}</a>` : img))
      } else if (b.type === 'stats' || b.type === 'streak') {
        if (b.type === 'streak' && p.target === 'org') {
          warnings.push({ blockId: b.id, message: 'Organizations have no contribution streak: this block is left out.' })
          continue
        }
        const card = b.type
        const theme = ACTION_THEMES.includes(p.style.theme) ? p.style.theme : 'glow'
        const inputs = { card, theme, font: st.fontKey, animations: String(p.style.animations !== false), pattern: PATTERNS.includes(b.pattern) ? b.pattern : 'dots' }
        if (theme !== p.style.theme || p.style.accent) {
          Object.assign(inputs, {
            background: st.dark.background,
            text_color: st.dark.text,
            muted_color: st.dark.muted,
            accent: st.dark.accent,
            glow_primary: st.dark.glowPrimary,
            glow_secondary: st.dark.glowSecondary,
          })
        }
        if (p.style.theme_light && ACTION_THEMES.includes(p.style.theme_light)) inputs.theme_light = p.style.theme_light
        if (card === 'stats') {
          Object.assign(inputs, {
            layout: LAYOUTS[b.layout] ? b.layout : 'full',
            langs_count: b.langs_count,
            exclude_langs: b.exclude_langs,
            title_stats: b.title_stats,
            title_langs: b.title_langs,
            number_format: b.number_format === 'short' ? 'short' : 'full',
            scene: SCENES.includes(b.scene) ? b.scene : 'none',
            effects: b.effects,
          })
        } else {
          Object.assign(inputs, { streak_style: STREAK_STYLES.includes(b.streak_style) ? b.streak_style : 'ring', date_locale: b.date_locale || 'en-US' })
        }
        const name = unique(`${card}.svg`)
        const output = `${target.assets}/${name}`
        let svg
        try {
          const o = { ...resolveOptions(inputs, { username: p.owner }), light: null }
          const data = card === 'streak' ? ctx.streakData || demoStreakData(ctx.today) : ctx.statsData ? { ...ctx.statsData, languages: ctx.statsData.languages.slice(0, o.langsCount) } : demoData(o.langsCount)
          svg = renderCard(data, o, fontCssFor(fonts, st.fontKey))
        } catch (err) {
          warnings.push({ blockId: b.id, message: err.message })
          continue
        }
        const ref = add(name, svg, 'svg', card === 'stats' ? 'Stats card · refreshed daily by the workflow' : 'Streak card · refreshed daily by the workflow', b.id)
        steps.push({ card, output, inputs })
        const alt = card === 'stats' ? 'GitHub stats' : 'GitHub contribution streak'
        const width = card === 'stats' && inputs.layout === 'full' ? '100%' : '49%'
        const img = `<img src="${attr(ref)}" alt="${alt}" width="${width}">`
        if (isHalf) {
          pendingHalves.push(img)
          halfIds.push(b.id)
          if (pendingHalves.length === 2) flushHalves()
        } else emit(b.id, wrapAlign('center', img))
      } else if (b.type === 'techstack') {
        const icons = String(b.icons || '')
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter((s) => /^[a-z0-9-]+$/.test(s))
        if (!icons.length) continue
        const perline = Math.min(Math.max(Number(b.perline) || 8, 1), 20)
        const url = (theme) => `https://skillicons.dev/icons?i=${icons.join(',')}&perline=${perline}&theme=${theme}`
        emit(b.id, wrapAlign('center', `<a href="https://skillicons.dev">\n  ${picture(url('dark'), url('light'), icons.join(', '))}\n  </a>`))
      } else if (b.type === 'socials') {
        const style = ['for-the-badge', 'flat', 'flat-square', 'plastic', 'social'].includes(b.badge) ? b.badge : 'for-the-badge'
        const badges = (Array.isArray(b.links) ? b.links : [])
          .filter((l) => SOCIALS[l?.kind] && String(l.value || (l.kind === 'github' ? p.owner : '')).trim())
          .map((l) => {
            const s = SOCIALS[l.kind]
            const value = String(l.value || (l.kind === 'github' ? p.owner : '')).trim()
            const href = /^(https?:|mailto:)/.test(value) ? value : s.url(value)
            const color = s.color || st.dark.accent.slice(1)
            const label = encodeURIComponent(s.label).replace(/-/g, '--')
            const logo = s.logo ? `&logo=${s.logo}&logoColor=white` : ''
            return `<a href="${attr(href)}"><img src="https://img.shields.io/badge/${label}-${color}?style=${style}${logo}" alt="${attr(s.label)}"></a>`
          })
        if (!badges.length) {
          warnings.push({ blockId: b.id, message: 'Fill in at least one link.' })
          continue
        }
        emit(b.id, wrapAlign('center', badges.join('\n  ')))
      } else if (b.type === 'spacer') {
        emit(b.id, Array.from({ length: Math.min(Math.max(Number(b.lines) || 1, 1), 6) }, () => '<br>').join('\n'))
      }
    } catch (err) {
      warnings.push({ blockId: b.id, message: err.message })
    }
  }
  flushHalves()

  if (p.style.madeWith !== false) {
    const site = ctx.siteUrl || 'https://educoppi.github.io/readme-editor/'
    const color = st.dark.accent.slice(1)
    chunkIds.push(['made-with'])
    chunks.push(
      `<p align="right">\n  <a href="${attr(site)}?ref=badge"><img src="https://img.shields.io/badge/made_with-Readme_Editor-${color}?style=flat-square" alt="Made with Readme Editor"></a>\n</p>`,
    )
  }

  const readme = `${chunks.join('\n\n')}\n`
  const out = [{ path: target.readme, data: readme, kind: 'readme', note: 'Your README' }, ...files]

  if (steps.length) out.push({ path: WORKFLOW_PATH, data: workflowYaml(steps, target), kind: 'workflow', note: 'Refreshes the stats and streak cards every day' })
  out.push({ path: CONFIG_PATH, data: `${JSON.stringify(exportable(p), null, 2)}\n`, kind: 'config', note: 'Lets you reopen and edit this README later' })
  return { readme, files: out, warnings, dynamic: steps.length > 0, chunks: chunks.map((md, i) => ({ md, ids: chunkIds[i] })) }
}

/** The project as saved in .readme-editor.json: uploaded images are already files, so their data is dropped. */
export function exportable(project) {
  const p = normalizeProject(project)
  return { ...p, blocks: p.blocks.map((b) => (b.type === 'image' && b.data ? { ...b, data: '' } : b)) }
}

export function workflowYaml(steps, target = TARGETS.profile) {
  const stepYaml = steps
    .map(({ card, output, inputs }) => {
      const lines = Object.entries({ ...inputs, output, commit: 'false' })
        .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
        .map(([k, v]) => `          ${k}: ${yaml(String(v).trim())}`)
      return `      - name: ${card === 'stats' ? 'Stats card' : 'Streak card'}\n        uses: ${ACTION_REF}\n        with:\n${lines.join('\n')}`
    })
    .join('\n')
  return `# Made with Readme Editor. Refreshes the cards in ${target.assets}/ every day.
name: Update README cards

on:
  schedule:
    - cron: '17 6 * * *' # every day at 06:17 UTC
  workflow_dispatch:
  push:
    paths: ['${WORKFLOW_PATH}']

permissions:
  contents: write

jobs:
  cards:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${stepYaml}
      - name: Commit the cards
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add -A -- '${target.assets}'
          git diff --cached --quiet || (git commit -m "chore: refresh README cards" && git push)
`
}

/** A short how-to that goes in the .zip. */
export function setupGuide(project, { dynamic = false } = {}) {
  const p = normalizeProject(project)
  const t = TARGETS[p.target]
  const owner = p.owner || '<your-username>'
  const repo = t.repo(owner, p.repo || '<repository>')
  const where = {
    profile: `the **public** repository named exactly like your username: \`${owner}/${owner}\`. Create it at https://github.com/new if needed.`,
    project: `the repository the README is for (\`${owner}/${repo}\`).`,
    org: `your organization's public repository named \`.github\` (\`${owner}/.github\`). The README goes in \`profile/README.md\`.`,
  }[p.target]
  return `# Setting up your README

Made with Readme Editor. Everything in this folder goes into ${where}

## Upload the files

1. Open the repository on GitHub and click **Add file → Upload files**.
2. Drag **everything in this folder** (folders included) into the page. If you only see some folders, use
   \`git\` instead: clone the repository, copy these files in, then \`git add . && git commit -m "New README" && git push\`.
   Hidden folders such as \`.github\` are easy to miss when dragging; \`git\` never misses them.
3. Commit.
${
  dynamic
    ? `
## Turn on the daily cards

The stats/streak cards are refreshed by \`${WORKFLOW_PATH}\`. It runs once by itself after you commit it.

- If it fails with "Permission denied", open **Settings → Actions → General → Workflow permissions**, choose
  **Read and write permissions** and run it again from the **Actions** tab.
- Until it runs, the cards show sample numbers.
`
    : ''
}
## Edit it later

\`${CONFIG_PATH}\` keeps your design. In the editor, choose **Import → From GitHub** and type your username to open it again.
`
}
