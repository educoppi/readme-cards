// "Publish to GitHub": sign in with a GitHub OAuth App (the Cloudflare Worker swaps the code for a token, so the
// client secret never reaches the browser), create the repository if needed and commit every file in ONE commit
// with the Git Data API (blobs -> tree -> commit -> ref). The token lives only in this tab (sessionStorage).
import { TARGETS } from '../src/readme/project.mjs'
import { $, bytesToBase64, CONFIG, esc, gh, sleep, track } from '../lib/common.js'

const TOKEN = 'readme-editor:gh-token'
const STATE = 'readme-editor:oauth-state'
const PENDING = 'readme-editor:publish-pending'
const SCOPES = 'public_repo workflow' // workflow: GitHub refuses files in .github/workflows/ without it

export const publishConfigured = () => Boolean(CONFIG.workerUrl && CONFIG.githubClientId)
const worker = () => CONFIG.workerUrl.replace(/\/$/, '')
const redirectUri = () => location.origin + location.pathname

function signIn() {
  const state = crypto.getRandomValues(new Uint32Array(4)).join('-')
  sessionStorage.setItem(STATE, state)
  sessionStorage.setItem(PENDING, '1')
  const params = new URLSearchParams({ client_id: CONFIG.githubClientId, scope: SCOPES, state, redirect_uri: redirectUri(), allow_signup: 'true' })
  track('signin_start')
  location.href = `https://github.com/login/oauth/authorize?${params}`
}

