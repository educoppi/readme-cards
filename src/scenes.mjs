// Themed scenes (drawn behind the content) and effect layers (animated overlays such as rain or fireflies).
// Pure SVG + CSS, so they work inside README images (no scripts, no external files).
//
// Everything is drawn with the palette classes from render.mjs (.tx text, .ac accent, .c1/.c2 glows, .st/.sa/.s1
// strokes), so scenes follow the theme, custom colors and the light mode theme. Random layouts use a fixed seed:
// the same inputs always give the same SVG, so the Action never commits a card that didn't really change.

export const SCENES = ['none', 'city', 'mountains', 'forest', 'space', 'horizon', 'circuit']
export const EFFECTS = ['rain', 'snow', 'stars', 'fireflies', 'embers', 'binary']

const r1 = (v) => Math.round(v * 10) / 10

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const between = (rand, min, max) => min + rand() * (max - min)

// ---------- scenes ----------

/** Night skyline: two layers of buildings and windows that light up and go dark. */
function city(W, H) {
  const rand = rng(7)
  const layer = (minW, maxW, minH, maxH) => {
    const blocks = []
    for (let x = -10; x < W + 10; ) {
      const w = between(rand, minW, maxW)
      blocks.push({ x, w, h: between(rand, minH, maxH) })
      x += w + between(rand, 0, 6)
    }
    return blocks
  }
  const path = (blocks) => blocks.map((b) => `M${r1(b.x)} ${H}V${r1(H - b.h)}h${r1(b.w)}V${H}z`).join('')
  const back = layer(46, 96, H * 0.22, H * 0.42)
  const front = layer(34, 74, H * 0.1, H * 0.27)

  const windows = [[], [], []]
  for (const b of front) {
    for (let y = H - b.h + 10; y < H - 12; y += 13) {
      for (let x = b.x + 7; x < b.x + b.w - 8; x += 11) {
        if (rand() < 0.16) windows[Math.floor(rand() * 3)].push(`<rect x="${r1(x)}" y="${r1(y)}" width="4" height="5"/>`)
      }
    }
  }
  return {
    svg: `<g class="scene">
    <path class="tx" fill-opacity=".045" d="${path(back)}"/>
    <path class="tx" fill-opacity=".075" d="${path(front)}"/>
    ${windows.map((w, i) => `<g class="ac win w${i}" fill-opacity=".55">${w.join('')}</g>`).join('\n    ')}
  </g>`,
    css: `.win{animation:win 7s ease-in-out infinite}.w1{animation-delay:-2.3s}.w2{animation-delay:-4.6s}
    @keyframes win{0%,100%{opacity:1}45%{opacity:.25}55%{opacity:.25}}`,
  }
}

/** Ridge after ridge fading into the distance, under a big moon. */
function mountains(W, H) {
  const rand = rng(21)
  const ridge = (base, amp, step) => {
    let d = `M0 ${H}V${r1(base)}`
    let y = base
    for (let x = step; x <= W + step; x += step) {
      y = Math.min(Math.max(y + between(rand, -amp, amp), base - amp * 1.6), base + amp * 0.6)
      d += `L${r1(x)} ${r1(y)}`
    }
    return `${d}V${H}z`
  }
  const moonX = W - 110
  return {
    svg: `<g class="scene">
    <circle class="tx" cx="${moonX}" cy="74" r="64" fill-opacity=".025"/>
    <circle class="tx" cx="${moonX}" cy="74" r="30" fill-opacity=".09"/>
    <path class="c2" fill-opacity=".09" d="${ridge(H * 0.56, 34, 46)}"/>
    <path class="c1" fill-opacity=".07" d="${ridge(H * 0.7, 26, 38)}"/>
    <path class="tx" fill-opacity=".06" d="${ridge(H * 0.84, 18, 30)}"/>
  </g>`,
    css: '',
  }
}

