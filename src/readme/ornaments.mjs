// README ornaments: section titles, dividers and typing text, rendered as standalone SVG files.
// Pure functions (no Node.js or DOM APIs), shared by the editor in the browser and the tests.
//
// GitHub strips CSS from READMEs, so a title "in another font" can only be an image. Every SVG here embeds its font
// (fontCss from render.mjs fontFace()), because GitHub won't let an SVG used as an image load external files.
import { textWidth } from '../metrics.mjs'

export const TITLE_STYLES = ['underline', 'bar', 'boxed', 'gradient', 'lines', 'terminal', 'ornate']
export const DIVIDER_STYLES = ['gradient', 'solid', 'dashed', 'dots', 'wave', 'glow', 'double', 'ornament', 'pixel']

/** Text colors for the light-mode copy of a transparent ornament, when no light theme is chosen (GitHub light). */
export const GITHUB_LIGHT = { text: '#1f2328', muted: '#59636e' }
/** GitHub's own page colors, used by the editor preview. */
export const GITHUB_PAGE = { dark: '#0d1117', light: '#ffffff' }

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const r1 = (n) => +n.toFixed(1)

const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none!important}}'

function svgDoc({ W, H, label, css = '', defs = '', body, decorative = false }) {
  const a11y = decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label)}"`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" ${a11y}>
${decorative ? '' : `<title>${esc(label)}</title>\n`}<defs>${defs}${css ? `<style>${css}</style>` : ''}</defs>
${body}
</svg>
`
}

const gradientDef = (id, p, x2 = 1) =>
  `<linearGradient id="${id}" x1="0" x2="${x2}" y1="0" y2="0"><stop offset="0" stop-color="${p.glowPrimary}"/><stop offset="1" stop-color="${p.glowSecondary}"/></linearGradient>`

// ---------- section titles ----------
/**
 * A section title such as "EXPERIENCE" with an accent underline.
 * @param o.text       the title
 * @param o.style      one of TITLE_STYLES
 * @param o.palette    { text, muted, accent, glowPrimary, glowSecondary }
 * @param o.fontKey    a key of FONTS (for text measuring); o.fontWeight, o.fontScale from the theme
 * @param o.fontCss    the @font-face rule (or '' for system fonts)
 */
export function renderTitle({
  text,
  style = 'underline',
  palette: p,
  fontKey = 'bebas-neue',
  fontWeight = 400,
  fontScale = 1,
  fontCss = '',
  uppercase = true,
  animations = true,
  size = 44,
}) {
  if (!TITLE_STYLES.includes(style)) throw new Error(`title style must be one of ${TITLE_STYLES.join(', ')}, got "${style}"`)
  const label = String(text || '').trim() || 'Title'
  const t = uppercase ? label.toUpperCase() : label
  const fs = r1(size * fontScale)
  const spacing = 1
  const tw = textWidth(t, fontKey, fs, spacing)
  const cap = fs * 0.72
  const base = `text{font-family:'CardFont','Trebuchet MS',sans-serif;font-weight:${fontWeight}}.tx{fill:${p.text}}.mu{fill:${p.muted}}.ac{fill:${p.accent}}`
  const anim = animations
    ? `.rise{animation:rise .9s cubic-bezier(.22,1,.36,1) both}@keyframes rise{from{opacity:0;transform:translateY(8px)}}
