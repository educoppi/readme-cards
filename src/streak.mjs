// Streak card: total contributions, current streak and longest streak, from the contribution calendar.
// Pure functions with no Node.js APIs (shared with the editor site), like render.mjs.
//
// Days are calendar days as GitHub reports them (UTC). A streak is not broken while today has no contributions
// yet: it only ends once a whole day goes by without any.
import { textWidth } from './metrics.mjs'

export const STREAK_STYLES = ['ring', 'flame', 'pulse', 'calendar']

const DAY = 86400000
const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10)
const dayMs = (date) => Date.parse(`${date}T00:00:00Z`)
const NONE = { length: 0, start: null, end: null }

// ---------- data ----------
/**
 * @param days  [{ date: 'YYYY-MM-DD', count }] in any order; missing days count as 0, repeated days keep the highest
 * @param today 'YYYY-MM-DD' (UTC); later days are ignored
 */
export function computeStreaks(days, today) {
  const counts = new Map()
  for (const { date, count } of days) {
    if (date <= today) counts.set(date, Math.max(counts.get(date) || 0, Number(count) || 0))
  }
  const active = [...counts.keys()].filter((d) => counts.get(d) > 0).sort()
  const total = active.reduce((sum, d) => sum + counts.get(d), 0)
  const has = (d) => (counts.get(d) || 0) > 0

  let longest = NONE
  let run = NONE
  for (const d of active) {
    run = run.length && isoDay(dayMs(run.end) + DAY) === d ? { ...run, length: run.length + 1, end: d } : { length: 1, start: d, end: d }
    if (run.length > longest.length) longest = run
  }

  const end = has(today) ? today : isoDay(dayMs(today) - DAY)
  let t = dayMs(end)
  let length = 0
  while (has(isoDay(t))) {
    length++
    t -= DAY
  }
  const current = length ? { length, start: isoDay(t + DAY), end } : NONE

  return { total, first: active[0] || null, last: active.at(-1) || null, current, longest }
}

/** What the streak card needs: the streaks plus the recent days for the calendar style. */
export function streakData(days, today) {
  const since = isoDay(dayMs(today) - 200 * DAY)
  return { ...computeStreaks(days, today), today, days: days.filter((d) => d.date >= since && d.date <= today) }
}

/** Sample contributions for previews: a 12-day streak still going and a 34-day record. */
export function demoStreakData(today = new Date().toISOString().slice(0, 10)) {
  let seed = 7
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const days = []
  for (let i = 400; i >= 0; i--) {
    let count = rand() < 0.62 ? 1 + Math.floor(rand() * rand() * 14) : 0
    if (i < 12) count ||= 1 + Math.floor(rand() * 6)
    if (i === 12 || i === 121 || i === 156) count = 0
    if (i > 121 && i < 156) count ||= 1 + Math.floor(rand() * 9)
    days.push({ date: isoDay(dayMs(today) - i * DAY), count })
  }
  return streakData(days, today)
}

// ---------- rendering ----------
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** Throws on a locale that Intl does not understand. */
export function checkLocale(locale) {
  try {
    new Intl.DateTimeFormat(locale)
  } catch {
    throw new Error(`date_locale must be a language tag such as en-US or pt-BR, got "${locale}"`)
  }
  return locale
}

function dateText(data, o) {
  const fmt = (date) =>
    new Intl.DateTimeFormat(o.dateLocale, {
      month: 'short',
      day: 'numeric',
      ...(date.slice(0, 4) === data.today.slice(0, 4) ? {} : { year: 'numeric' }),
      timeZone: 'UTC',
    }).format(new Date(`${date}T00:00:00Z`))
  const range = (s) => (!s.length ? '' : s.start === s.end ? fmt(s.start) : `${fmt(s.start)} - ${fmt(s.end)}`)
  return {
    total: data.first ? `${fmt(data.first)} - ${o.streakLabels[3]}` : '',
    // no streak going: when the last one ended, so the card only changes when something real happens
    current: data.current.length ? range(data.current) : data.last ? fmt(data.last) : '',
    longest: range(data.longest),
  }
}