/** Runs on page load: finishes the OAuth round trip (?code=...&state=...) and reopens the publish dialog. */
export async function finishSignIn(ctx) {
  const params = new URLSearchParams(location.search)
  const code = params.get('code')
  if (!code) return
  history.replaceState(null, '', location.pathname + location.hash)
  const expected = sessionStorage.getItem(STATE)
  sessionStorage.removeItem(STATE)
  if (!expected || params.get('state') !== expected) throw new Error('GitHub sign-in was interrupted. Please try again.')
  const res = await fetch(`${worker()}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, redirect_uri: redirectUri() }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.access_token) throw new Error(data.error || 'GitHub sign-in failed. Please try again.')
  sessionStorage.setItem(TOKEN, data.access_token)
  track('signin')
  if (sessionStorage.getItem(PENDING)) {
    sessionStorage.removeItem(PENDING)
    openPublish(ctx)
  }
}

const closeBtn = '<button type="button" class="x" data-close aria-label="Close">×</button>'

/**
 * @param ctx.getProject () => project
 * @param ctx.getFiles   async () => { build, files }
 * @param ctx.setOwner   (login) => void, fills the username when it is still empty
 */
export async function openPublish(ctx) {
  const dlg = $('#publish-dialog')
  const box = $('#publish-box')
  const show = (html) => {
    box.innerHTML = closeBtn + html
    box.querySelector('[data-zip]')?.addEventListener('click', () => {
      dlg.close()
      $('#download-zip').click()
    })
    if (!dlg.open) dlg.showModal()
  }
  if (!ctx.getProject().blocks.length) return show('<h2>Publish to GitHub</h2><p>Your README is empty: add a block first.</p>')

  if (!publishConfigured()) {
    return show(`<h2>Publish to GitHub</h2>
      <p>Publishing straight to GitHub is coming soon. Meanwhile, download the <b>.zip</b> and upload the files to your repository: <code>SETUP.md</code> inside walks you through it in two minutes.</p>
      <div class="row"><button type="button" class="btn-primary" data-zip>Download .zip</button></div>`)
  }

  const token = sessionStorage.getItem(TOKEN)
  if (!token) {
    show(`<h2>Publish to GitHub</h2>
      <p>Sign in with GitHub and we'll create the repository (if needed) and commit every file in one go.</p>
      <ul class="perm">
        <li>We ask for <code>public_repo</code> (write your public repositories) and <code>workflow</code> (GitHub requires it to add the daily cards workflow).</li>
        <li>Your token stays in this browser tab and is forgotten when you close it. Nothing is stored on a server.</li>
        <li>Prefer not to connect your account? The <b>.zip</b> download does the same job.</li>
      </ul>
      <div class="row"><button type="button" class="btn-primary" data-signin>Sign in with GitHub</button><button type="button" class="btn" data-zip>Download .zip instead</button></div>`)
    box.querySelector('[data-signin]').addEventListener('click', signIn)
    return
  }

  show('<h2>Publish to GitHub</h2><p class="status">Checking your account…</p>')
  let user
  try {
    user = await gh('/user', { token })
  } catch (err) {
    if (err.status === 401) {
      sessionStorage.removeItem(TOKEN)
      return openPublish(ctx)
    }
    return show(`<h2>Publish to GitHub</h2><p>Could not reach GitHub: ${esc(err.message)}</p>`)
  }
  ctx.setOwner(user.login)
  const project = ctx.getProject()
  const target = TARGETS[project.target]
  const isOrg = project.target === 'org'
  const orgs = isOrg ? await gh('/user/orgs', { token }).catch(() => []) : []
  if (isOrg && !orgs.length) {
    return show(`<h2>Publish to GitHub</h2><p>We couldn't see any organization on your account. If it exists, an owner may need to approve Readme Editor under <i>Organization settings → Third-party access</i>. You can also download the .zip.</p><div class="row"><button type="button" class="btn" data-zip>Download .zip</button></div>`)
  }
  const { build, files } = await ctx.getFiles()
  const list = files.filter((f) => f.path !== 'SETUP.md')
  const defaultOrg = orgs.find((o) => o.login.toLowerCase() === (project.owner || '').toLowerCase())?.login || orgs[0]?.login
  show(`<h2>Publish to GitHub</h2>
    <div class="pub-user"><img src="${esc(user.avatar_url)}&s=72" alt=""> <span>Signed in as <b>${esc(user.login)}</b></span> <button type="button" class="link" data-signout>Sign out</button></div>
    ${isOrg ? `<label class="field"><span>Organization</span><select data-org>${orgs.map((o) => `<option${o.login === defaultOrg ? ' selected' : ''}>${esc(o.login)}</option>`).join('')}</select></label>` : ''}
    ${project.target === 'project' ? `<label class="field"><span>Repository</span><input data-repo value="${esc(project.repo)}" placeholder="my-project" spellcheck="false"></label>` : ''}
    <p>Goes to <code data-dest></code>. If it doesn't exist yet, it is created as a <b>public</b> repository.</p>
    <p>${list.length} files in a single commit:</p>
    <div class="pub-files">${list.map((f) => esc(f.path)).join('<br>')}</div>
    <label class="field"><span>Commit message</span><input data-msg value="docs: new README made with Readme Editor"></label>
    <p class="hint">Files with the same names are replaced; everything else in the repository stays as it is.</p>
    <div class="row"><button type="button" class="btn-primary" data-go>Publish</button><span class="status" data-status></span></div>`)

  const dest = () => {
    const owner = isOrg ? box.querySelector('[data-org]').value : user.login
    const repo = target.repo(owner, (box.querySelector('[data-repo]')?.value || project.repo || '').trim())
    return { owner, repo }
  }
  const paint = () => {
    const { owner, repo } = dest()
    box.querySelector('[data-dest]').textContent = `${owner}/${repo || '…'}`
  }
  paint()
  box.querySelector('[data-org]')?.addEventListener('change', paint)
  box.querySelector('[data-repo]')?.addEventListener('input', paint)
  box.querySelector('[data-signout]').addEventListener('click', () => {
    sessionStorage.removeItem(TOKEN)
    dlg.close()
  })
  box.querySelector('[data-go]').addEventListener('click', async (e) => {
    const { owner, repo } = dest()
    const status = box.querySelector('[data-status]')
    if (!repo || !/^[\w.-]+$/.test(repo)) return (status.textContent = 'Type a valid repository name.')
    e.target.disabled = true
    try {
      const result = await publishFiles({
        token,
        owner,
        repo,
        isOrg,
        files: list,
        message: box.querySelector('[data-msg]').value.trim() || 'docs: update README',
        description: project.target === 'profile' ? 'My GitHub profile README' : '',
        onStep: (text) => (status.textContent = text),
      })
      track('publish', { target: project.target, files: list.length })
      const page = project.target === 'profile' ? `https://github.com/${owner}` : project.target === 'org' ? `https://github.com/${owner}` : result.url
      show(`<h2>Published! 🎉</h2>
        <div class="ok-box">Your README is live at <a href="${esc(page)}" target="_blank" rel="noopener">${esc(page.replace('https://', ''))}</a>.</div>
        ${build.dynamic ? `<p>The cards workflow is running now: the real stats show up in about a minute. Follow it in <a href="${esc(result.url)}/actions" target="_blank" rel="noopener">the Actions tab</a>. If it fails with "Permission denied", turn on <i>Settings → Actions → General → Read and write permissions</i>.</p>` : ''}
        <p>Come back any time: <b>Import → From GitHub</b> reopens this design.</p>
        <div class="row"><a class="btn-primary" href="${esc(page)}" target="_blank" rel="noopener">See it on GitHub</a></div>`)
    } catch (err) {
      e.target.disabled = false
      status.textContent = publishError(err, isOrg)
    }
  })
}