.draw{transform-box:fill-box;transform-origin:left;animation:draw 1.1s .15s cubic-bezier(.22,1,.36,1) both}.draw.mid{transform-origin:center}.draw.end{transform-origin:right}
@keyframes draw{from{transform:scaleX(0)}}.blink{animation:blink 1.1s steps(1) infinite}@keyframes blink{50%{opacity:0}}${REDUCED}`
    : ''
  const css = `${fontCss}${base}${anim}`
  const txt = (x, y, extra = '', cls = 'tx rise') =>
    `<text class="${cls}" x="${r1(x)}" y="${r1(y)}" font-size="${fs}" letter-spacing="${spacing}"${extra}>${esc(t)}</text>`

  if (style === 'underline') {
    const ul = Math.min(Math.max(tw * 1.6, 180), Math.max(tw, 320))
    const W = Math.ceil(Math.max(tw, ul) + 8)
    const y = 8 + cap
    const H = Math.ceil(y + 26)
    return svgDoc({ W, H, label, css, body: `${txt(2, y)}\n<rect class="ac draw" x="2" y="${r1(y + 14)}" width="${r1(ul)}" height="4" rx="2"/>` })
  }
  if (style === 'bar') {
    const W = Math.ceil(tw + 34)
    const H = Math.ceil(cap + 24)
    const y = 12 + cap
    return svgDoc({
      W,
      H,
      label,
      css,
      defs: gradientDef('g', p, 0),
      body: `<rect x="0" y="4" width="6" height="${r1(H - 8)}" rx="3" fill="url(#g)" class="draw"/>\n${txt(22, y)}`,
    })
  }
  if (style === 'boxed') {
    const W = Math.ceil(tw + 52)
    const H = Math.ceil(cap + 34)
    const y = (H + cap) / 2
    return svgDoc({
      W,
      H,
      label,
      css,
      body: `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="12" fill="${p.accent}" fill-opacity=".14" stroke="${p.accent}" stroke-opacity=".7" stroke-width="1.5"/>\n${txt(26, y)}`,
    })
  }
  if (style === 'gradient') {
    const W = Math.ceil(tw + 8)
    const y = 8 + cap
    const H = Math.ceil(y + 22)
    return svgDoc({
      W,
      H,
      label,
      css,
      defs: gradientDef('g', p),
      body: `${txt(2, y, ' fill="url(#g)"', 'rise')}\n<rect x="2" y="${r1(y + 12)}" width="${r1(tw)}" height="2" rx="1" fill="url(#g)" opacity=".7" class="draw"/>`,
    })
  }
  if (style === 'terminal') {
    const prompt = textWidth('> ', fontKey, fs, spacing)
    const W = Math.ceil(prompt + tw + fs * 0.62 + 16)
    const H = Math.ceil(cap + 24)
    const y = 12 + cap
    return svgDoc({
      W,
      H,
      label,
      css,
      body: `<text class="ac rise" x="2" y="${r1(y)}" font-size="${fs}" letter-spacing="${spacing}">&gt;</text>
${txt(2 + prompt, y)}
<rect class="ac blink" x="${r1(2 + prompt + tw + 6)}" y="${r1(y - cap)}" width="${r1(fs * 0.5)}" height="${r1(cap)}" rx="2" opacity=".85"/>`,
    })
  }
  // lines and ornate: a wide centered composition
  const W = 900
  const H = Math.ceil(cap + (style === 'ornate' ? 46 : 28))
  const y = (style === 'ornate' ? 14 : 14) + cap
  const cx = W / 2
  const gap = 28
  const left = cx - tw / 2 - gap
  const right = cx + tw / 2 + gap
  const midY = y - cap / 2
  const center = txt(cx, y, ' text-anchor="middle"')
  if (style === 'lines') {
    return svgDoc({
      W,
      H,
      label,
      css,
      defs: `<linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="${p.glowPrimary}" stop-opacity="0"/><stop offset="1" stop-color="${p.glowPrimary}"/></linearGradient><linearGradient id="r" x1="0" x2="1"><stop offset="0" stop-color="${p.glowSecondary}"/><stop offset="1" stop-color="${p.glowSecondary}" stop-opacity="0"/></linearGradient>`,
      body: `<rect class="draw end" x="0" y="${r1(midY - 1)}" width="${r1(Math.max(left, 0))}" height="2" rx="1" fill="url(#l)"/>
${center}
<rect class="draw" x="${r1(right)}" y="${r1(midY - 1)}" width="${r1(Math.max(W - right, 0))}" height="2" rx="1" fill="url(#r)"/>`,
    })
  }
  // ornate
  const diamond = (x, s) => `<path class="ac" d="M${r1(x)} ${r1(midY - s)}l${s} ${s}-${s} ${s}-${s}-${s}z"/>`
  const lineEnd = Math.max(left - 36, 0)
  const lineStart = Math.max(lineEnd - 220, 0)
  const rStart = right + 36
  return svgDoc({
    W,
    H,
    label,
    css,
    body: `<rect class="ac draw end" x="${r1(lineStart)}" y="${r1(midY - 0.75)}" width="${r1(lineEnd - lineStart)}" height="1.5" opacity=".75"/>