/** Font size that keeps `text` within `maxWidth`. */
function fit(text, o, size, spacing, maxWidth) {
  const w = textWidth(text, o.fontKey, size, spacing)
  if (w <= maxWidth) return +size.toFixed(1)
  const gaps = spacing * Math.max([...text].length - 1, 0)
  return +((size * (maxWidth - gaps)) / (w - gaps)).toFixed(1)
}

// A flame in a 24x24 box, plus its bright core.
const FLAME = 'M12 1.2c.7 3.3 2.8 5 4.6 7 1.8 2 3.2 4.1 3.2 7a7.8 7.8 0 0 1-15.6 0c0-2.7 1.3-4.9 3.1-6.5-.1 2 .7 3.4 2 4.1.2-4.5 1.2-8.4 2.7-11.6z'
const CORE = 'M12 12.6c1.8 1.7 3.3 3.2 3.3 5.3a3.3 3.3 0 0 1-6.6 0c0-2.1 1.5-3.6 3.3-5.3z'
const flame = (cx, top, h, core = true) => {
  const s = h / 24
  return `<g transform="translate(${+(cx - 12 * s).toFixed(1)} ${+top.toFixed(1)}) scale(${+s.toFixed(3)})"><g class="sk-flk"><path d="${FLAME}" fill="url(#grad)"/>${core ? `<path class="sk-core" d="${CORE}" fill="#fff" fill-opacity=".85"/>` : ''}</g></g>`
}

/**
 * Body, summary and extra CSS of the streak card (W x H = 600 x 380).
 * @param data    the result of streakData() / demoStreakData()
 * @param options the result of resolveOptions() (card: 'streak')
 * @param formatNumber (value, format) => string, from render.mjs
 */