function publishError(err, isOrg) {
  if (err.status === 401) return 'Your GitHub session expired. Close this window and sign in again.'
  if (err.status === 403 || err.status === 404) {
    return isOrg
      ? `GitHub refused (${err.message}). An organization owner may need to approve Readme Editor in Organization settings → Third-party access.`
      : `GitHub refused (${err.message}). Check that you can write to this repository.`
  }
  if (err.status === 422) return `GitHub could not accept the files (${err.message}).`
  return `Something went wrong: ${err.message}`
}

/** Creates the repository if needed and commits every file in one commit. */
export async function publishFiles({ token, owner, repo, files, message, isOrg = false, description = '', onStep = () => {} }) {
  const api = (path, opts = {}) => gh(`/repos/${owner}/${repo}${path}`, { token, ...opts })
  onStep('Checking the repository…')
  let info
  try {
    info = await gh(`/repos/${owner}/${repo}`, { token })
  } catch (err) {
    if (err.status !== 404) throw err
    onStep('Creating the repository…')
    info = await gh(isOrg ? `/orgs/${owner}/repos` : '/user/repos', {
      token,
      method: 'POST',
      body: { name: repo, private: false, auto_init: true, description },
    })
    await sleep(1500)
  }
  const branch = info.default_branch || 'main'
  let ref = null
  for (let attempt = 0; attempt < 6 && !ref; attempt++) {
    try {
      ref = await api(`/git/ref/heads/${branch}`)
    } catch (err) {
      if (err.status !== 404 && err.status !== 409) throw err
      // an empty repository has no branch yet: the contents API can make the first commit
      if (attempt === 0 && err.status === 409) {
        await api('/contents/.gitkeep', { method: 'PUT', body: { message: 'Initial commit', content: '', branch } }).catch(() => {})
      }
      await sleep(1200)
    }
  }
  if (!ref) throw new Error('GitHub has not finished creating the repository yet. Try again in a few seconds.')
  const base = ref.object.sha
  const baseCommit = await api(`/git/commits/${base}`)
  const tree = []
  let n = 0
  for (const f of files) {
    onStep(`Uploading ${++n} of ${files.length}…`)
    const bytes = typeof f.data === 'string' ? new TextEncoder().encode(f.data) : f.data
    const blob = await api('/git/blobs', { method: 'POST', body: { content: bytesToBase64(bytes), encoding: 'base64' } })
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha })
  }
  onStep('Committing…')
  const newTree = await api('/git/trees', { method: 'POST', body: { base_tree: baseCommit.tree.sha, tree } })
  const commit = await api('/git/commits', { method: 'POST', body: { message, tree: newTree.sha, parents: [base] } })
  await api(`/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: commit.sha } })
  return { branch, sha: commit.sha, url: info.html_url }
}
