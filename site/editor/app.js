// Readme Editor: blocks on the left, a GitHub-like live preview in the middle, the repository's files on the right.
// Everything is built in the browser with the same src/ modules the tests cover; nothing is sent anywhere unless the
// visitor loads their public GitHub data, asks for an exact GitHub render or publishes.
import { toPercentages } from '../src/render.mjs'
import { EFFECTS, SCENES } from '../src/scenes.mjs'
import { STREAK_STYLES } from '../src/streak.mjs'
import { FONTS, LAYOUTS, PATTERNS, THEMES } from '../src/themes.mjs'
import { markdownToHtml } from '../src/readme/markdown.mjs'
import { readmeToBlocks } from '../src/readme/importer.mjs'
import { DIVIDER_STYLES, renderDivider, TITLE_STYLES } from '../src/readme/ornaments.mjs'
import { BLOCKS, buildProject, CONFIG_PATH, fontsUsed, newBlock, newProject, normalizeProject, resolveStyle, setupGuide, SOCIALS, TARGETS } from '../src/readme/project.mjs'
import { templateById } from '../src/readme/templates.mjs'
import { crc32, makeZip } from '../src/readme/zip.mjs'
import { TEXTS } from '../i18n.js'
import { PRESETS } from '../landing.js'
import { $, $$, apiErrorText, CONFIG, download, esc, gh, HttpError, initPage, loadFonts, rawFile, sanitize, svgUrl, toast, track, validUser } from '../lib/common.js'
import { isUnlocked, loadPremium, openUnlock, premiumTemplate } from '../lib/premium.js'
import { finishSignIn, openPublish } from './github.js'

const STORE = 'readme-editor:project'
const L = TEXTS.en
const ICONS = { banner: '🏞️', title: '🔠', divider: '➖', text: '📝', typing: '⌨️', image: '🖼️', stats: '📊', streak: '🔥', techstack: '🧰', socials: '🔗', spacer: '↕️' }
const TITLE_NAMES = { underline: 'Underline', bar: 'Side bar', boxed: 'Boxed', gradient: 'Gradient', lines: 'Center lines', terminal: 'Terminal', ornate: 'Ornate (medieval)' }
const DIVIDER_NAMES = { gradient: 'Gradient', solid: 'Solid', dashed: 'Dashed', dots: 'Dots', wave: 'Wave', glow: 'Glow', double: 'Double', ornament: 'Ornament', pixel: 'Pixel' }

const state = {
  project: null,
  selected: null,
  view: 'preview',
  mode: 'dark',
  device: 'desktop',
  exact: false,
  statsData: null,
  build: null,
  prevPaths: new Set(),
  history: [],
  future: [],
}

// ---------- persistence and history ----------
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(state.project))
  } catch {
    toast('Your images are too large to autosave in this browser. Download the .zip to keep them.')
  }
}
let historyTimer = null
let lastSnapshot = ''
function snapshot() {
  const s = JSON.stringify(state.project)
  if (s === lastSnapshot) return
  if (lastSnapshot) {
    state.history.push(lastSnapshot)
    if (state.history.length > 100) state.history.shift()
    state.future = []
  }
  lastSnapshot = s
  updateUndo()
}
function remember(immediate = false) {
  clearTimeout(historyTimer)
  if (immediate) snapshot()
  else historyTimer = setTimeout(snapshot, 500)
}
function undo() {
  snapshot()
  if (!state.history.length) return
  state.future.push(lastSnapshot)
  lastSnapshot = state.history.pop()
  restore(lastSnapshot)
}
function redo() {
  if (!state.future.length) return
  state.history.push(lastSnapshot)
  lastSnapshot = state.future.pop()
  restore(lastSnapshot)
}
function restore(json) {
  state.project = normalizeProject(JSON.parse(json))
  if (!state.project.blocks.some((b) => b.id === state.selected)) state.selected = null
  save()
  renderAll()
  updateUndo()
}
function updateUndo() {
  $('#undo').disabled = !state.history.length
  $('#redo').disabled = !state.future.length
}

/** Every change goes through here: mutate, save, rebuild. `structure` re-renders the block list. */
function change(fn, { structure = false, immediate = false } = {}) {
  fn(state.project)
  save()
  remember(immediate || structure)
  if (structure) renderBlocks()
  else refreshSummaries()
  scheduleBuild()
}

// ---------- build ----------
let buildTimer = null
let buildId = 0
function scheduleBuild(delay = 120) {
  clearTimeout(buildTimer)
  buildTimer = setTimeout(rebuild, delay)
}

async function rebuild() {
  const id = ++buildId
  const fonts = await loadFonts(fontsUsed(state.project))
  if (id !== buildId) return
  const build = buildProject(state.project, { fonts, statsData: state.statsData, siteUrl: CONFIG.siteUrl })
  state.build = build
  renderPreview()
  renderFiles()
  renderWarnings()
}