export function streakParts(data, o, formatNumber) {
  const W = 600
  const fs = (size) => +(size * o.fontScale).toFixed(1)
  const [lTotal, lCurrent, lLongest] = o.streakLabels.map((l) => l.toUpperCase())
  const dates = dateText(data, o)
  const num = (v) => formatNumber(v, o.numberFormat)
  const style = o.streakStyle
  const compact = style === 'calendar'
  const COL = 172

  // vertical rhythm: the center visual sits at cy, then a row of labels and a row of dates
  const cy = compact ? 0 : 150
  const numSize = fs(compact ? 46 : 60)
  const numY = compact ? 102 : cy + numSize * 0.36
  const labelY = compact ? 136 : 262
  const dateY = compact ? 160 : 290
  const labelSize = fs(compact ? 16 : 18)
  const dateSize = fs(compact ? 13 : 15)

  const text = (x, y, cls, size, value, spacing = 0, delay = 0, extra = '') =>
    value
      ? `<text class="${cls} rise" style="animation-delay:${delay.toFixed(2)}s" x="${x}" y="${+y.toFixed(1)}" font-size="${fit(value, o, size, spacing, COL)}"${spacing ? ` letter-spacing="${spacing}"` : ''} text-anchor="middle"${extra}>${esc(value)}</text>`
      : ''
  const column = (x, value, label, date, delay, { labelCls = 'tx', showNumber = true } = {}) =>
    [
      showNumber && text(x, numY, 'tx', numSize, value, 0, delay),
      text(x, labelY, labelCls, labelSize, label, 1.5, delay + 0.08, labelCls === 'tx' ? ' fill-opacity=".86"' : ''),
      text(x, dateY, 'mu', dateSize, date, 0.5, delay + 0.14),
    ]
      .filter(Boolean)
      .join('\n  ')
  const divTop = compact ? 64 : 80
  const divH = compact ? 108 : 230
  const dividers = `<rect class="tx" x="199.5" y="${divTop}" width="1" height="${divH}" fill-opacity=".08"/>
  <rect class="tx" x="399.5" y="${divTop}" width="1" height="${divH}" fill-opacity=".08"/>`

  const sides = `${column(100, num(data.total), lTotal, dates.total, 0.1)}
  ${column(500, num(data.longest.length), lLongest, dates.longest, 0.3)}`
  let center = ''
  let css = ''

  if (style === 'ring') {
    const r = 64
    const share = data.longest.length ? Math.min(data.current.length / data.longest.length, 1) : 0
    const len = data.current.length ? +Math.max(share * 88, 2).toFixed(2) : 0
    const size = fs(56)
    // the ring leaves a gap at the top (12% of it) for the flame
    const arc = (cls, dash, extra = '') =>
      `<circle class="${cls}" cx="300" cy="${cy}" r="${r}" fill="none" stroke-width="8" stroke-linecap="round" pathLength="100" stroke-dasharray="${dash}" transform="rotate(-68.4 300 ${cy})"${extra}/>`
    center = `<g class="sk-ring">
    ${arc('st', '88 12', ' stroke-opacity=".1"')}
    ${len ? arc('sk-arc', `${len} 100`, ' stroke="url(#grad)"') : ''}
    <circle class="c1 sk-halo" cx="300" cy="${cy - r}" r="17" fill-opacity=".22"/>
    ${flame(300, cy - r - 17, 32)}
  </g>
  ${text(300, cy + size * 0.36, 'tx', size, String(data.current.length), 0, 0.2)}
  ${column(300, '', lCurrent, dates.current, 0.2, { labelCls: 'ac', showNumber: false })}`
    css = `.sk-arc{animation:sk-arc 1.6s cubic-bezier(.22,1,.36,1) .3s both}@keyframes sk-arc{from{stroke-dashoffset:${len}}}`
  } else if (style === 'pulse') {
    const r = 60
    const size = fs(52)
    const block = size * 0.72 + 6 + 24
    center = `<circle class="c1" cx="300" cy="${cy}" r="${r}" fill-opacity=".08"/>
  <circle class="sa sk-wave" cx="300" cy="${cy}" r="${r}" fill="none" stroke-width="2" opacity="0"/>
  <circle class="sa sk-wave b" cx="300" cy="${cy}" r="${r}" fill="none" stroke-width="2" opacity="0"/>
  <circle class="sa" cx="300" cy="${cy}" r="${r}" fill="none" stroke-width="2.5" stroke-opacity=".7"/>
  ${flame(300, cy - block / 2 - 2, 24)}
  ${text(300, cy + block / 2, 'tx', size, String(data.current.length), 0, 0.2)}
  ${column(300, '', lCurrent, dates.current, 0.2, { labelCls: 'ac', showNumber: false })}`
    css = `.sk-wave{transform-box:fill-box;transform-origin:center;animation:sk-wave 3s cubic-bezier(.2,.6,.4,1) infinite}.sk-wave.b{animation-delay:-1.5s}
    @keyframes sk-wave{from{transform:scale(1);opacity:.7}to{transform:scale(1.7);opacity:0}}`
  } else if (style === 'flame') {
    const h = 150
    const size = fs(54)
    const top = cy - h * 0.6
    let sparks = ''
    for (let i = 0; i < 6; i++) {
      const x = 300 + [-22, 14, -6, 26, -30, 4][i]
      sparks += `<circle class="${i % 2 ? 'c2' : 'ac'} sk-spark" cx="${x}" cy="${+(top + 26).toFixed(1)}" r="${i % 3 ? 1.6 : 2.4}" opacity="0" style="animation-delay:-${(i * 0.45).toFixed(2)}s"/>`
    }
    center = `<circle class="c1 sk-halo" cx="300" cy="${cy}" r="70" fill-opacity=".12"/>
  <g opacity=".5">${flame(300, top, h, false)}</g>
  ${sparks}
  ${text(300, top + h * 0.66 + size * 0.36, 'tx', size, String(data.current.length), 0, 0.2)}
  ${column(300, '', lCurrent, dates.current, 0.2, { labelCls: 'ac', showNumber: false })}`
    css = `.sk-spark{animation:sk-spark 2.7s ease-out infinite}
    @keyframes sk-spark{0%{opacity:0;transform:translate(0,0)}15%{opacity:1}100%{opacity:0;transform:translate(6px,-58px)}}`
  } else {
    // calendar: the last 26 weeks, one column per week (Sunday on top), like the GitHub contribution graph
    const weeks = 26
    const cell = 14
    const step = 17
    const x0 = (W - (weeks * step - 3)) / 2
    const y0 = 196
    const counts = new Map(data.days.map((d) => [d.date, d.count]))
    const todayMs = dayMs(data.today)
    const weekday = new Date(todayMs).getUTCDay()
    const startMs = todayMs - ((weeks - 1) * 7 + weekday) * DAY
    let max = 0
    for (let t = startMs; t <= todayMs; t += DAY) max = Math.max(max, counts.get(isoDay(t)) || 0)
    const OPACITY = [0.07, 0.32, 0.55, 0.78, 1]
    let cols = ''
    for (let w = 0; w < weeks; w++) {
      let cells = ''
      for (let d = 0; d < 7; d++) {
        const t = startMs + (w * 7 + d) * DAY
        if (t > todayMs) break
        const c = counts.get(isoDay(t)) || 0
        const level = c ? Math.min(4, Math.max(1, Math.ceil((4 * c) / max))) : 0
        cells += `<rect class="${level ? 'ac' : 'tx'}" x="${+(x0 + w * step).toFixed(1)}" y="${y0 + d * step}" width="${cell}" height="${cell}" rx="3" fill-opacity="${OPACITY[level]}"/>`
      }
      cols += `<g class="sk-pop" style="animation-delay:${(0.25 + w * 0.03).toFixed(2)}s">${cells}</g>`
    }
    const tx = +(x0 + (weeks - 1) * step).toFixed(1)
    const ty = y0 + weekday * step
    center = `${column(300, String(data.current.length), lCurrent, dates.current, 0.2, { labelCls: 'ac' })}
  ${cols}
  <rect class="st sk-today" x="${tx - 2}" y="${ty - 2}" width="${cell + 4}" height="${cell + 4}" rx="4.5" fill="none" stroke-width="1.5" stroke-opacity=".8"/>`
    css = `.sk-pop{animation:sk-pop .6s cubic-bezier(.22,1,.36,1) both}@keyframes sk-pop{from{opacity:0;transform:translateY(8px)}}
    .sk-today{animation:sk-today 2s ease-in-out infinite}@keyframes sk-today{0%,100%{opacity:1}50%{opacity:.25}}`
  }

  if (style !== 'calendar') {
    css += `
    .sk-flk{transform-box:fill-box;transform-origin:50% 100%;animation:sk-flk 1.8s ease-in-out infinite}
    .sk-core{transform-box:fill-box;transform-origin:50% 100%;animation:sk-flk 1.1s ease-in-out -.4s infinite}
    @keyframes sk-flk{0%,100%{transform:scale(1,1)}25%{transform:scale(.95,1.06)}50%{transform:scale(1.04,.95)}75%{transform:scale(.97,1.04)}}
    .sk-halo{animation:sk-halo 2.4s ease-in-out infinite}@keyframes sk-halo{0%,100%{opacity:.6}50%{opacity:1}}`
  }

  const days = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
  const summary = `GitHub contribution streak: ${data.total} total contributions, current streak ${days(data.current.length)}, longest streak ${days(data.longest.length)}.`
  return { body: `  ${dividers}\n  ${sides}\n  ${center}`, summary, css }
}
