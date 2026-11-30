// Import: turns an existing README into editor blocks, so people can start from what they already have.

const HEADING = /^(#{1,3})\s+(.*?)\s*#*\s*$/

/** Makes relative image and link URLs absolute (raw files for images, the GitHub page for links). */
export function absolutize(md, { rawBase, blobBase }) {
  if (!rawBase) return md
  const isRelative = (u) => u && !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u)
  const clean = (u) => u.replace(/^\.\//, '').replace(/^\//, '')
  const img = (u) => (isRelative(u) ? rawBase + clean(u) : u)
  const link = (u) => (isRelative(u) ? (blobBase || rawBase) + clean(u) : u)
  return String(md)
    .replace(/(!\[[^\]]*\]\()([^)\s]+)/g, (_, pre, u) => pre + img(u))
    .replace(/((?:^|[^!])\[[^\]]*\]\()([^)\s]+)/g, (_, pre, u) => pre + link(u))
    .replace(/\b(src|srcset)="([^"]+)"/g, (_, a, u) => `${a}="${img(u)}"`)
    .replace(/\bhref="([^"]+)"/g, (_, u) => `href="${link(u)}"`)
}

/**
 * Splits a README into blocks: each heading can become a Section title (styled SVG), and the Markdown between headings
 * becomes Text blocks. Returns plain objects ({ type, ...props }) that newBlock() / normalizeProject() complete.
 */
export function readmeToBlocks(md, { titles = true, rawBase = '', blobBase = '' } = {}) {
  const text = absolutize(String(md || '').replace(/\r\n?/g, '\n'), { rawBase, blobBase })
    // our own badge is added back by the editor's "Made with" switch
    .replace(/<p align="right">\s*<a href="[^"]*\?ref=badge">[\s\S]*?<\/p>\s*/g, '')
  const blocks = []
  let buf = []
  let inFence = false
  const flush = () => {
    const markdown = buf.join('\n').trim()
    if (markdown) blocks.push({ type: 'text', markdown, align: 'left' })
    buf = []
  }
  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    const h = !inFence && titles ? HEADING.exec(line) : null
    if (h) {
      flush()
      const clean = h[2].replace(/<[^>]+>/g, '').replace(/[*_`~]/g, '').trim()
      if (clean) blocks.push({ type: 'title', text: clean, style: 'underline', align: 'left' })
      continue
    }
    buf.push(line)
  }
  flush()
  return blocks
}
