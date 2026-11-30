// A small GitHub-flavored Markdown renderer for the live preview (the editor can also ask GitHub's own /markdown API
// for an exact render). Handles what profile READMEs use: headings, paragraphs, emphasis, links, images, lists, task
// lists, quotes and GitHub alerts, code, tables, rules and raw HTML blocks. The HTML is sanitized by the page (DOM),
// so this module stays free of browser APIs.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** "About me!" -> "about-me", like GitHub's heading anchors. */
export const anchor = (text) =>
  String(text)
    .replace(/<[^>]+>/g, '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')

function inline(src, opts) {
  const codes = []
  let s = String(src).replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, code) => {
    codes.push(`<code>${esc(code.trim())}</code>`)
    return `\u0000${codes.length - 1}\u0000`
  })
  // keep inline HTML as is, escape stray < and &
  s = s.replace(/&(?!#?\w+;)/g, '&amp;').replace(/<(?![a-zA-Z/!])/g, '&lt;')
  const url = (u) => opts.resolve(u.trim().replace(/^<|>$/g, '').replace(/&amp;/g, '&'))
  const q = (t) => String(t).replace(/"/g, '&quot;')
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, alt, u, title) => `<img src="${esc(url(u))}" alt="${q(alt)}"${title ? ` title="${q(title)}"` : ''}>`)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (_, text, u, title) => `<a href="${esc(url(u))}"${title ? ` title="${q(title)}"` : ''}>${text}</a>`)
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_, pre, u) => `${pre}<a href="${esc(u)}">${esc(u)}</a>`)
  s = s.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  s = s.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, '<strong>$2</strong>')
  s = s.replace(/(^|[^*\w])\*(?=\S)([^*]*?\S)\*(?!\*)/g, '$1<em>$2</em>')
  s = s.replace(/(^|[^_\w])_(?=\S)([^_]*?\S)_(?!\w)/g, '$1<em>$2</em>')
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>')
  s = s.replace(/ {2,}\n|\\\n/g, '<br>\n')
  s = s.replace(/:([a-z0-9_+-]+):/g, (m, name) => EMOJI[name] || m)
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[i])
}

const EMOJI = { rocket: '🚀', fire: '🔥', star: '⭐', sparkles: '✨', wave: '👋', heart: '❤️', zap: '⚡', tada: '🎉', computer: '💻', books: '📚', seedling: '🌱', telescope: '🔭', speech_balloon: '💬', mailbox: '📫', smile: '😄', coffee: '☕' }
const ALERTS = { NOTE: 'Note', TIP: 'Tip', IMPORTANT: 'Important', WARNING: 'Warning', CAUTION: 'Caution' }
const HTML_BLOCK = /^\s*<\/?(p|div|picture|source|img|a|h[1-6]|table|thead|tbody|tr|td|th|details|summary|br|hr|ul|ol|li|pre|blockquote|section|center|span|b|i|em|strong|sub|sup|kbd|video|svg|!--)\b/i

/**
 * @param md            Markdown text
 * @param opts.resolve  maps every link/image URL (relative paths of the repository -> preview URLs)
 */
