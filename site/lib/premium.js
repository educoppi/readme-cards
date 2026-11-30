// Pro pack (open core): the free editor is open source; the Pro themes and templates live outside the public repository
// and arrive from the Cloudflare Worker after it validates a Lemon Squeezy license key.
import { registerThemes } from '../src/themes.mjs'
import { normalizeProject } from '../src/readme/project.mjs'
import { $, CONFIG, esc, toast, track } from './common.js'

const KEY = 'readme-editor:license'
const PACK = 'readme-editor:pack'
let pack = null

export const premiumConfigured = () => Boolean(CONFIG.workerUrl && CONFIG.checkoutUrl)
export const isUnlocked = () => Boolean(pack)
export const premiumTemplate = (id) => {
  const t = pack?.templates?.[id]
  return t ? normalizeProject(structuredClone(t)) : null
}

function apply(data) {
  pack = { themes: data.themes || {}, templates: data.templates || {} }
  registerThemes(pack.themes)
  return pack
}

async function fetchPack(license) {
  const res = await fetch(`${CONFIG.workerUrl.replace(/\/$/, '')}/premium`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ license_key: license }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `License check failed (HTTP ${res.status})`)
  return data
}

/** Loads the pack once per browser session (validated again in each new session). */
export async function loadPremium() {
  const license = localStorage.getItem(KEY)
  if (!license || !CONFIG.workerUrl) return null
  const cached = sessionStorage.getItem(PACK)
  if (cached) {
    try {
      return apply(JSON.parse(cached))
    } catch {}
  }
  try {
    const data = await fetchPack(license)
    sessionStorage.setItem(PACK, JSON.stringify(data))
    return apply(data)
  } catch (err) {
    console.warn('readme-editor: Pro pack not loaded:', err.message)
    return null
  }
}

/** The "Unlock Pro" dialog. Calls onUnlock(pack) after a successful activation. */
export function openUnlock(onUnlock = () => {}) {
  let dlg = $('#pro-dialog')
  if (!dlg) {
    dlg = document.createElement('dialog')
    dlg.id = 'pro-dialog'
    dlg.className = 'modal'
    document.body.append(dlg)
  }
  const ready = premiumConfigured()
  dlg.innerHTML = `<div class="modal-box pro-box">
    <button type="button" class="x" data-close aria-label="Close">×</button>
    <p class="kicker">Readme Editor Pro</p>
    <h2>Unlock the Pro pack</h2>
    <p>Premium themes and complete templates: Royal Gold, Dragonfire, Astral, Cyber Noir and every new pack we release.
    One payment of <b>${esc(CONFIG.proPrice || '$5')}</b>, yours forever. It also keeps this free editor alive. 💜</p>
    ${
      ready
        ? `<a class="btn-primary" href="${esc(CONFIG.checkoutUrl)}" target="_blank" rel="noopener" data-buy>Get Pro · ${esc(CONFIG.proPrice || '$5')}</a>
    <label class="field"><span>Already bought? Paste your license key</span><input name="license" autocomplete="off" spellcheck="false" placeholder="XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX"></label>
    <div class="row"><button type="button" class="btn" data-activate>Activate</button><span class="status" data-status></span></div>`
        : `<p class="note">Pro is opening soon. ${CONFIG.buttondownUser ? 'Join the list below to hear first.' : 'Check back soon!'}</p>
    <form class="newsletter" data-newsletter="pro" hidden><div class="nl-row"><input type="email" name="email" placeholder="you@example.com" required><button type="submit">Notify me</button></div></form>`
    }
  </div>`
  dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close())
  dlg.querySelector('[data-buy]')?.addEventListener('click', () => track('pro_checkout'))
  const nl = dlg.querySelector('[data-newsletter]')
  if (nl && CONFIG.buttondownUser) {
    nl.hidden = false
    nl.action = `https://buttondown.com/api/emails/embed-subscribe/${encodeURIComponent(CONFIG.buttondownUser)}`
    nl.method = 'post'
    nl.target = '_blank'
  }
  dlg.querySelector('[data-activate]')?.addEventListener('click', async (e) => {
    e.preventDefault()
    const input = dlg.querySelector('[name=license]')
    const status = dlg.querySelector('[data-status]')
    const license = input.value.trim()
    if (!license) return input.focus()
    status.textContent = 'Checking…'
    try {
      const data = await fetchPack(license)
      localStorage.setItem(KEY, license)
      sessionStorage.setItem(PACK, JSON.stringify(data))
      apply(data)
      track('pro_activated')
      dlg.close()
      toast('Pro unlocked. Enjoy the new themes and templates! ✨')
      onUnlock(pack)
    } catch (err) {
      status.textContent = err.message
    }
  })
  dlg.showModal()
  track('pro_dialog')
}