// Blob URLs for the files, so the preview shows the real SVGs and images. Reused while a file doesn't change.
const blobs = new Map()
const MIME = { svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }
function blobFor(file) {
  const key = typeof file.data === 'string' ? file.data : `bin:${file.data.length}:${crc32(file.data)}`
  const hit = blobs.get(file.path)
  if (hit && hit.key === key) return hit.url
  if (hit) URL.revokeObjectURL(hit.url)
  const ext = file.path.split('.').pop().toLowerCase()
  const url = URL.createObjectURL(new Blob([file.data], { type: MIME[ext] || 'text/plain' }))
  blobs.set(file.path, { key, url })
  return url
}
function resolver() {
  const target = TARGETS[state.project.target]
  const dir = target.readme.includes('/') ? target.readme.replace(/[^/]+$/, '') : ''
  const map = new Map(state.build.files.map((f) => [f.path, f]))
  return (u) => {
    if (/^([a-z]+:|\/\/|#)/i.test(u)) return u
    const file = map.get(dir + u.replace(/^\.\//, ''))
    return file ? blobFor(file) : u
  }
}

// The preview follows the Dark/Light switch instead of the computer's setting: pick the matching <picture> source.
function applyMode(root) {
  for (const pic of root.querySelectorAll('picture')) {
    const img = pic.querySelector('img')
    const source = [...pic.querySelectorAll('source')].find((s) => (s.getAttribute('media') || '').includes(state.mode))
    if (img && source) img.src = source.getAttribute('srcset')
    pic.querySelectorAll('source').forEach((s) => s.remove())
  }
}

let exactCache = { text: '', html: '' }
async function renderPreview() {
  const b = state.build
  const article = $('#readme')
  $('#md-out').textContent = b.readme
  $('#pv-path').textContent = TARGETS[state.project.target].readme
  if (state.view === 'markdown') return
  const resolve = resolver()
  if (!state.project.blocks.length) {
    article.innerHTML = `<div class="empty"><b>Your README is empty</b>Add a block on the left, or <a href="templates.html">start from a template</a>.</div>`
    return
  }
  if (state.exact) {
    try {
      if (exactCache.text !== b.readme) {
        const res = await fetch('https://api.github.com/markdown', {
          method: 'POST',
          headers: { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: b.readme, mode: 'markdown' }),
        })
        if (!res.ok) throw new HttpError(res.status, res.statusText)
        exactCache = { text: b.readme, html: await res.text() }
      }
      article.innerHTML = sanitize(exactCache.html)
      for (const el of article.querySelectorAll('[src],[srcset],[href]')) {
        for (const a of ['src', 'srcset', 'href']) if (el.hasAttribute(a)) el.setAttribute(a, resolve(el.getAttribute(a)))
      }
      applyMode(article)
      return
    } catch (err) {
      toast(err.status === 403 || err.status === 429 ? 'GitHub render limit reached (60 per hour). Back to the live preview.' : `GitHub render failed: ${err.message}`)
      state.exact = false
      $('#exact').checked = false
    }
  }
  article.innerHTML = b.chunks
    .map((c) => `<div class="chunk${c.ids.includes(state.selected) ? ' sel' : ''}" data-ids="${c.ids.join(' ')}">${sanitize(markdownToHtml(c.md, { resolve }))}</div>`)
    .join('')
  applyMode(article)
}

// ---------- files panel ----------
const KIND_ICON = { readme: '📄', svg: '🎨', image: '🖼️', workflow: '⚙️', config: '🧩', doc: '📘' }
const size = (data) => {
  const n = typeof data === 'string' ? new TextEncoder().encode(data).length : data.length
  return n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`
}
function renderFiles() {
  const files = [...state.build.files].sort((a, b) => a.path.localeCompare(b.path))
  const target = TARGETS[state.project.target]
  const owner = state.project.owner || 'your-username'
  const repo = target.repo(owner, state.project.repo || 'your-repository')
  $('#repo-line').innerHTML = `Goes to <code>${esc(owner)}/${esc(repo)}</code>`
  const seen = new Set()
  const rows = []
  for (const f of files) {
    const parts = f.path.split('/')
    for (let i = 1; i < parts.length; i++) {
      const dir = parts.slice(0, i).join('/')
      if (!seen.has(dir)) {
        seen.add(dir)
        rows.push(`<li class="dir" style="padding-left:${6 + (i - 1) * 14}px"><span class="f-ico">📁</span><span class="f-name">${esc(parts[i - 1])}/</span></li>`)
      }
    }
    const fresh = state.prevPaths.size && !state.prevPaths.has(f.path)
    rows.push(
      `<li data-path="${esc(f.path)}" title="${esc(f.note || '')}" class="${fresh ? 'fresh' : ''}" style="padding-left:${6 + (parts.length - 1) * 14}px"><span class="f-ico">${KIND_ICON[f.kind] || '📄'}</span><span class="f-name">${esc(parts[parts.length - 1])}</span><span class="f-size">${size(f.data)}</span></li>`,
    )
  }
  $('#files').innerHTML = rows.join('')
  $('#files-total').textContent = `${files.length} files · ${state.build.dynamic ? 'stats refresh daily via GitHub Actions' : 'no workflow needed'}`
  state.prevPaths = new Set(files.map((f) => f.path))
}

function openFile(path) {
  const f = state.build.files.find((x) => x.path === path)
  if (!f) return
  const dlg = $('#file-dialog')
  $('#fv-name').textContent = f.path
  $('#fv-note').textContent = f.note || ''
  const ext = f.path.split('.').pop().toLowerCase()
  const body = $('#fv-body')
  if (MIME[ext]) {
    const code = ext === 'svg' ? `<details><summary>SVG code</summary><pre>${esc(f.data.length > 60000 ? `${f.data.slice(0, 60000)}…` : f.data)}</pre></details>` : ''
    body.innerHTML = `<div class="checker"><img src="${blobFor(f)}" alt=""></div>${code}`
  } else body.innerHTML = `<pre>${esc(f.data)}</pre>`
  $('#fv-download').onclick = () => download(f.path.split('/').pop(), f.data, MIME[ext] || 'text/plain')
  dlg.showModal()
}

function renderWarnings() {
  const ws = state.build.warnings
  $('#warnings').innerHTML = ws.map((w) => `<button type="button" data-select="${esc(w.blockId)}">⚠️ ${esc(w.message)}</button>`).join('')
  const bad = new Set(ws.map((w) => w.blockId))
  for (const li of $$('.blk')) li.classList.toggle('warn', bad.has(li.dataset.id))
}

// ---------- blocks list ----------
const sceneName = (k) => L[`scene.${k}`] || k
const fxName = (k) => L[`fx.${k}`] || k
function summary(b) {
  switch (b.type) {
    case 'banner': return [b.name || state.project.owner || 'Your name', b.title].filter(Boolean).join(' · ')
    case 'title': return `${b.text || 'Title'} · ${TITLE_NAMES[b.style] || ''}`
    case 'divider': return DIVIDER_NAMES[b.style] || b.style
    case 'text': return String(b.markdown || '').replace(/[#*_`>[\]()-]/g, '').trim().slice(0, 60) || 'Empty'
    case 'typing': return String(b.lines || '').split('\n')[0]
    case 'image': return b.fileName || b.src || 'No picture yet'
    case 'stats': return LAYOUTS[b.layout]?.name || ''
    case 'streak': return L[`streak.${b.streak_style}`] || b.streak_style
    case 'techstack': return b.icons
    case 'socials': return (b.links || []).map((l) => SOCIALS[l.kind]?.label).filter(Boolean).join(', ')
    case 'spacer': return `${b.lines} line(s)`
    default: return ''
  }
}

