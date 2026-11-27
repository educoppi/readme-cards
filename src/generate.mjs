#!/usr/bin/env node
// readme-stats — generates an animated GitHub stats card (SVG) for your profile README.
// Used by action.yml, but also runs locally:
//   USERNAME=octocat node src/generate.mjs              -> real data (set GITHUB_TOKEN to avoid rate limits)
//   DEMO=1 OUTPUT=preview.svg node src/generate.mjs     -> sample data, no network
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { languageColor } from './colors.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const env = (name, fallback = '') => {
  const value = process.env[name]
  return value === undefined || value.trim() === '' ? fallback : value.trim()
}
const color = (name, fallback) => {
  const value = env(name, fallback)
  if (!/^#?([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) throw new Error(`${name} must be a hex color, got "${value}"`)
  return value.startsWith('#') ? value : `#${value}`
}

function parseLabels(value) {
  const labels = value.split(',').map((s) => s.trim())
  if (labels.length !== 4 || labels.some((l) => !l)) {
    throw new Error(`LABELS needs 4 comma-separated names (stars, repos, followers, following), got "${value}"`)
  }
  return labels
}

const workspace = env('GITHUB_WORKSPACE', process.cwd())
const fromWorkspace = (p) => (isAbsolute(p) ? p : resolve(workspace, p))

const config = {
  username: env('USERNAME', env('GITHUB_REPOSITORY_OWNER')),
  token: env('GITHUB_TOKEN'),
  output: fromWorkspace(env('OUTPUT', 'assets/stats.svg')),
  langsCount: Math.min(Math.max(Number(env('LANGS_COUNT', '5')) || 5, 1), 8),
  exclude: new Set(env('EXCLUDE_LANGS').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)),
  includeForks: env('INCLUDE_FORKS', 'false') === 'true',
  includePrivate: env('INCLUDE_PRIVATE', 'false') === 'true',
  fontPath: env('FONT_PATH') ? fromWorkspace(env('FONT_PATH')) : join(here, '..', 'fonts', 'BebasNeue-Regular.ttf'),
  titleStats: env('TITLE_STATS', 'GitHub Stats'),
  titleLangs: env('TITLE_LANGS', 'Most Used Languages'),
  labels: parseLabels(env('LABELS', 'Stars Earned,Public Repos,Followers,Following')),
  colors: {
    background: color('BACKGROUND', '#141414'),
    text: color('TEXT_COLOR', '#ffffff'),
    muted: color('MUTED_COLOR', '#9a9a9a'),
    accent: color('ACCENT', '#e83151'),
    glowA: color('GLOW_PRIMARY', env('ACCENT', '#e83151')),
    glowB: color('GLOW_SECONDARY', '#147de5'),
  },
  demo: env('DEMO', 'false') !== 'false' && env('DEMO') !== '0',
}

// ---------- data ----------
class ApiError extends Error {
  constructor(status, path, body) {
    super(`GitHub API ${status} on ${path}: ${body}`)
    this.status = status
  }
}

async function api(path) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'readme-stats' }
  if (config.token) headers.Authorization = `Bearer ${config.token}`
  const res = await fetch(`https://api.github.com${path}`, { headers })
  if (res.status === 401 && config.token) {
    throw new Error('The token is invalid or expired (HTTP 401). Create a new one and update the secret.')
  }
  if (!res.ok) throw new ApiError(res.status, path, await res.text())
  return res.json()
}

async function listRepos(base) {
  const repos = []
  const sep = base.includes('?') ? '&' : '?'
  for (let page = 1; ; page++) {
    const batch = await api(`${base}${sep}per_page=100&page=${page}`)
    repos.push(...batch)
    if (batch.length < 100) return repos
  }
}