/** Pine forest at night with mist drifting between the trees. */
function forest(W, H) {
  const rand = rng(33)
  const pine = (x, base, h) => {
    const w = h * 0.36
    const tiers = 3
    let d = ''
    for (let i = 0; i < tiers; i++) {
      const top = base - h + (i * h) / (tiers + 0.5)
      const bottom = top + h / 2.1
      const half = (w / 2) * (0.6 + i * 0.25)
      d += `M${r1(x)} ${r1(top)}L${r1(x + half)} ${r1(bottom)}H${r1(x - half)}z`
    }
    return d + `M${r1(x - 2)} ${r1(base - h * 0.12)}h4V${r1(base)}h-4z`
  }
  const row = (count, minH, maxH, baseJitter) => {
    let d = ''
    for (let i = 0; i < count; i++) {
      const x = (i + between(rand, 0.1, 0.9)) * (W / count)
      d += pine(x, H + between(rand, 0, baseJitter), between(rand, minH, maxH))
    }
    return d
  }
  return {
    svg: `<g class="scene">
    <path class="c2" fill-opacity=".07" d="${row(Math.round(W / 34), H * 0.32, H * 0.5, 8)}"/>
    <rect class="tx mist" x="-${W / 2}" y="${r1(H * 0.66)}" width="${W * 2}" height="${r1(H * 0.12)}" rx="40" fill-opacity=".035"/>
    <path class="tx" fill-opacity=".075" d="${row(Math.round(W / 52), H * 0.2, H * 0.36, 4)}"/>
    <rect class="tx mist b" x="-${W / 2}" y="${r1(H * 0.84)}" width="${W * 2}" height="${r1(H * 0.1)}" rx="30" fill-opacity=".04"/>
  </g>`,
    css: `.mist{animation:mist 18s ease-in-out infinite alternate}.mist.b{animation-duration:13s;animation-direction:alternate-reverse}
    @keyframes mist{from{transform:translateX(-${Math.round(W * 0.18)}px)}to{transform:translateX(${Math.round(W * 0.18)}px)}}`,
  }
}

/** Deep space: a ringed planet, a field of stars and a shooting star now and then. */
function space(W, H) {
  const rand = rng(45)
  const stars = [[], [], []]
  for (let i = 0; i < Math.round((W * H) / 5200); i++) {
    stars[i % 3].push(`<circle cx="${r1(rand() * W)}" cy="${r1(rand() * H)}" r="${r1(between(rand, 0.5, 1.5))}"/>`)
  }
  const px = W - 150
  const py = H - 50
  return {
    svg: `<g class="scene">
    ${stars.map((s, i) => `<g class="tx twk t${i}" fill-opacity=".7">${s.join('')}</g>`).join('\n    ')}
    <defs><linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop class="g0" offset="0"/><stop class="g1" offset="1"/></linearGradient></defs>
    <g transform="rotate(-16 ${px} ${py})">
      <ellipse class="st" cx="${px}" cy="${py}" rx="132" ry="20" fill="none" stroke-opacity=".12" stroke-width="2"/>
      <circle cx="${px}" cy="${py}" r="66" fill="url(#pl)" fill-opacity=".28"/>
      <path class="st" d="M${px - 132} ${py}A132 20 0 0 0 ${px + 132} ${py}" fill="none" stroke-opacity=".2" stroke-width="2"/>
    </g>
    <line class="st shoot" opacity="0" x1="${r1(W * 0.25)}" y1="40" x2="${r1(W * 0.25 + 70)}" y2="20" stroke-opacity=".5" stroke-width="1.5" stroke-linecap="round"/>
  </g>`,
    css: `.twk{animation:twk 4s ease-in-out infinite}.t1{animation-delay:-1.3s}.t2{animation-delay:-2.6s}
    @keyframes twk{0%,100%{opacity:1}50%{opacity:.3}}
    .shoot{opacity:0;animation:shoot 9s ease-in 2s infinite}
    @keyframes shoot{0%{opacity:0;transform:translate(0,0)}2%{opacity:1}9%{opacity:0;transform:translate(260px,-74px)}100%{opacity:0}}`,
  }
}

