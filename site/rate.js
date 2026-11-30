// Rate my GitHub Profile: two anonymous API calls + the raw README, then src/readme/score.mjs judges it.
import { absolutize } from './src/readme/importer.mjs'
import { markdownToHtml } from './src/readme/markdown.mjs'
import { extractImages, scoreProfile } from './src/readme/score.mjs'
import { $, apiErrorText, CONFIG, esc, gh, initPage, rawFile, sanitize, track, validUser } from './lib/common.js'

initPage()

const VERDICTS = [
  [90, 'Outstanding. Your profile makes a great first impression.'],
  [75, 'Very good! A couple of quick fixes and it shines.'],
  [55, 'Decent, with some easy wins below.'],
  [35, 'There is a lot of room to stand out. Start with the first warnings.'],
  [0, 'Your profile is almost empty. A README alone changes everything, and the editor makes one in minutes.'],
]
const COLORS = [[85, '#3fb950'], [70, '#7ee787'], [55, '#d29922'], [40, '#f0883e'], [0, '#f85149']]

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => resolve(false), 9000)
    img.onload = () => {
      clearTimeout(timer)
      resolve(true)
    }
    img.onerror = () => {
      clearTimeout(timer)
      resolve(false)
    }
    img.referrerPolicy = 'no-referrer'
    img.src = src
  })
}

async function rate(user) {
  const status = $('#status')
  status.textContent = `Looking at ${user}…`
  $('#result').hidden = true
  let profile, repos
  try {
    ;[profile, repos] = await Promise.all([gh(`/users/${user}`), gh(`/users/${user}/repos?type=owner&per_page=100&sort=updated`)])
  } catch (err) {
    status.textContent = apiErrorText(err, user)
    return
  }
  const login = profile.login
  let readme = await rawFile(login, login, 'README.md').catch(() => null)
  if (readme === null) readme = await rawFile(login, login, 'readme.md').catch(() => null)
  const rawBase = `https://raw.githubusercontent.com/${login}/${login}/HEAD/`
  const abs = readme ? absolutize(readme, { rawBase, blobBase: `https://github.com/${login}/${login}/blob/HEAD/` }) : ''
  status.textContent = readme ? 'Checking every image…' : ''
  const images = [...new Set(extractImages(abs).map((i) => i.src))].slice(0, 40)
  const results = await Promise.all(images.map(async (src) => [src, await loadImage(src)]))
  const broken = results.filter(([, ok]) => !ok).map(([src]) => src)
  const result = scoreProfile({ profile, readme, repos, broken })
  status.textContent = ''
  show(profile, abs, result)
  track('rate', { score: result.score })
}

function show(profile, readme, { score, grade, checks }) {
  $('#result').hidden = false
  $('#avatar').src = `${profile.avatar_url}&s=104`
  $('#name').textContent = profile.name || profile.login
  $('#profile-link').href = profile.html_url
  $('#profile-link').textContent = `github.com/${profile.login}`
  $('#score').textContent = score
  $('#grade').textContent = grade
  $('#verdict').textContent = VERDICTS.find(([min]) => score >= min)[1]
  const color = COLORS.find(([min]) => score >= min)[1]
  const bar = $('#ring-bar')
  bar.style.setProperty('--ring', color)
  bar.style.strokeDashoffset = 327
  requestAnimationFrame(() => requestAnimationFrame(() => (bar.style.strokeDashoffset = 327 * (1 - score / 100))))
  const sorted = [...checks].sort((a, b) => a.pass - b.pass || b.weight - a.weight)
  $('#checks').innerHTML = sorted
    .map((c) => `<li class="${c.pass ? 'pass' : 'fail'}"><b>${esc(c.label)} <small>${c.weight} pts</small></b>${c.pass ? '' : `<p>${esc(c.tip)}</p>`}</li>`)
    .join('')
  $('#readme').innerHTML = readme ? sanitize(markdownToHtml(readme)) : '<p><i>No profile README yet.</i></p>'
  $('#fix').href = readme ? `editor.html#import=${encodeURIComponent(profile.login)}` : 'templates.html'
  $('#fix').textContent = readme ? 'Fix it in the editor →' : 'Make one from a template →'
  const url = `${CONFIG.siteUrl || location.origin + location.pathname.replace(/rate\.html$/, '')}rate.html#${profile.login}`
  const text = `My GitHub profile scored ${score}/100 (${grade}) on Readme Editor. How does yours do?`
  $('#share-x').onclick = () => window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener')
  $('#share-li').onclick = () => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'noopener')
  $('#copy').onclick = async () => {
    await navigator.clipboard.writeText(url)
    $('#copy').textContent = 'Copied!'
    setTimeout(() => ($('#copy').textContent = 'Copy link'), 1500)
  }
  $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' })
}

$('#form').addEventListener('submit', (e) => {
  e.preventDefault()
  const user = $('#user').value.trim().replace(/^@/, '')
  if (!validUser(user)) return ($('#status').textContent = 'Type a valid GitHub username.')
  history.replaceState(null, '', `#${user}`)
  rate(user)
})

const fromHash = decodeURIComponent(location.hash.slice(1))
if (validUser(fromHash)) {
  $('#user').value = fromHash
  rate(fromHash)
}