function renderBlocks() {
  const list = $('#blocks')
  list.innerHTML = state.project.blocks
    .map(
      (b, i) => `<li class="blk${b.id === state.selected ? ' sel' : ''}" data-id="${b.id}">
      <div class="blk-head" draggable="true">
        <span class="blk-handle" title="Drag to reorder" aria-hidden="true">⋮⋮</span>
        <span class="blk-ico" aria-hidden="true">${ICONS[b.type]}</span>
        <span class="blk-text"><span class="blk-name">${BLOCKS[b.type].name}</span><span class="blk-sum">${esc(summary(b))}</span></span>
        <span class="blk-tools">
          <button type="button" data-act="up" title="Move up" aria-label="Move up"${i === 0 ? ' disabled' : ''}>↑</button>
          <button type="button" data-act="down" title="Move down" aria-label="Move down"${i === state.project.blocks.length - 1 ? ' disabled' : ''}>↓</button>
          <button type="button" data-act="dup" title="Duplicate" aria-label="Duplicate">⧉</button>
          <button type="button" data-act="del" class="del" title="Delete" aria-label="Delete">✕</button>
        </span>
      </div>
      ${b.id === state.selected ? `<div class="blk-body">${fieldsHtml(b)}</div>` : ''}
    </li>`,
    )
    .join('')
  if (state.selected) hydrateFields(state.selected)
  if (state.build) renderWarnings()
}
function refreshSummaries() {
  for (const li of $$('.blk')) {
    const b = state.project.blocks.find((x) => x.id === li.dataset.id)
    if (b) $('.blk-sum', li).textContent = summary(b)
  }
}
function select(id, { scroll = false } = {}) {
  state.selected = state.selected === id && !scroll ? null : id
  renderBlocks()
  for (const c of $$('.chunk')) c.classList.toggle('sel', c.dataset.ids.split(' ').includes(state.selected))
  if (scroll && state.selected) $(`.blk[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

// ---------- block fields ----------
const opt = (v, label, cur) => `<option value="${esc(v)}"${String(cur) === String(v) ? ' selected' : ''}>${esc(label)}</option>`
const sel = (k, label, options, cur) => `<label class="field"><span>${label}</span><select data-k="${k}">${options.map(([v, l]) => opt(v, l, cur)).join('')}</select></label>`
const txt = (k, label, cur, ph = '') => `<label class="field"><span>${label}</span><input type="text" data-k="${k}" value="${esc(cur)}" placeholder="${esc(ph)}"></label>`
const area = (k, label, cur, rows = 6, ph = '') => `<label class="field"><span>${label}</span><textarea data-k="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(cur)}</textarea></label>`
const chk = (k, label, cur) => `<label class="check"><input type="checkbox" data-k="${k}"${cur ? ' checked' : ''}> ${label}</label>`
const chips = (k, options, cur) => {
  const on = new Set(String(cur || '').split(',').filter(Boolean))
  return `<div class="field"><span>Effects (combine as you like)</span><div class="chips" data-chips="${k}">${options.map((o) => `<label class="chip"><input type="checkbox" value="${o}"${on.has(o) ? ' checked' : ''}>${esc(fxName(o))}</label>`).join('')}</div></div>`
}
const ALIGN3 = [['left', 'Left'], ['center', 'Center'], ['right', 'Right']]
const fontOptions = () => [['', `Same as Style (${FONTS[state.project.style.font].name})`], ...Object.entries(FONTS).map(([k, v]) => [k, v.name])]
const sceneOptions = () => SCENES.map((s) => [s, sceneName(s)])
const patternOptions = () => PATTERNS.map((p) => [p, L[`opt.${p}`] || p])

function fieldsHtml(b) {
  switch (b.type) {
    case 'banner':
      return [
        txt('name', 'Name', b.name, state.project.owner || 'Defaults to your username'),
        txt('title', 'Title', b.title, 'Software Developer'),
        txt('subtitle', 'Subtitle', b.subtitle, 'Backend · Java · Spring Boot'),
        `<div class="two">${sel('align', 'Alignment', [['center', 'Center'], ['left', 'Left']], b.align)}${sel('pattern', 'Texture', patternOptions(), b.pattern)}</div>`,
        sel('scene', 'Scene', sceneOptions(), b.scene),
        chips('effects', EFFECTS, b.effects),
        `<div class="two">${chk('uppercase', 'Capital letters', b.uppercase !== false)}${chk('glow', 'Glows', b.glow !== false)}</div>`,
        chk('border', 'Border', b.border !== false),
      ].join('')
    case 'title':
      return [
        txt('text', 'Text', b.text, 'Experience'),
        sel('style', 'Style', TITLE_STYLES.map((s) => [s, TITLE_NAMES[s]]), b.style),
        `<div class="two">${sel('align', 'Alignment', ALIGN3, b.align)}${sel('font', 'Font', fontOptions(), b.font)}</div>`,
        `<p class="hint">GitHub can't change fonts, so this title is an SVG image with the font inside. A light-mode copy is made for you.</p>`,
      ].join('')
    case 'divider':
      return `<div class="field"><span>Style</span><div class="swatches" data-swatches>${DIVIDER_STYLES.map((s) => `<button type="button" data-style-pick="${s}" class="${b.style === s ? 'on' : ''}"><img alt="" data-divider-thumb="${s}">${DIVIDER_NAMES[s]}</button>`).join('')}</div></div>`
    case 'text':
      return [
        area('markdown', 'Markdown', b.markdown, 9, '## Hi there 👋'),
        sel('align', 'Alignment', ALIGN3, b.align),
        `<p class="hint">**bold**, *italic*, [link](https://…), - lists, \`code\`, tables and &gt; [!TIP] alerts all work.</p>`,
      ].join('')
    case 'typing':
      return [
        area('lines', 'Lines (one per line)', b.lines, 4),
        `<div class="two">${sel('align', 'Alignment', [['center', 'Center'], ['left', 'Left']], b.align)}${sel('color', 'Color', [['accent', 'Accent'], ['text', 'Text']], b.color)}</div>`,
        sel('font', 'Font', fontOptions(), b.font),
      ].join('')
    case 'image':
      return [
        `<div class="img-drop" data-drop tabindex="0">${b.data ? `<img src="${b.data}" alt="">` : ''}<span>${b.data ? esc(b.fileName) + ' · click to replace' : 'Drop an image here or click to upload'}</span><input type="file" accept="image/*" hidden data-upload></div>`,
        txt('src', 'Or an image URL', b.data ? '' : b.src, 'https://…'),
        txt('alt', 'Alternative text (describe the image)', b.alt),
        `<div class="two">${txt('width', 'Width', b.width, '100% or 400')}${sel('align', 'Alignment', ALIGN3, b.align)}</div>`,
        txt('link', 'Link (optional)', b.link, 'https://…'),
      ].join('')
    case 'stats':
      return [
        sel('layout', 'Layout', Object.entries(LAYOUTS).map(([k, v]) => [k, v.name]), b.layout),
        `<div class="two">${txt('title_stats', 'Stats title', b.title_stats)}${txt('title_langs', 'Languages title', b.title_langs)}</div>`,
        `<div class="two">${sel('langs_count', 'Languages shown', [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [String(n), String(n)]), b.langs_count)}${sel('number_format', 'Numbers', [['full', '1,234'], ['short', '1.2k']], b.number_format)}</div>`,
        txt('exclude_langs', 'Ignore languages', b.exclude_langs, 'HTML,CSS'),
        `<div class="two">${sel('scene', 'Scene', sceneOptions(), b.scene)}${sel('pattern', 'Texture', patternOptions(), b.pattern)}</div>`,
        chips('effects', EFFECTS, b.effects),
        `<p class="hint">Half-width layouts sit side by side with a streak card placed right after.</p>`,
      ].join('')
    case 'streak':
      return [
        sel('streak_style', 'Style', STREAK_STYLES.map((s) => [s, L[`streak.${s}`] || s]), b.streak_style),
        `<div class="two">${txt('date_locale', 'Date language', b.date_locale, 'en-US')}${sel('pattern', 'Texture', patternOptions(), b.pattern)}</div>`,
        `<p class="hint">The preview shows sample days. Your real streak appears after the workflow runs.</p>`,
      ].join('')
    case 'techstack':
      return [
        txt('icons', 'Icons (comma-separated)', b.icons, 'js,ts,react'),
        sel('perline', 'Icons per line', [4, 6, 8, 10, 12, 15].map((n) => [String(n), String(n)]), b.perline),
        `<p class="hint">Names from <a href="https://github.com/tandpfun/skill-icons#icons-list" target="_blank" rel="noopener">the skill-icons list</a>.</p>`,
      ].join('')
    case 'socials':
      return [
        `<div class="field"><span>Links</span>${(b.links || [])
          .map(
            (l, i) => `<div class="link-row" data-link="${i}"><select data-link-kind>${Object.entries(SOCIALS).map(([k, s]) => opt(k, s.label, l.kind)).join('')}</select><input type="text" data-link-value value="${esc(l.value)}" placeholder="${l.kind === 'github' ? state.project.owner || 'username' : l.kind === 'email' ? 'you@example.com' : 'username or URL'}"><button type="button" data-link-del aria-label="Remove">×</button></div>`,
          )
          .join('')}<button type="button" class="link" data-link-add>+ Add link</button></div>`,
        sel('badge', 'Badge style', [['for-the-badge', 'Large'], ['flat', 'Flat'], ['flat-square', 'Flat square'], ['plastic', 'Plastic'], ['social', 'Social']], b.badge),
      ].join('')
    case 'spacer':
      return sel('lines', 'Height', [1, 2, 3, 4].map((n) => [String(n), `${n} line(s)`]), b.lines)
    default:
      return ''
  }
}

async function hydrateFields(id) {
  const b = state.project.blocks.find((x) => x.id === id)
  if (b?.type !== 'divider') return
  const st = resolveStyle(state.project.style)
  const palette = st.onDark // the swatches sit on a dark background
  for (const img of $$(`.blk[data-id="${id}"] [data-divider-thumb]`)) {
    img.src = svgUrl(renderDivider({ style: img.dataset.dividerThumb, palette, animations: false }))
  }
}

const blockOf = (el) => state.project.blocks.find((b) => b.id === el.closest('.blk')?.dataset.id)
function bindBlocks() {
  const list = $('#blocks')
  list.addEventListener('click', (e) => {
    const li = e.target.closest('.blk')
    if (!li) return
    const id = li.dataset.id
    const act = e.target.closest('[data-act]')?.dataset.act
    if (act) {
      const i = state.project.blocks.findIndex((b) => b.id === id)
      change(
        (p) => {
          if (act === 'up' && i > 0) [p.blocks[i - 1], p.blocks[i]] = [p.blocks[i], p.blocks[i - 1]]
          if (act === 'down' && i < p.blocks.length - 1) [p.blocks[i + 1], p.blocks[i]] = [p.blocks[i], p.blocks[i + 1]]
          if (act === 'dup') {
            const copy = { ...structuredClone(p.blocks[i]), id: newBlock(p.blocks[i].type).id }
            p.blocks.splice(i + 1, 0, copy)
            state.selected = copy.id
          }
          if (act === 'del') {
            p.blocks.splice(i, 1)
            if (state.selected === id) state.selected = null
          }
        },
        { structure: true },
      )
      if (act === 'del') toast('Block deleted. Ctrl+Z brings it back.')
      return
    }
    if (e.target.closest('.blk-head')) return select(id)
    // inside the fields
    const b = blockOf(e.target)
    const pick = e.target.closest('[data-style-pick]')
    if (pick) {
      change((p) => (blockOf(pick).style = pick.dataset.stylePick), { immediate: true })
      $$('[data-style-pick]', li).forEach((x) => x.classList.toggle('on', x === pick))
    }
    if (e.target.closest('[data-link-add]')) change(() => b.links.push({ kind: 'website', value: '' }), { structure: true })
    if (e.target.closest('[data-link-del]')) {
      const i = Number(e.target.closest('[data-link]').dataset.link)
      change(() => b.links.splice(i, 1), { structure: true })
    }
    if (e.target.closest('[data-drop]') && !e.target.matches('input')) $('[data-upload]', li).click()
  })
  list.addEventListener('input', (e) => {
    const el = e.target
    const b = blockOf(el)
    if (!b) return
    if (el.dataset.k) {
      const value = el.type === 'checkbox' ? el.checked : el.value
      change(() => {
        b[el.dataset.k] = value
        if (b.type === 'image' && el.dataset.k === 'src' && value) Object.assign(b, { data: '', fileName: '' })
      })
      return
    }
    const chipsEl = el.closest('[data-chips]')
    if (chipsEl) {
      const k = chipsEl.dataset.chips
      change(() => (b[k] = $$('input', chipsEl).filter((x) => x.checked).map((x) => x.value).join(',')), { immediate: true })
      return
    }
    const row = el.closest('[data-link]')
    if (row) {
      const i = Number(row.dataset.link)
      change(() => {
        if (el.matches('[data-link-kind]')) b.links[i].kind = el.value
        if (el.matches('[data-link-value]')) b.links[i].value = el.value
      })
    }
  })
  list.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-upload]')) return
    const file = e.target.files[0]
    if (file) await addImage(blockOf(e.target), file)
  })
  list.addEventListener('dragover', (e) => {
    const drop = e.target.closest('[data-drop]')
    if (drop && e.dataTransfer.types.includes('Files')) {
      e.preventDefault()
      drop.classList.add('over')
    }
  })
  list.addEventListener('drop', async (e) => {
    const drop = e.target.closest('[data-drop]')
    if (drop && e.dataTransfer.files[0]) {
      e.preventDefault()
      await addImage(blockOf(drop), e.dataTransfer.files[0])
    }
  })

  // drag to reorder
  let dragId = null
  list.addEventListener('dragstart', (e) => {
    const li = e.target.closest('.blk')
    if (!li || !e.target.closest('.blk-head')) return
    dragId = li.dataset.id
    li.classList.add('drag')
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', dragId)
  })
  list.addEventListener('dragover', (e) => {
    if (!dragId) return
    e.preventDefault()
    $$('.blk.over').forEach((x) => x.classList.remove('over'))
    e.target.closest('.blk')?.classList.add('over')
  })
  list.addEventListener('drop', (e) => {
    if (!dragId) return
    e.preventDefault()
    const targetId = e.target.closest('.blk')?.dataset.id
    const from = state.project.blocks.findIndex((b) => b.id === dragId)
    if (targetId && targetId !== dragId) {
      change(
        (p) => {
          const [moved] = p.blocks.splice(from, 1)
          p.blocks.splice(p.blocks.findIndex((b) => b.id === targetId), 0, moved)
        },
        { structure: true },
      )
    }
  })
  list.addEventListener('dragend', () => {
    dragId = null
    $$('.blk.drag, .blk.over').forEach((x) => x.classList.remove('drag', 'over'))
  })
}