// Private repos need a personal token of the card's owner: /users/{name}/repos only ever lists public ones,
// while /user/repos lists everything the token's owner can see.
async function ownedRepos() {
  if (!config.includePrivate) {
    return listRepos(`/users/${encodeURIComponent(config.username)}/repos?type=owner`)
  }
  if (!config.token) {
    throw new Error('INCLUDE_PRIVATE needs a personal access token of the card owner (e.g. token: ${{ secrets.STATS_TOKEN }}).')
  }
  let me
  try {
    me = await api('/user')
  } catch (err) {
    if (err.status === undefined) throw err
    throw new Error(
      `INCLUDE_PRIVATE: could not identify the token owner (HTTP ${err.status}). The default GITHUB_TOKEN cannot read private repositories; use a personal access token.`,
    )
  }
  if (me.login.toLowerCase() !== config.username.toLowerCase()) {
    throw new Error(`INCLUDE_PRIVATE: the token belongs to "${me.login}", not to "${config.username}".`)
  }
  return listRepos('/user/repos?affiliation=owner&visibility=all')
}

async function fetchData() {
  if (!config.username) throw new Error('USERNAME is required (the GitHub user to build the card for).')
  const user = await api(`/users/${encodeURIComponent(config.username)}`)
  const repos = await ownedRepos()

  const bytes = {}
  for (const repo of repos.filter((r) => config.includeForks || !r.fork)) {
    let langs
    try {
      langs = await api(`/repos/${repo.full_name}/languages`)
    } catch (err) {
      // never print a private repository's name: Action logs of public repos are public
      if (repo.private) throw new Error(`Could not read the languages of a private repository (HTTP ${err.status ?? '?'}).`)
      throw err
    }
    for (const [lang, size] of Object.entries(langs)) {
      if (!config.exclude.has(lang.toLowerCase())) bytes[lang] = (bytes[lang] || 0) + size
    }
  }
  console.log(
    `readme-stats: ${repos.length} repositories (${repos.filter((r) => r.private).length} private, ${repos.filter((r) => r.fork).length} forks)`,
  )

  return {
    stats: [repos.reduce((sum, r) => sum + r.stargazers_count, 0), user.public_repos, user.followers, user.following],
    languages: toPercentages(bytes),
  }
}

function toPercentages(bytes) {
  const total = Object.values(bytes).reduce((a, b) => a + b, 0) || 1
  return Object.entries(bytes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, config.langsCount)
    .map(([name, size]) => ({ name, pct: (size / total) * 100, color: languageColor(name) }))
}

const DEMO_DATA = {
  stats: [128, 42, 256, 64],
  languages: toPercentages({ JavaScript: 4200, TypeScript: 2600, Java: 1800, CSS: 900, Python: 500 }),
}

// ---------- render ----------
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const FONT_MIME = { '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2' }
const FONT_FORMAT = { '.ttf': 'truetype', '.otf': 'opentype', '.woff': 'woff', '.woff2': 'woff2' }

function fontFace(path) {
  const ext = extname(path).toLowerCase()
  if (!FONT_MIME[ext]) throw new Error(`FONT_PATH must be a .ttf, .otf, .woff or .woff2 file, got "${path}"`)
  const data = readFileSync(path).toString('base64')
  return `@font-face{font-family:'CardFont';src:url(data:${FONT_MIME[ext]};base64,${data}) format('${FONT_FORMAT[ext]}');}`
}