/** Retro horizon: a striped sun setting behind a grid floor that rolls towards you. */
function horizon(W, H, o) {
  const hy = Math.round(H * 0.6)
  const cx = W / 2
  const r = Math.round(Math.min(110, H * 0.3))
  const floor = H - hy
  let stripes = ''
  for (let i = 0; i < 6; i++) {
    const y = hy - r * 0.62 + i * r * 0.13
    stripes += `<rect x="${cx - r}" y="${r1(y)}" width="${2 * r}" height="${r1(2 + i * 1.6)}"/>`
  }
  let rays = ''
  for (let x = -W; x <= 2 * W; x += 90) rays += `M${cx} ${hy}L${x} ${H}`
  const lines = o.animations
    ? Array.from({ length: 7 }, (_, i) => `<line class="hz" x1="0" y1="${hy}" x2="${W}" y2="${hy}" style="animation-delay:-${(i * 0.6).toFixed(1)}s"/>`).join('')
    : Array.from({ length: 7 }, (_, i) => {
        const y = r1(hy + floor * ((i + 1) / 7) ** 2)
        return `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`
      }).join('')
  return {
    svg: `<g class="scene">
    <defs>
      <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop class="g0" offset="0"/><stop class="g1" offset="1"/></linearGradient>
      <mask id="sunm"><rect width="${W}" height="${hy}" fill="#fff"/><g fill="#000">${stripes}</g></mask>
    </defs>
    <circle cx="${cx}" cy="${hy}" r="${r}" fill="url(#sun)" fill-opacity=".3" mask="url(#sunm)"/>
    <rect class="c2" y="${hy}" width="${W}" height="${floor}" fill-opacity=".05"/>
    <path class="s1" d="${rays}" stroke-opacity=".13" fill="none"/>
    <g class="s1" stroke-opacity=".16">${lines}</g>
    <rect class="c1" y="${hy - 1}" width="${W}" height="2" fill-opacity=".35"/>
  </g>`,
    css: `.hz{animation:hz 4.2s cubic-bezier(.55,0,1,.45) infinite}
    @keyframes hz{from{transform:translateY(0);opacity:0}20%{opacity:1}to{transform:translateY(${floor}px);opacity:1}}`,
  }
}

/** Circuit board: traces and pads with pulses of light running along them. */
function circuit(W, H, o) {
  const rand = rng(58)
  const G = 20
  const snap = (v) => Math.round(v / G) * G
  let base = ''
  let pads = ''
  let pulses = ''
  const count = Math.round(W / 70)
  for (let i = 0; i < count; i++) {
    let x = snap(rand() * W)
    let y = snap(rand() * H)
    let d = `M${x} ${y}`
    let horizontal = rand() < 0.5
    for (let s = 0; s < 3 + Math.floor(rand() * 3); s++) {
      const len = snap(between(rand, 40, 180)) * (rand() < 0.5 ? -1 : 1)
      if (horizontal) x = Math.min(Math.max(x + len, 0), W)
      else y = Math.min(Math.max(y + len, 0), H)
      d += horizontal ? `H${x}` : `V${y}`
      horizontal = !horizontal
    }
    base += d
    pads += `<circle cx="${x}" cy="${y}" r="3.5"/>`
    if (o.animations && i % 2 === 0) {
      const dur = between(rand, 3, 6).toFixed(1)
      pulses += `<path class="pulse" d="${d}" pathLength="100" style="animation-duration:${dur}s;animation-delay:-${(rand() * 5).toFixed(1)}s"/>`
    }
  }
  return {
    svg: `<g class="scene">
    <path class="st" d="${base}" fill="none" stroke-opacity=".07" stroke-width="2"/>
    <g class="st" fill="none" stroke-opacity=".12" stroke-width="2">${pads}</g>
    <g class="sa" fill="none" stroke-width="2" stroke-linecap="round" stroke-opacity=".6">${pulses}</g>
  </g>`,
    css: `.pulse{stroke-dasharray:8 92;stroke-dashoffset:100;animation:pulse-run 4s linear infinite}
    @keyframes pulse-run{to{stroke-dashoffset:0}}`,
  }
}

const SCENE_BUILDERS = { city, mountains, forest, space, horizon, circuit }

// ---------- effects ----------
// Falling/rising layers are a pattern tile moved by exactly one tile height, so the loop is seamless and the
// markup stays tiny no matter how big the card is.