export function markdownToHtml(md, opts = {}) {
  const o = { resolve: opts.resolve || ((u) => u) }
  const lines = String(md).replace(/\r\n?/g, '\n').split('\n')
  const out = []
  let i = 0
  const isBlank = (l) => !l || !l.trim()

  while (i < lines.length) {
    const line = lines[i]
    if (isBlank(line)) {
      i++
      continue
    }
    // fenced code
    const fence = /^\s*(```+|~~~+)\s*([\w+-]*)/.exec(line)
    if (fence) {
      const body = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i++])
      i++
      out.push(`<pre><code${fence[2] ? ` class="language-${esc(fence[2])}"` : ''}>${esc(body.join('\n'))}</code></pre>`)
      continue
    }
    // raw HTML block: until a blank line (Markdown inside stays Markdown after a blank line, like on GitHub)
    if (HTML_BLOCK.test(line)) {
      const body = []
      while (i < lines.length && !isBlank(lines[i])) body.push(lines[i++])
      out.push(body.join('\n').replace(/(src|href|srcset)="([^"]*)"/g, (_, a, u) => `${a}="${esc(o.resolve(u.replace(/&amp;/g, '&')))}"`))
      continue
    }
    // ATX heading
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (h) {
      const level = h[1].length
      out.push(`<h${level} id="${anchor(h[2])}">${inline(h[2], o)}</h${level}>`)
      i++
      continue
    }
    // setext heading
    if (i + 1 < lines.length && /^\s*(=+|-+)\s*$/.test(lines[i + 1]) && !/^\s*([-*+]|\d+\.)\s/.test(line)) {
      const level = lines[i + 1].trim()[0] === '=' ? 1 : 2
      out.push(`<h${level} id="${anchor(line)}">${inline(line.trim(), o)}</h${level}>`)
      i += 2
      continue
    }
    // rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push('<hr>')
      i++
      continue
    }
    // quote / alert
    if (/^\s*>/.test(line)) {
      const body = []
      while (i < lines.length && /^\s*>/.test(lines[i])) body.push(lines[i++].replace(/^\s*>\s?/, ''))
      const alert = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/.exec(body[0] || '')
      if (alert) {
        out.push(`<div class="markdown-alert markdown-alert-${alert[1].toLowerCase()}"><p class="markdown-alert-title">${ALERTS[alert[1]]}</p>${markdownToHtml(body.slice(1).join('\n'), o)}</div>`)
      } else out.push(`<blockquote>${markdownToHtml(body.join('\n'), o)}</blockquote>`)
      continue
    }
    // table
    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/.test(lines[i + 1])) {
      const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())
      const aligns = cells(lines[i + 1]).map((c) => (c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : ''))
      const head = cells(line)
      i += 2
      const rows = []
      while (i < lines.length && lines[i].includes('|') && !isBlank(lines[i])) rows.push(cells(lines[i++]))
      const td = (tag, c, k) => `<${tag}${aligns[k] ? ` align="${aligns[k]}"` : ''}>${inline(c, o)}</${tag}>`
      out.push(`<table><thead><tr>${head.map((c, k) => td('th', c, k)).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, k) => td('td', c, k)).join('')}</tr>`).join('')}</tbody></table>`)
      continue
    }
    // list
    const li = /^(\s*)([-*+]|\d+[.)])\s+/.exec(line)
    if (li) {
      out.push(list(lines, i, o, (next) => (i = next)))
      continue
    }
    // paragraph
    const body = []
    while (
      i < lines.length &&
      !isBlank(lines[i]) &&
      !/^(#{1,6}\s|\s*```|\s*~~~|\s*>|\s*([-*+]|\d+[.)])\s)/.test(lines[i]) &&
      !HTML_BLOCK.test(lines[i]) &&
      !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i])
    )
      body.push(lines[i++])
    if (!body.length) body.push(lines[i++])
    out.push(`<p>${inline(body.join('\n'), o)}</p>`)
  }
  return out.join('\n')
}

function list(lines, start, o, done) {
  const first = /^(\s*)([-*+]|\d+[.)])\s+/.exec(lines[start])
  const indent = first[1].length
  const ordered = /\d/.test(first[2])
  const items = []
  let i = start
  while (i < lines.length) {
    const m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(lines[i])
    if (!m || m[1].length < indent) {
      if (lines[i] && lines[i].trim() && /^\s+/.test(lines[i]) && items.length && !m) {
        items[items.length - 1].push(lines[i].trim())
        i++
        continue
      }
      break
    }
    if (m[1].length > indent) {
      const nested = []
      while (i < lines.length && lines[i].trim() && (/^(\s*)/.exec(lines[i])[1].length > indent)) nested.push(lines[i++].slice(indent + 2))
      items[items.length - 1].push(`\u0001${markdownToHtml(nested.join('\n'), o)}`)
      continue
    }
    if (/\d/.test(m[2]) !== ordered) break
    items.push([m[3]])
    i++
    if (i < lines.length && !lines[i].trim() && i + 1 < lines.length && /^(\s*)([-*+]|\d+[.)])\s+/.test(lines[i + 1])) i++
  }
  done(i)
  const tag = ordered ? 'ol' : 'ul'
  const html = items
    .map((parts) => {
      const [text, ...rest] = parts
      const task = /^\[( |x|X)\]\s+(.*)$/.exec(text)
      const head = task ? `<input type="checkbox" disabled${task[1] !== ' ' ? ' checked' : ''}> ${inline(task[2], o)}` : inline(text, o)
      const tail = rest.map((r) => (r.startsWith('\u0001') ? r.slice(1) : ` ${inline(r, o)}`)).join('')
      return `<li${task ? ' class="task-list-item"' : ''}>${head}${tail}</li>`
    })
    .join('')
  return `<${tag}>${html}</${tag}>`
}