async function addImage(b, file) {
  if (!file.type.startsWith('image/')) return toast('That file is not an image.')
  if (file.size > 5 * 1024 * 1024) return toast('Images over 5 MB make your profile slow. Try a smaller one.')
  const data = await new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result)
    r.onerror = rej
    r.readAsDataURL(file)
  })
  change(() => Object.assign(b, { data, fileName: file.name, src: '', alt: b.alt || file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') }), { structure: true })
  track('image_upload')
}

// ---------- add menu ----------
function renderAddMenu() {
  $('#add-menu').innerHTML = Object.entries(BLOCKS)
    .map(([type, def]) => `<button type="button" data-add="${type}"><span>${ICONS[type]}</span><span><b>${def.name}</b><small>${esc(def.desc)}</small></span></button>`)
    .join('')
}
function addBlock(type) {
  const props = type === 'title' ? { text: 'New section' } : {}
  const block = newBlock(type, props)
  const i = state.project.blocks.findIndex((b) => b.id === state.selected)
  change((p) => p.blocks.splice(i >= 0 ? i + 1 : p.blocks.length, 0, block), { structure: true })
  select(block.id, { scroll: true })
  $('#add-menu').hidden = true
  $('#add-toggle').setAttribute('aria-expanded', 'false')
  track('block_add', { type })
}

// ---------- style pane ----------
function fillStyle() {
  const themes = Object.entries(THEMES)
  const group = (label, list) => `<optgroup label="${label}">${list.map(([k, v]) => `<option value="${k}">${esc(v.name)}${v.premium ? ' ✦' : ''}</option>`).join('')}</optgroup>`
  const options = group('Dark themes', themes.filter(([, v]) => v.dark && !v.premium)) + group('Light themes', themes.filter(([, v]) => !v.dark && !v.premium)) + (themes.some(([, v]) => v.premium) ? group('Pro themes ✦', themes.filter(([, v]) => v.premium)) : '')
  $('[data-style=theme]').innerHTML = options
  $('[data-style=theme_light]').innerHTML = `<option value="">Automatic (GitHub light colors)</option>${options}`
  $('[data-style=font]').innerHTML = Object.entries(FONTS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')
  $('#target').innerHTML = Object.entries(TARGETS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')
}
function syncStyle() {
  const s = state.project.style
  for (const el of $$('[data-style]')) {
    const k = el.dataset.style
    if (el.type === 'checkbox') el.checked = s[k] !== false
    else if (k === 'accent') el.value = s.accent || resolveStyle(s).dark.accent
    else el.value = s[k]
  }
  $('#target').value = state.project.target
  $('#owner').value = state.project.owner
  $('#repo').value = state.project.repo
  $('#repo').hidden = state.project.target !== 'project'
  $('#owner').placeholder = state.project.target === 'org' ? 'organization' : 'github-username'
  const unlocked = isUnlocked()
  $('#pro-text').textContent = unlocked ? 'Pro is unlocked on this browser. Thank you! The Pro themes are at the end of the theme list.' : 'Premium themes and templates: Royal Gold, Dragonfire, Astral, Cyber Noir…'
  $('#pro-open').hidden = unlocked
}
function bindStyle() {
  $('#pane-style').addEventListener('input', (e) => {
    const k = e.target.dataset.style
    if (!k) return
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    change((p) => (p.style[k] = value), { immediate: e.target.type !== 'color' })
    if (k === 'theme') track('theme', { theme: value })
  })
  $('#accent-reset').addEventListener('click', () => {
    change((p) => (p.style.accent = ''), { immediate: true })
    syncStyle()
  })
  $('#pro-open').addEventListener('click', () => openUnlock(() => {
    fillStyle()
    syncStyle()
  }))
  $('#reset-project').addEventListener('click', () => {
    if (!confirm('Start over with an empty README? (You can undo with Ctrl+Z.)')) return
    change((p) => (p.blocks = []), { structure: true })
  })
}

// ---------- toolbar ----------
function bindToolbar() {
  $('#target').addEventListener('change', (e) => {
    change((p) => (p.target = e.target.value), { immediate: true })
    syncStyle()
  })
  $('#owner').addEventListener('input', (e) => change((p) => (p.owner = e.target.value.trim().replace(/^@/, ''))))
  $('#repo').addEventListener('input', (e) => change((p) => (p.repo = e.target.value.trim())))
  $('#owner-form').addEventListener('submit', (e) => {
    e.preventDefault()
    loadOwnerData($('#owner').value.trim().replace(/^@/, ''))
  })
  $('#undo').addEventListener('click', undo)
  $('#redo').addEventListener('click', redo)
  $('#download-zip').addEventListener('click', downloadZip)
  $('#publish').addEventListener('click', () => openPublish({ getProject: () => state.project, getFiles: currentFiles, setOwner }))
  $('#add-toggle').addEventListener('click', () => {
    const menu = $('#add-menu')
    menu.hidden = !menu.hidden
    $('#add-toggle').setAttribute('aria-expanded', String(!menu.hidden))
  })
  $('#add-menu').addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]')
    if (b) addBlock(b.dataset.add)
  })
  for (const b of $$('.side-tabs button')) {
    b.addEventListener('click', () => {
      $$('.side-tabs button').forEach((x) => x.classList.toggle('on', x === b))
      $('#pane-blocks').hidden = b.dataset.pane !== 'blocks'
      $('#pane-style').hidden = b.dataset.pane !== 'style'
    })
  }
  const seg = (attr, fn) =>
    $$(`[data-${attr}]`).forEach((b) =>
      b.addEventListener('click', () => {
        $$(`[data-${attr}]`).forEach((x) => x.classList.toggle('on', x === b))
        fn(b.dataset[attr])
      }),
    )
  seg('view', (v) => {
    state.view = v
    $('#readme').hidden = v !== 'preview'
    $('#md-out').hidden = v !== 'markdown'
    renderPreview()
  })
  seg('mode', (v) => {
    state.mode = v
    $('#stage').classList.toggle('light', v === 'light')
    $('#readme').classList.toggle('light', v === 'light')
    renderPreview()
    if (state.selected) hydrateFields(state.selected)
  })
  seg('device', (v) => $('#stage').classList.toggle('mobile', v === 'mobile'))
  $('#exact').addEventListener('change', (e) => {
    state.exact = e.target.checked
    renderPreview()
  })
  $('#readme').addEventListener('click', (e) => {
    if (e.target.closest('a')) e.preventDefault()
    const chunk = e.target.closest('.chunk')
    if (!chunk) return
    const id = chunk.dataset.ids.split(' ')[0]
    if (id && id !== 'made-with') select(id, { scroll: true })
    if (id === 'made-with') {
      $('.side-tabs [data-pane=style]').click()
    }
  })
  $('#files').addEventListener('click', (e) => {
    const li = e.target.closest('[data-path]')
    if (li) openFile(li.dataset.path)
  })
  $('#warnings').addEventListener('click', (e) => {
    const b = e.target.closest('[data-select]')
    if (b) select(b.dataset.select, { scroll: true })
  })
  for (const dlg of $$('dialog')) dlg.addEventListener('click', (e) => e.target.closest('[data-close]') && dlg.close())
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.target.closest('input, textarea, select')) return
    const k = e.key.toLowerCase()
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault()
      undo()
    } else if ((k === 'z' && e.shiftKey) || k === 'y') {
      e.preventDefault()
      redo()
    }
  })
}

