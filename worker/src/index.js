// Readme Editor Worker: the only server-side piece, on Cloudflare's free tier.
//
//   POST /oauth/token  { code, redirect_uri }  -> { access_token }   GitHub sign-in (the client secret stays here)
//   POST /premium      { license_key }         -> { themes, templates } Pro pack, after a Lemon Squeezy license check
//   POST /e            { event, props, page }  -> 204                 anonymous product events (Analytics Engine)
//
// Bindings and secrets (see wrangler.toml and docs/SETUP.md):
//   ALLOWED_ORIGINS        comma-separated site origins allowed to call this Worker (CORS)
//   GITHUB_CLIENT_ID       public id of the GitHub OAuth App
//   GITHUB_CLIENT_SECRET   secret (wrangler secret put GITHUB_CLIENT_SECRET)
//   LEMON_PRODUCT_ID       optional: only accept licenses of this Lemon Squeezy product
//   PREMIUM                KV namespace holding the key "pack" (premium/pack.json)
//   EVENTS                 optional Analytics Engine dataset

const json = (data, status, headers) => new Response(JSON.stringify(data), { status, headers: { ...headers, 'Content-Type': 'application/json' } })

function cors(request, env) {
  const origin = request.headers.get('Origin') || ''
  const allowed = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const ok = allowed.includes(origin) || (allowed.includes('http://localhost') && /^http:\/\/localhost(:\d+)?$/.test(origin))
  return {
    ok,
    headers: ok
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
      : { Vary: 'Origin' },
  }
}

async function readJson(request) {
  const text = await request.text()
  if (text.length > 8192) throw new Error('Request too large')
  return text ? JSON.parse(text) : {}
}

async function oauthToken(request, env, headers) {
  const { code, redirect_uri } = await readJson(request)
  if (!code || typeof code !== 'string') return json({ error: 'Missing code' }, 400, headers)
  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'readme-editor-worker' },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri }),
  })
  const data = await res.json().catch(() => ({}))
  if (!data.access_token) return json({ error: data.error_description || 'GitHub sign-in failed' }, 400, headers)
  return json({ access_token: data.access_token, scope: data.scope }, 200, headers)
}

async function premium(request, env, headers) {
  const { license_key } = await readJson(request)
  if (!license_key || typeof license_key !== 'string' || license_key.length > 100) return json({ error: 'Missing license key' }, 400, headers)
  const res = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ license_key }),
  })
  const data = await res.json().catch(() => ({}))
  const productOk = !env.LEMON_PRODUCT_ID || String(data?.meta?.product_id) === String(env.LEMON_PRODUCT_ID)
  if (!data.valid || !productOk) return json({ error: 'This license key is not valid.' }, 403, headers)
  const pack = await env.PREMIUM?.get('pack', 'json')
  if (!pack) return json({ error: 'The Pro pack is not available right now. Please try again later.' }, 503, headers)
  return json({ themes: pack.themes || {}, templates: pack.templates || {} }, 200, { ...headers, 'Cache-Control': 'private, max-age=3600' })
}

async function event(request, env, headers) {
  try {
    const { event, props = {}, page = '' } = await readJson(request)
    if (env.EVENTS && typeof event === 'string' && /^[a-z_]{1,40}$/.test(event)) {
      const detail = Object.entries(props)
        .slice(0, 4)
        .map(([k, v]) => `${k}=${String(v).slice(0, 40)}`)
        .join('&')
      env.EVENTS.writeDataPoint({ blobs: [event, String(page).slice(0, 60), detail], doubles: [1], indexes: [event] })
    }
  } catch {}
  return new Response(null, { status: 204, headers })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const { ok, headers } = cors(request, env)
    if (request.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers })
    if (request.method !== 'POST') return json({ name: 'readme-editor-worker', ok: true }, 200, headers)
    if (!ok) return json({ error: 'Origin not allowed' }, 403, headers)
    try {
      if (url.pathname === '/oauth/token') return await oauthToken(request, env, headers)
      if (url.pathname === '/premium') return await premium(request, env, headers)
      if (url.pathname === '/e') return await event(request, env, headers)
      return json({ error: 'Not found' }, 404, headers)
    } catch (err) {
      return json({ error: err.message || 'Unexpected error' }, 500, headers)
    }
  },
}
