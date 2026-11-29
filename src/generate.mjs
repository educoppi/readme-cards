#!/usr/bin/env node
// readme-cards — generates an animated GitHub stats card (SVG) for your profile README.
// Used by action.yml, but also runs locally:
//   USERNAME=octocat node src/generate.mjs              -> real data (set GITHUB_TOKEN to avoid rate limits)
//   DEMO=1 OUTPUT=preview.svg node src/generate.mjs     -> sample data, no network
// Every visual input of action.yml is read from the env var of the same name in UPPER_CASE (THEME, FONT, ...).
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  demoData,
  demoStreakData,
  fontFace,
  FONT_EXTENSIONS,
  INPUT_DEFAULTS,
  renderCard,
  resolveOptions,
  streakData,
  toPercentages,
} from './render.mjs'
import { FONTS } from './themes.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const env = (name, fallback = '') => {
  const value = process.env[name]
  return value === undefined || value.trim() === '' ? fallback : value.trim()
}

const workspace = env('GITHUB_WORKSPACE', process.cwd())
const fromWorkspace = (p) => (isAbsolute(p) ? p : resolve(workspace, p))

const fontPath = env('FONT_PATH') ? fromWorkspace(env('FONT_PATH')) : ''
const inputs = Object.fromEntries(Object.keys(INPUT_DEFAULTS).map((key) => [key, env(key.toUpperCase())]))
const username = env('USERNAME', env('GITHUB_REPOSITORY_OWNER'))
const options = resolveOptions(inputs, { customFont: Boolean(fontPath), username })

const config = {
  username,
  token: env('GITHUB_TOKEN'),
  output: fromWorkspace(env('OUTPUT', `assets/${options.card}.svg`)),
  exclude: new Set(env('EXCLUDE_LANGS').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)),
  includeForks: env('INCLUDE_FORKS', 'false') === 'true',
  includePrivate: env('INCLUDE_PRIVATE', 'false') === 'true',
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
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'readme-cards' }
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
  if (options.layout !== 'stats') {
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
  }
  console.log(
    `readme-cards: ${repos.length} repositories (${repos.filter((r) => r.private).length} private, ${repos.filter((r) => r.fork).length} forks)`,
  )

  return {
    stats: [repos.reduce((sum, r) => sum + r.stargazers_count, 0), user.public_repos, user.followers, user.following],
    languages: toPercentages(bytes, options.langsCount),
  }
}

// The contribution calendar is only in the GraphQL API, which always needs a token (GITHUB_TOKEN is enough).
async function graphql(query, variables) {
  if (!config.token) throw new Error('The streak card needs a token to read contributions (the default GITHUB_TOKEN of the workflow is enough).')
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.token}`, 'Content-Type': 'application/json', 'User-Agent': 'readme-cards' },
    body: JSON.stringify({ query, variables }),
  })
  if (res.status === 401) throw new Error('The token is invalid or expired (HTTP 401). Create a new one and update the secret.')
  const body = await res.json().catch(() => null)
  if (!res.ok || !body || body.errors) throw new Error(`GitHub GraphQL ${res.status}: ${JSON.stringify(body?.errors ?? body)}`)
  return body.data
}

// One contributionsCollection covers at most a year, so ask for each year since the account was created.
async function fetchStreak() {
  if (!config.username) throw new Error('USERNAME is required (the GitHub user to build the card for).')
  const login = config.username
  const { user } = await graphql('query($login:String!){user(login:$login){createdAt}}', { login })
  if (!user) throw new Error(`GitHub user "${login}" not found.`)
  const now = new Date()
  const firstYear = new Date(user.createdAt).getUTCFullYear()
  const lastYear = now.getUTCFullYear()
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i)
  const days = []
  for (let i = 0; i < years.length; i += 4) {
    const chunk = years.slice(i, i + 4)
    const fields = chunk
      .map((y) => {
        const from = y === firstYear ? user.createdAt : `${y}-01-01T00:00:00Z`
        const to = y === lastYear ? now.toISOString() : `${y}-12-31T23:59:59Z`
        return `y${y}:contributionsCollection(from:"${from}",to:"${to}"){contributionCalendar{weeks{contributionDays{date contributionCount}}}}`
      })
      .join(' ')
    const data = await graphql(`query($login:String!){user(login:$login){${fields}}}`, { login })
    for (const y of chunk) {
      for (const week of data.user[`y${y}`].contributionCalendar.weeks) {
        for (const d of week.contributionDays) days.push({ date: d.date, count: d.contributionCount })
      }
    }
  }
  return streakData(days, now.toISOString().slice(0, 10))
}

// ---------- font ----------
function fontCss() {
  const path = fontPath || join(here, '..', 'fonts', FONTS[options.fontKey].file)
  const ext = extname(path).slice(1).toLowerCase()
  if (!FONT_EXTENSIONS.includes(ext)) throw new Error(`FONT_PATH must be a .ttf, .otf, .woff or .woff2 file, got "${path}"`)
  return fontFace(readFileSync(path).toString('base64'), ext, options.fontWeight)
}

async function loadData() {
  if (options.card === 'header') return null // static: no API calls
  if (options.card === 'streak') return config.demo ? demoStreakData() : fetchStreak()
  return config.demo ? demoData(options.langsCount) : fetchData()
}
const data = await loadData()
mkdirSync(dirname(config.output), { recursive: true })
writeFileSync(config.output, renderCard(data, options, fontCss()))
console.log(`readme-cards: wrote ${config.output}`)
if (data) console.log(JSON.stringify({ ...data, days: undefined }))
if (process.env.GITHUB_OUTPUT) {
  const file = relative(workspace, config.output).split('\\').join('/')
  appendFileSync(process.env.GITHUB_OUTPUT, `path=${config.output}\nfile=${file}\n`)
}
