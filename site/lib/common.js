// Helpers shared by every page: config-driven features (ads, newsletter, analytics, links), fonts, toasts,
// a sanitizer for rendered README HTML and small GitHub API helpers.
import { CONFIG } from '../config.js'
import { FONTS } from '../src/themes.mjs'

export { CONFIG }
export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// ---------- toast ----------
let toastTimer = null
export function toast(message, ms = 4200) {
  const el = $('#toast')
  if (!el) return
  el.textContent = message
  el.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('show'), ms)
}

// ---------- fonts (base64, for embedding in SVGs) ----------
const fontCache = {}
export function fontBase64(key) {
  if (!FONTS[key]) return Promise.resolve('')
  if (!fontCache[key]) {
    fontCache[key] = fetch(new URL(`../fonts/${FONTS[key].file}`, import.meta.url))
      .then((r) => {
        if (!r.ok) throw new Error(`font ${key}: HTTP ${r.status}`)
        return r.arrayBuffer()
      })
      .then((buf) => bytesToBase64(new Uint8Array(buf)))
  }
  return fontCache[key]
}
export async function loadFonts(keys) {
  const entries = await Promise.all(keys.map(async (k) => [k, await fontBase64(k)]))
  return Object.fromEntries(entries)
}
export function bytesToBase64(bytes) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
export const svgUrl = (svg) => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))

export function download(name, data, type = 'application/octet-stream') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

// ---------- sanitizer: what GitHub would keep from a README ----------
const ALLOWED = new Set(
  'a abbr b blockquote br code dd del details div dl dt em h1 h2 h3 h4 h5 h6 hr i img input ins kbd li ol p picture pre q s samp small source span strike strong sub summary sup table tbody td tfoot th thead tr tt u ul var video center figure figcaption'.split(' '),
)
const ATTRS = new Set('align alt href src srcset media title width height colspan rowspan open id class type checked disabled start dir lang name valign border cellpadding cellspacing'.split(' '))
export function sanitize(html) {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const walk = (node) => {
    for (const el of [...node.children]) {
      const tag = el.tagName.toLowerCase()
      if (!ALLOWED.has(tag)) {
        if (['script', 'style', 'iframe', 'object', 'embed', 'form', 'link', 'meta', 'base', 'svg', 'math', 'template', 'noscript', 'textarea', 'select', 'button'].includes(tag)) el.remove()
        else {
          walk(el)
          el.replaceWith(...el.childNodes)
        }
        continue
      }
      for (const a of [...el.attributes]) {
        const name = a.name.toLowerCase()
        const value = a.value.trim()
        if (!ATTRS.has(name) || ((name === 'href' || name === 'src') && /^(javascript|vbscript|data:text)/i.test(value))) el.removeAttribute(a.name)
      }
      if (tag === 'input' && el.getAttribute('type') !== 'checkbox') el.remove()
      if (tag === 'input') el.setAttribute('disabled', '')
      if (tag === 'a' && /^https?:/i.test(el.getAttribute('href') || '')) {
        el.setAttribute('target', '_blank')
        el.setAttribute('rel', 'noopener nofollow')
      }
      walk(el)
    }
  }
  walk(doc.body)
  return doc.body.innerHTML
}

// ---------- GitHub API (anonymous unless a token is given) ----------
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export async function gh(path, { token, method = 'GET', body } = {}) {
  const headers = { Accept: 'application/vnd.github+json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch(path.startsWith('http') ? path : `https://api.github.com${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined })
  if (!res.ok) {
    let msg = res.statusText
    try {
      msg = (await res.json()).message || msg
    } catch {}
    throw new HttpError(res.status, msg)
  }
  return res.status === 204 ? null : res.json()
}
export async function rawFile(owner, repo, path) {
  const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path}`, { cache: 'no-store' })
  if (res.status === 404) return null
  if (!res.ok) throw new HttpError(res.status, res.statusText)
  return res.text()
}
export const validUser = (u) => /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(u || '')
export function apiErrorText(err, user = '') {
  if (err.status === 404) return `GitHub user "${user}" was not found.`
  if (err.status === 403 || err.status === 429) return 'GitHub limits anonymous requests to 60 per hour. Try again in a few minutes.'
  return `Could not reach GitHub (${err.message}).`
}

// ---------- product events (Cloudflare Worker -> Analytics Engine) ----------
export function track(event, props = {}) {
  if (!CONFIG.workerUrl) return
  try {
    const body = JSON.stringify({ event, props, page: location.pathname.split('/').pop() || 'index.html' })
    navigator.sendBeacon?.(`${CONFIG.workerUrl.replace(/\/$/, '')}/e`, new Blob([body], { type: 'text/plain' }))
  } catch {}
}

// ---------- config-driven page features ----------
function analytics() {
  if (!CONFIG.cfAnalyticsToken || document.querySelector('script[data-cf-beacon]')) return
  const s = document.createElement('script')
  s.defer = true
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js'
  s.dataset.cfBeacon = JSON.stringify({ token: CONFIG.cfAnalyticsToken })
  document.head.append(s)
}

function ads() {
  const slots = $$('.ad-slot')
  const client = CONFIG.adsense?.client
  if (!client || !slots.length) {
    slots.forEach((s) => s.remove())
    return
  }
  const s = document.createElement('script')
  s.async = true
  s.crossOrigin = 'anonymous'
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
  document.head.append(s)
  for (const slot of slots) {
    const id = CONFIG.adsense.slots?.[slot.dataset.slot]
    if (!id) {
      slot.remove()
      continue
    }
    slot.innerHTML = `<span class="ad-label">Advertisement</span><ins class="adsbygoogle" style="display:block" data-ad-client="${esc(client)}" data-ad-slot="${esc(id)}" data-ad-format="auto" data-full-width-responsive="true"></ins>`
    ;(window.adsbygoogle = window.adsbygoogle || []).push({})
  }
}

function newsletters() {
  const user = CONFIG.buttondownUser
  for (const form of $$('[data-newsletter]')) {
    if (!user) {
      form.remove()
      continue
    }
    form.hidden = false
    form.action = `https://buttondown.com/api/emails/embed-subscribe/${encodeURIComponent(user)}`
    form.method = 'post'
    form.target = '_blank'
    form.addEventListener('submit', () => {
      track('newsletter', { where: form.dataset.newsletter || 'footer' })
      setTimeout(() => toast('Almost there: confirm the email we just sent you.'), 300)
    })
  }
  for (const el of $$('[data-needs-newsletter]')) el.hidden = !user
}

function links() {
  for (const a of $$('[data-cfg-link]')) {
    const url = CONFIG[a.dataset.cfgLink]
    if (url) {
      a.href = url
      a.hidden = false
    } else a.remove()
  }
  for (const el of $$('[data-cfg-show]')) el.hidden = !CONFIG[el.dataset.cfgShow]
  const page = location.pathname.split('/').pop().replace('.html', '') || 'index'
  for (const a of $$('[data-nav]')) if (a.dataset.nav === page || (page === 'index' && location.pathname.includes('/guides/') && a.dataset.nav === 'guides')) a.classList.add('on')
  if (location.pathname.includes('/guides/')) $('[data-nav=guides]')?.classList.add('on')
}

export function initPage() {
  links()
  newsletters()
  ads()
  analytics()
}