${diamond(left - 9, 7)}
<circle class="ac" cx="${r1(left - 26)}" cy="${r1(midY)}" r="2.5"/>
${center}
${diamond(right + 9, 7)}
<circle class="ac" cx="${r1(right + 26)}" cy="${r1(midY)}" r="2.5"/>
<rect class="ac draw" x="${r1(rStart)}" y="${r1(midY - 0.75)}" width="${r1(Math.max(Math.min(220, W - rStart), 0))}" height="1.5" opacity=".75"/>
<path d="M${cx - 40} ${r1(y + 18)}q20 -8 40 0q20 8 40 0" fill="none" stroke="${p.accent}" stroke-width="1.5" opacity=".8"/>
<circle class="ac" cx="${cx}" cy="${r1(y + 18)}" r="3"/>`,
  })
}

// ---------- dividers ----------
/** A full-width divider line. Shown in the README with width="100%". */
export function renderDivider({ style = 'gradient', palette: p, animations = true }) {
  if (!DIVIDER_STYLES.includes(style)) throw new Error(`divider style must be one of ${DIVIDER_STYLES.join(', ')}, got "${style}"`)
  const W = 1200
  const anim = animations
  const draw = anim ? `.draw{transform-box:fill-box;transform-origin:center;animation:draw 1.2s cubic-bezier(.22,1,.36,1) both}@keyframes draw{from{transform:scaleX(0)}}${REDUCED}` : ''
  const doc = (H, body, defs = '', css = draw) => svgDoc({ W, H, label: 'divider', decorative: true, defs, css, body })

  switch (style) {
    case 'gradient':
      return doc(12, `<rect class="draw" x="0" y="4" width="${W}" height="4" rx="2" fill="url(#g)"/>`, gradientDef('g', p))
    case 'solid':
      return doc(12, `<rect class="draw" x="0" y="5" width="${W}" height="2" rx="1" fill="${p.accent}"/>`)
    case 'dashed':
      return doc(12, `<line x1="0" y1="6" x2="${W}" y2="6" stroke="url(#g)" stroke-width="3" stroke-dasharray="18 12" stroke-linecap="round"/>`, gradientDef('g', p))
    case 'dots': {
      const dots = Array.from({ length: 40 }, (_, i) => `<circle cx="${15 + i * 30}" cy="8" r="3"/>`).join('')
      return doc(16, `<g fill="url(#g)">${dots}</g>`, `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0"><stop offset="0" stop-color="${p.glowPrimary}"/><stop offset="1" stop-color="${p.glowSecondary}"/></linearGradient>`)
    }
    case 'wave': {
      let d = 'M0 12'
      for (let x = 0; x < W; x += 60) d += ` q15 -9 30 0 t30 0`
      const css = anim ? `.wv{animation:wv 6s linear infinite}@keyframes wv{to{transform:translateX(-60px)}}${REDUCED}` : ''
      return doc(24, `<path class="wv" d="${d} q15 -9 30 0 t30 0" fill="none" stroke="url(#g)" stroke-width="3" stroke-linecap="round"/>`, `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0"><stop offset="0" stop-color="${p.glowPrimary}"/><stop offset="1" stop-color="${p.glowSecondary}"/></linearGradient>`, css)
    }
    case 'glow': {
      const css = anim ? `.sh{animation:sh 3.2s ease-in-out infinite}@keyframes sh{from{transform:translateX(-300px)}to{transform:translateX(${W}px)}}${REDUCED}` : ''
      return doc(
        16,
        `<rect x="0" y="6" width="${W}" height="4" rx="2" fill="url(#g)" opacity=".85"/><rect x="0" y="6" width="${W}" height="4" rx="2" fill="url(#g)" filter="url(#b)" opacity=".7"/>${anim ? `<rect class="sh" x="0" y="5" width="260" height="6" rx="3" fill="url(#s)"/>` : ''}`,
        `${gradientDef('g', p)}<linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="b" x="-5%" y="-300%" width="110%" height="700%"><feGaussianBlur stdDeviation="3"/></filter>`,
        css,
      )
    }
    case 'double':
      return doc(14, `<rect class="draw" x="0" y="3" width="${W}" height="2" rx="1" fill="url(#g)"/><rect class="draw" x="120" y="9" width="${W - 240}" height="2" rx="1" fill="url(#g)" opacity=".6"/>`, gradientDef('g', p))
    case 'ornament': {
      const cx = W / 2
      return doc(
        32,
        `<rect class="draw" x="40" y="15.25" width="${cx - 90}" height="1.5" fill="${p.accent}" opacity=".8"/>
<rect class="draw" x="${cx + 50}" y="15.25" width="${cx - 90}" height="1.5" fill="${p.accent}" opacity=".8"/>
<path d="M${cx} 4l12 12-12 12-12-12z" fill="none" stroke="${p.accent}" stroke-width="2"/>
<path d="M${cx} 10l6 6-6 6-6-6z" fill="${p.glowSecondary}"/>
<circle cx="${cx - 30}" cy="16" r="3" fill="${p.accent}"/><circle cx="${cx + 30}" cy="16" r="3" fill="${p.accent}"/>
<circle cx="40" cy="16" r="2.5" fill="${p.accent}"/><circle cx="${W - 40}" cy="16" r="2.5" fill="${p.accent}"/>`,
      )
    }
    case 'pixel': {
      const n = 60
      const cells = Array.from({ length: n }, (_, i) => (i % 2 ? '' : `<rect x="${i * 20}" y="4" width="16" height="8" fill="url(#g)"/>`)).join('')
      return doc(16, cells, `<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0"><stop offset="0" stop-color="${p.glowPrimary}"/><stop offset="1" stop-color="${p.glowSecondary}"/></linearGradient>`)
    }
  }
}