function setOwner(login) {
  if (state.project.owner) return
  change((p) => (p.owner = login), { immediate: true })
  syncStyle()
}

async function loadOwnerData(user) {
  if (!validUser(user)) return toast('Type a valid GitHub username.')
  toast(`Loading ${user}…`)
  try {
    const profile = await gh(`/users/${user}`)
    const repos = []
    for (let page = 1; page <= 3; page++) {
      const batch = await gh(`/users/${user}/repos?type=owner&per_page=100&page=${page}`)
      repos.push(...batch)
      if (batch.length < 100) break
    }
    const bytes = {}
    for (const r of repos) if (!r.fork && r.language) bytes[r.language] = (bytes[r.language] || 0) + Math.max(r.size, 1)
    state.statsData = { stats: [repos.reduce((s, r) => s + r.stargazers_count, 0), profile.public_repos, profile.followers, profile.following], languages: toPercentages(bytes, 8) }
    change((p) => {
      p.owner = profile.login
      if (profile.type === 'Organization' && p.target === 'profile') p.target = 'org'
    }, { immediate: true })
    syncStyle()
    toast(`Showing ${profile.login}'s real numbers (languages are estimated; the workflow counts every byte).`)
    track('load_user')
  } catch (err) {
    toast(apiErrorText(err, user))
  }
}