function tileLayer({ id, W, H, tile, content, cls, opacity, move, seconds, rotate = 0 }) {
  const m = 480
  const rect = `<rect class="fx-${id}" x="-${m}" y="-${m}" width="${W + 2 * m}" height="${H + 2 * m}" fill="url(#${id})"/>`
  return {
    svg: `<pattern id="${id}" width="${tile[0]}" height="${tile[1]}" patternUnits="userSpaceOnUse"><g class="${cls}" ${opacity}>${content}</g></pattern>
    <g${rotate ? ` transform="rotate(${rotate} ${W / 2} ${H / 2})"` : ''}>${rect}</g>`,
    css: `.fx-${id}{animation:fx-${id} ${seconds}s linear infinite}@keyframes fx-${id}{to{transform:translateY(${move}px)}}`,
  }
}

function dots(rand, [tw, th], n, minR, maxR) {
  let s = ''
  for (let i = 0; i < n; i++) s += `<circle cx="${r1(rand() * tw)}" cy="${r1(rand() * th)}" r="${r1(between(rand, minR, maxR))}"/>`
  return s
}

const EFFECT_BUILDERS = {
  rain(W, H) {
    const rand = rng(101)
    const drops = ([tw, th], n, len) => {
      let s = ''
      for (let i = 0; i < n; i++) {
        const x = r1(rand() * tw)
        const y = r1(rand() * (th - len))
        s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${r1(y + len)}"/>`
      }
      return s
    }
    const a = tileLayer({ id: 'rnA', W, H, tile: [70, 120], content: drops([70, 120], 4, 14), cls: 'st', opacity: 'stroke-opacity=".2" stroke-width="1.2" stroke-linecap="round"', move: 120, seconds: 0.55, rotate: 12 })
    const b = tileLayer({ id: 'rnB', W, H, tile: [130, 200], content: drops([130, 200], 4, 24), cls: 'st', opacity: 'stroke-opacity=".12" stroke-width="1.6" stroke-linecap="round"', move: 200, seconds: 0.75, rotate: 12 })
    return { svg: a.svg + b.svg, css: a.css + b.css }
  },
  snow(W, H) {
    const rand = rng(202)
    const a = tileLayer({ id: 'snA', W, H, tile: [260, 260], content: dots(rand, [260, 260], 16, 0.8, 1.8), cls: 'tx', opacity: 'fill-opacity=".5"', move: 260, seconds: 16 })
    const b = tileLayer({ id: 'snB', W, H, tile: [410, 410], content: dots(rand, [410, 410], 12, 1.8, 3.2), cls: 'tx', opacity: 'fill-opacity=".3"', move: 410, seconds: 21 })
    return {
      svg: `<g class="sway">${a.svg}</g><g class="sway b">${b.svg}</g>`,
      css: `${a.css}${b.css}.sway{animation:sway 5s ease-in-out infinite alternate}.sway.b{animation-duration:7s}@keyframes sway{from{transform:translateX(-14px)}to{transform:translateX(14px)}}`,
    }
  },
  stars(W, H) {
    const rand = rng(303)
    const groups = [[], [], []]
    for (let i = 0; i < Math.round((W * H) / 9000); i++) {
      const x = r1(rand() * W)
      const y = r1(rand() * H)
      const s = r1(between(rand, 2, 4))
      // four-pointed sparkle
      groups[i % 3].push(`<path d="M${x} ${r1(y - s)}Q${x} ${y} ${r1(x + s)} ${y}Q${x} ${y} ${x} ${r1(y + s)}Q${x} ${y} ${r1(x - s)} ${y}Q${x} ${y} ${x} ${r1(y - s)}z"/>`)
    }
    return {
      svg: groups.map((g, i) => `<g class="tx spk k${i}" fill-opacity=".7">${g.join('')}</g>`).join(''),
      css: `.spk{animation:spk 3s ease-in-out infinite}.k1{animation-delay:-1s}.k2{animation-delay:-2s}@keyframes spk{0%,100%{opacity:.15}50%{opacity:1}}`,
    }
  },
  fireflies(W, H) {
    const rand = rng(404)
    let flies = ''
    for (let i = 0; i < Math.round(W / 85); i++) {
      const x = r1(rand() * W)
      const y = r1(between(rand, H * 0.25, H * 0.95))
      const dur = between(rand, 6, 11).toFixed(1)
      flies += `<g class="fly f${i % 3}" style="animation-duration:${dur}s;animation-delay:-${(rand() * 8).toFixed(1)}s"><circle cx="${x}" cy="${y}" r="6" fill-opacity=".18"/><circle cx="${x}" cy="${y}" r="1.8"/></g>`
    }
    return {
      svg: `<g class="ac">${flies}</g>`,
      css: `.fly{animation:fly0 8s ease-in-out infinite}.f1{animation-name:fly1}.f2{animation-name:fly2}
    @keyframes fly0{0%,100%{transform:translate(0,0);opacity:.2}30%{opacity:1}50%{transform:translate(26px,-18px)}75%{transform:translate(-10px,-30px);opacity:.4}}
    @keyframes fly1{0%,100%{transform:translate(0,0);opacity:.9}40%{transform:translate(-22px,-12px);opacity:.2}70%{transform:translate(14px,-26px);opacity:1}}
    @keyframes fly2{0%,100%{transform:translate(0,0);opacity:.5}25%{transform:translate(12px,14px);opacity:1}60%{transform:translate(30px,-8px);opacity:.15}}`,
    }
  },
  embers(W, H) {
    const rand = rng(505)
    const a = tileLayer({ id: 'emA', W, H, tile: [280, 320], content: dots(rand, [280, 320], 11, 0.8, 1.8), cls: 'ac', opacity: 'fill-opacity=".7"', move: -320, seconds: 12 })
    const b = tileLayer({ id: 'emB', W, H, tile: [430, 470], content: dots(rand, [430, 470], 8, 1.5, 2.6), cls: 'c1', opacity: 'fill-opacity=".45"', move: -470, seconds: 17 })
    return {
      svg: `<g class="flk">${a.svg}${b.svg}</g>`,
      css: `${a.css}${b.css}.flk{animation:flk 2.4s ease-in-out infinite alternate}@keyframes flk{from{opacity:.55}to{opacity:1}}`,
    }
  },
  binary(W, H) {
    const rand = rng(606)
    const column = ([tw, th], cols, size) => {
      let s = ''
      for (let c = 0; c < cols; c++) {
        const x = r1((c + 0.5) * (tw / cols))
        for (let y = size; y < th; y += size * 1.25) s += `<text x="${x}" y="${r1(y)}">${rand() < 0.5 ? 0 : 1}</text>`
      }
      return `<g font-size="${size}" text-anchor="middle">${s}</g>`
    }
    const a = tileLayer({ id: 'bnA', W, H, tile: [56, 180], content: column([56, 180], 2, 11), cls: 'c1', opacity: 'fill-opacity=".16"', move: 180, seconds: 9 })
    const b = tileLayer({ id: 'bnB', W, H, tile: [96, 260], content: column([96, 260], 2, 15), cls: 'c2', opacity: 'fill-opacity=".09"', move: 260, seconds: 14 })
    return { svg: a.svg + b.svg, css: a.css + b.css }
  },
}

/** Validates a comma-separated effects list. */
export function parseEffects(value) {
  const list = String(value || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  for (const e of list) {
    if (!EFFECTS.includes(e)) throw new Error(`effects must be a comma-separated list of ${EFFECTS.join(', ')}, got "${e}"`)
  }
  return [...new Set(list)]
}

/** SVG and CSS for the scene and effects of a card of W x H. */
export function decorations(W, H, o) {
  const parts = []
  if (o.scene && o.scene !== 'none') parts.push(SCENE_BUILDERS[o.scene](W, H, o))
  for (const e of o.effects || []) parts.push(EFFECT_BUILDERS[e](W, H, o))
  return {
    svg: parts.map((p) => p.svg).join('\n  '),
    css: o.animations ? parts.map((p) => p.css).filter(Boolean).join('\n    ') : '',
  }
}
