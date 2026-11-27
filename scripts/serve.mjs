#!/usr/bin/env node
// Local preview of the editor site: node scripts/serve.mjs [port]
// Serves site/ at the root plus src/ and fonts/, the same layout scripts/build-site.mjs produces.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(import.meta.url), '..', '..')
const port = Number(process.argv[2] || process.env.PORT || 4173)
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (path.endsWith('/')) path += 'index.html'
  const top = path.split('/')[1]
  const shared = top === 'src' || top === 'fonts'
  const base = join(root, shared ? top : 'site')
  const file = normalize(join(base, shared ? path.slice(top.length + 1) : path))
  if (!file.startsWith(base)) return res.writeHead(403).end()
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' })
    res.end(body)
  } catch {
    res.writeHead(404).end('Not found')
  }
})

// If the port is taken (another copy already running?), try the next ones.
let current = port
server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE' || current >= port + 10) throw err
  console.log(`port ${current} is in use, trying ${current + 1}`)
  server.listen(++current)
})
server.on('listening', () => console.log(`readme-stats site on http://localhost:${current}  (Ctrl+C to stop)`))
server.listen(current)