// ---------- export ----------
async function currentFiles() {
  const fonts = await loadFonts(fontsUsed(state.project))
  const build = buildProject(state.project, { fonts, statsData: state.statsData, siteUrl: CONFIG.siteUrl })
  return { build, files: [...build.files, { path: 'SETUP.md', data: setupGuide(state.project, { dynamic: build.dynamic }), kind: 'doc' }] }
}
async function downloadZip() {
  const { build, files } = await currentFiles()
  if (!state.project.blocks.length) return toast('Your README is empty: add a block first.')
  const zip = makeZip(files)
  const name = state.project.owner ? `${state.project.owner}-readme.zip` : 'readme.zip'
  download(name, zip, 'application/zip')
  toast(build.warnings.length ? `Downloaded, with ${build.warnings.length} warning(s) to check. SETUP.md explains where everything goes.` : 'Downloaded! SETUP.md inside explains where everything goes.')
  track('export_zip', { blocks: state.project.blocks.length, target: state.project.target })
}

// ---------- import ----------
function bindImport() {
  const dlg = $('#import-dialog')
  let mode = 'github'
  $('#open-import').addEventListener('click', () => {
    $('#imp-user').value = state.project.owner
    $('#imp-repo-field').hidden = state.project.target !== 'project'
    $('#imp-status').textContent = ''
    dlg.showModal()
  })
  for (const b of $$('[data-imp]', dlg)) {
    b.addEventListener('click', () => {
      mode = b.dataset.imp
      $$('[data-imp]', dlg).forEach((x) => x.classList.toggle('on', x === b))
      $$('[data-imp-pane]', dlg).forEach((p) => (p.hidden = p.dataset.impPane !== mode))
    })
  }
  $('#imp-go').addEventListener('click', async () => {
    const status = $('#imp-status')
    const titles = $('#imp-titles').checked
    try {
      if (mode === 'paste') {
        importMarkdown($('#imp-md').value, { titles })
      } else if (mode === 'file') {
        const file = $('#imp-file').files[0]
        if (!file) return (status.textContent = 'Choose a file first.')
        const text = await file.text()
        if (/\.json$/i.test(file.name)) importProject(JSON.parse(text))
        else importMarkdown(text, { titles })
      } else {
        const user = $('#imp-user').value.trim().replace(/^@/, '')
        if (!validUser(user)) return (status.textContent = 'Type a valid username.')
        status.textContent = 'Looking for your README…'
        await importFromGitHub(user, state.project.target, $('#imp-repo').value.trim(), { titles })
      }
      dlg.close()
    } catch (err) {
      status.textContent = err.message
    }
  })
}