// ---------- typing text ----------
/**
 * Lines that type and erase themselves, one after the other (our own take on "typing SVG", as a static file).
 * Uses SMIL <animate>, which works in SVG images on GitHub in every major browser.
 */
export function renderTyping({
  lines,
  palette: p,
  fontKey = 'bebas-neue',
  fontWeight = 400,
  fontScale = 1,
  fontCss = '',
  size = 30,
  align = 'center',
  animations = true,
  colored = 'accent',
}) {
  const list = (Array.isArray(lines) ? lines : String(lines || '').split('\n')).map((s) => String(s).trim()).filter(Boolean)
  const items = list.length ? list : ['Hello, world!']
  const W = 900
  const fs = r1(size * fontScale)
  const cap = fs * 0.72
  const H = Math.ceil(cap + 28)
  const y = r1((H + cap) / 2)
  const fill = colored === 'text' ? p.text : p.accent
  const css = `${fontCss}text{font-family:'CardFont','Trebuchet MS',sans-serif;font-weight:${fontWeight}}`
  const label = items.join(' · ')
  if (!animations) {
    const x = align === 'center' ? W / 2 : 4
    return svgDoc({ W, H, label, css, body: `<text x="${x}" y="${y}" font-size="${fs}" fill="${fill}"${align === 'center' ? ' text-anchor="middle"' : ''}>${esc(items[0])}</text>` })
  }

  const charTime = 0.075
  const eraseTime = 0.035
  const hold = 1.4
  const pause = 0.35
  const slots = items.map((l) => [...l].length * charTime + hold + [...l].length * eraseTime + pause)
  const T = slots.reduce((a, b) => a + b, 0)
  let start = 0
  const parts = items.map((line, i) => {
    const chars = [...line]
    const widths = chars.map((_, k) => textWidth(chars.slice(0, k + 1).join(''), fontKey, fs, 0))
    const full = widths[widths.length - 1] || 0
    const x0 = align === 'center' ? (W - full) / 2 : 4
    const times = [0]
    const vals = [0]
    const push = (time, v) => {
      const k = +(time / T).toFixed(5)
      if (k <= times[times.length - 1]) return
      times.push(Math.min(k, 1))
      vals.push(v)
    }
    let t = start
    for (const w of widths) push((t += charTime), w)
    t += hold
    for (let k = widths.length - 2; k >= -1; k--) push((t += eraseTime), k >= 0 ? widths[k] : 0)
    if (times[times.length - 1] < 1) {
      times.push(1)
      vals.push(0)
    }
    start += slots[i]
    const kt = times.join(';')
    const wv = vals.map((v) => r1(v + (v ? 2 : 0))).join(';')
    const cx = vals.map((v) => r1(x0 + v + 3)).join(';')
    const op = vals.map((v, k) => (v > 0 || (k > 0 && vals[k - 1] > 0) ? 1 : 0)).join(';')
    return `<clipPath id="c${i}"><rect x="${r1(x0 - 2)}" y="0" width="0" height="${H}"><animate attributeName="width" dur="${r1(T)}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt}" values="${wv}"/></rect></clipPath>
<text x="${r1(x0)}" y="${y}" font-size="${fs}" fill="${fill}" clip-path="url(#c${i})">${esc(line)}</text>
<rect y="${r1(y - cap - 2)}" width="3" height="${r1(cap + 6)}" fill="${fill}" opacity="0"><animate attributeName="x" dur="${r1(T)}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt}" values="${cx}"/><animate attributeName="opacity" dur="${r1(T)}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${kt}" values="${op}"/></rect>`
  })
  return svgDoc({ W, H, label, css, body: parts.join('\n') })
}