export function render({ stats: values, languages }) {
  const W = 1200
  const H = 380
  const c = config.colors
  const barX = 650
  const barW = 494
  const rowCount = Math.max(languages.length, 1)
  const langStep = Math.min(46, Math.floor(220 / rowCount))
  const stats = values.map((value, i) => [config.labels[i], value])

  const statRows = stats
    .map(
      ([label, value], i) => `
    <g class="rise" style="animation-delay:${(0.15 + i * 0.1).toFixed(2)}s">
      <text x="56" y="${172 + i * 52}" font-size="18" fill="${c.muted}" letter-spacing="1.5">${esc(label.toUpperCase())}</text>
      <text x="530" y="${174 + i * 52}" font-size="30" fill="${c.text}" text-anchor="end">${Number(value).toLocaleString('en-US')}</text>
    </g>`,
    )
    .join('')

  const langRows = languages
    .map((l, i) => {
      const y = 154 + i * langStep
      const w = Math.max(6, (l.pct / 100) * barW)
      return `
    <g class="rise" style="animation-delay:${(0.2 + i * 0.1).toFixed(2)}s">
      <text x="${barX}" y="${y}" font-size="18" fill="${c.text}" fill-opacity=".86">${esc(l.name.toUpperCase())}</text>
      <text x="${barX + barW}" y="${y}" font-size="16" fill="${c.muted}" text-anchor="end">${l.pct.toFixed(1)}%</text>
    </g>
    <rect x="${barX}" y="${y + 10}" width="${barW}" height="8" rx="4" fill="${c.text}" fill-opacity=".08"/>
    <rect class="bar" style="animation-delay:${(0.35 + i * 0.12).toFixed(2)}s" x="${barX}" y="${y + 10}" width="${w.toFixed(1)}" height="8" rx="4" fill="${l.color}"/>`
    })
    .join('')

  const title = `GitHub stats: ${stats.map(([l, v]) => `${l} ${v}`).join(', ')}. Most used languages: ${
    languages.map((l) => `${l.name} ${l.pct.toFixed(1)}%`).join(', ') || 'none'
  }.`

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t">
<title id="t">${esc(title)}</title>
<defs>
  <style>
    ${fontFace(config.fontPath)}
    text{font-family:'CardFont','Trebuchet MS',sans-serif}
    .glow{animation:pulse 3.5s ease-in-out infinite}
    .glow.b{animation-delay:-1.75s}
    @keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
    .line,.bar{transform-box:fill-box;transform-origin:left;animation:draw 1.2s cubic-bezier(.22,1,.36,1) both}
    @keyframes draw{from{transform:scaleX(0)}}
    .rise{animation:rise 1s cubic-bezier(.22,1,.36,1) both}
    @keyframes rise{from{opacity:0;transform:translateY(10px)}}
    @media (prefers-reduced-motion: reduce){*{animation:none!important}}
  </style>
  <clipPath id="card"><rect width="${W}" height="${H}" rx="24"/></clipPath>
  <radialGradient id="ga" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(160 40) scale(620 400)">
    <stop offset="0" stop-color="${c.glowA}" stop-opacity=".45"/><stop offset="1" stop-color="${c.glowA}" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="gb" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(1060 360) scale(640 420)">
    <stop offset="0" stop-color="${c.glowB}" stop-opacity=".42"/><stop offset="1" stop-color="${c.glowB}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="grad" x1="0" x2="1"><stop offset="0" stop-color="${c.glowA}"/><stop offset="1" stop-color="${c.glowB}"/></linearGradient>
  <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${c.text}" fill-opacity=".05"/></pattern>
</defs>
<g clip-path="url(#card)">
  <rect width="${W}" height="${H}" fill="${c.background}"/>
  <rect width="${W}" height="${H}" fill="url(#dots)"/>
  <rect class="glow" width="${W}" height="${H}" fill="url(#ga)"/>
  <rect class="glow b" width="${W}" height="${H}" fill="url(#gb)"/>

  <text x="56" y="84" font-size="34" fill="${c.text}">${esc(config.titleStats.toUpperCase())}</text>
  <rect class="line" x="56" y="100" width="240" height="4" rx="2" fill="${c.accent}"/>
  ${statRows}

  <rect x="599" y="70" width="1" height="270" fill="${c.text}" fill-opacity=".08"/>

  <text x="${barX}" y="84" font-size="34" fill="${c.text}">${esc(config.titleLangs.toUpperCase())}</text>
  <rect class="line" x="${barX}" y="100" width="340" height="4" rx="2" fill="${c.accent}"/>
  ${langRows}

  <rect y="${H - 4}" width="${W}" height="4" fill="url(#grad)"/>
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="23.5" fill="none" stroke="${c.accent}" stroke-opacity=".35"/>
</svg>
`
}

const data = config.demo ? DEMO_DATA : await fetchData()
mkdirSync(dirname(config.output), { recursive: true })
writeFileSync(config.output, render(data))
console.log(`readme-stats: wrote ${config.output}`)
console.log(JSON.stringify(data))