export async function importFromGitHub(user, target = 'profile', repoName = '', { titles = true } = {}) {
  const repo = TARGETS[target].repo(user, repoName || user)
  const dir = TARGETS[target].readme.replace(/README\.md$/, '')
  const config = await rawFile(user, repo, CONFIG_PATH).catch(() => null)
  if (config) {
    importProject({ ...JSON.parse(config), owner: user })
    toast('Opened your Readme Editor project from the repository. Welcome back!')
    track('import', { from: 'config' })
    return
  }
  const md = await rawFile(user, repo, TARGETS[target].readme)
  if (md === null) throw new Error(`No ${TARGETS[target].readme} found in ${user}/${repo}.`)
  const base = `https://raw.githubusercontent.com/${user}/${repo}/HEAD/${dir}`
  importMarkdown(md, { titles, rawBase: base, blobBase: `https://github.com/${user}/${repo}/blob/HEAD/${dir}`, owner: user, target })
  track('import', { from: 'readme' })
}

function importMarkdown(md, { titles = true, rawBase = '', blobBase = '', owner, target } = {}) {
  if (!String(md).trim()) throw new Error('There is nothing to import.')
  const blocks = readmeToBlocks(md, { titles, rawBase, blobBase }).map((b) => newBlock(b.type, b))
  replaceProject(newProject(blocks, { owner: owner ?? state.project.owner, target: target ?? state.project.target, repo: state.project.repo, style: { ...state.project.style } }))
  toast(`Imported ${blocks.length} block(s). Ctrl+Z undoes it.`)
}
function importProject(raw) {
  if (raw?.app && raw.app !== 'readme-editor') throw new Error('This file was not made by Readme Editor.')
  replaceProject(normalizeProject(raw))
}
function replaceProject(project) {
  remember(true)
  state.project = normalizeProject(project)
  state.selected = null
  save()
  remember(true)
  renderAll()
}

function renderAll() {
  syncStyle()
  renderBlocks()
  scheduleBuild(0)
}

// ---------- start ----------
function fromHash() {
  const params = new URLSearchParams(location.hash.slice(1))
  history.replaceState(null, '', location.pathname + location.search)
  return params
}

async function start() {
  initPage()
  await loadPremium()
  fillStyle()
  renderAddMenu()
  let saved = null
  try {
    saved = JSON.parse(localStorage.getItem(STORE))
  } catch {}
  state.project = normalizeProject(saved || templateById('neon-portfolio').build())
  lastSnapshot = JSON.stringify(state.project)

  const params = fromHash()
  const tpl = params.get('template')
  if (tpl) {
    const project = templateById(tpl)?.build() || premiumTemplate(tpl)
    if (project) {
      replaceProject({ ...project, owner: state.project.owner })
      toast(`“${templateById(tpl)?.name || tpl}” loaded. Ctrl+Z goes back to your previous README.`)
      track('template', { id: tpl })
    } else toast('That template needs Pro. Unlock it in the Style tab.')
  }
  const preset = PRESETS.find((p) => p.id === params.get('preset'))
  if (preset) {
    const p = structuredClone(state.project)
    const i = preset.inputs
    Object.assign(p.style, { theme: i.theme || 'glow', font: i.font || 'bebas-neue', uppercase: i.uppercase !== 'false', accent: '' })
    let banner = p.blocks.find((b) => b.type === 'banner')
    if (!banner) p.blocks.unshift((banner = newBlock('banner')))
    Object.assign(banner, { scene: i.scene || 'none', effects: i.effects || '', pattern: i.pattern || 'dots' })
    replaceProject(p)
    toast(`“${preset.name.en}” style applied to your README.`)
  }
  const importUser = params.get('import')
  if (importUser && validUser(importUser)) {
    importFromGitHub(importUser, 'profile', '', { titles: true }).catch((err) => toast(err.message))
  }

  bindBlocks()
  bindStyle()
  bindToolbar()
  bindImport()
  renderAll()
  updateUndo()
  finishSignIn({ getProject: () => state.project, getFiles: currentFiles, setOwner }).catch((err) => toast(err.message))
}

start()
