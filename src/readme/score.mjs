// "Rate my GitHub Profile": a 0-100 score with a checklist of concrete fixes. Pure: the page fetches the data
// (profile, README, repositories, which images load) and this module judges it.

/** Every image of a README: Markdown images, <img> and <source srcset>. alt is null when missing. */
export function extractImages(md) {
  const out = []
  const text = String(md || '')
  for (const m of text.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) out.push({ src: m[2], alt: m[1] })
  for (const m of text.matchAll(/<img\b[^>]*>/gi)) {
    const src = /\bsrc="([^"]+)"/i.exec(m[0])?.[1]
    if (!src) continue
    const alt = /\balt="([^"]*)"/i.exec(m[0])
    const width = /\bwidth="100%"/i.test(m[0])
    out.push({ src: src.replace(/&amp;/g, '&'), alt: alt ? alt[1] : null, decorative: width && alt && alt[1] === '' })
  }
  for (const m of text.matchAll(/<source\b[^>]*srcset="([^"]+)"/gi)) out.push({ src: m[1].replace(/&amp;/g, '&'), alt: '', source: true })
  return out
}

// Public instances that often hit GitHub's rate limits or go down (the projects ask people to self-host).
const FRAGILE = [/github-readme-stats\.vercel\.app/i, /streak-stats\.demolab\.com/i, /github-readme-streak-stats\.herokuapp\.com/i, /github-profile-trophy\.vercel\.app/i, /activity-graph\.herokuapp\.com/i]

export const GRADES = [
  [95, 'A+'],
  [85, 'A'],
  [70, 'B'],
  [55, 'C'],
  [40, 'D'],
  [0, 'F'],
]

/**
 * @param data.profile  GET /users/{name}
 * @param data.readme   the profile README text, or null if there is none
 * @param data.repos    GET /users/{name}/repos (owned, public)
 * @param data.broken   image URLs that failed to load in the browser
 */
export function scoreProfile({ profile = {}, readme = null, repos = [], broken = [] } = {}) {
  const md = readme || ''
  const has = Boolean(readme && readme.trim())
  const images = extractImages(md).filter((i) => !i.source)
  const sections = (md.match(/^#{1,3}\s+\S/gm) || []).length + (md.match(/title-[\w-]+\.svg/g) || []).length / 2
  const own = repos.filter((r) => !r.fork)
  const described = own.filter((r) => (r.description || '').trim()).length
  const contactInReadme = /(linkedin\.com|mailto:|x\.com\/|twitter\.com\/|bsky\.app|https?:\/\/(?!github\.com|raw\.githubusercontent|img\.shields|skillicons))/i.test(md)
  const gifs = images.filter((i) => /\.gif(\?|$)/i.test(i.src)).length

  const checks = [
    { id: 'readme', weight: 20, pass: has, label: 'Has a profile README', tip: `Create a public repository named exactly "${profile.login || 'your-username'}" with a README.md. It shows at the top of your profile.` },
    { id: 'intro', weight: 5, pass: has && /^(#{1,2}\s|<h1|<img|<p align|<picture|hi\b|hello|hey|olá)/im.test(md.trim().split('\n').slice(0, 8).join('\n')), label: 'Opens with a clear introduction', tip: 'Start with a banner or a one-line "who I am": visitors decide in seconds.' },
    { id: 'length', weight: 10, pass: md.length >= 300 && md.length <= 8000, label: 'Readable length', tip: md.length > 8000 ? 'It is very long: keep the highlights and link to the rest.' : 'Add a little more: what you do, what you are learning, how to reach you.' },
    { id: 'sections', weight: 5, pass: sections >= 2, label: 'Organized in sections', tip: 'Split it with section titles (About, Tech stack, Projects, Contact).' },
    { id: 'bio', weight: 8, pass: Boolean((profile.bio || '').trim()), label: 'Profile bio filled in', tip: 'Add a bio in Settings → Public profile. It shows under your name everywhere on GitHub.' },
    { id: 'name', weight: 4, pass: Boolean((profile.name || '').trim()), label: 'Display name set', tip: 'Set your name in Settings → Public profile.' },
    { id: 'contact', weight: 8, pass: Boolean(profile.blog || profile.twitter_username || profile.email) || contactInReadme, label: 'Easy to contact', tip: 'Add a website, LinkedIn or email, in your profile or as badges in the README.' },
    { id: 'alt', weight: 8, pass: images.every((i) => i.alt !== null && (i.alt.trim() || i.decorative)), label: 'Images have alternative text', tip: 'Describe each image with alt="…" so screen readers (and search engines) understand it.' },
    { id: 'broken', weight: 10, pass: has && broken.length === 0, label: 'No broken images', tip: `${broken.length} image(s) did not load. Fix or remove them.` },
    { id: 'gifs', weight: 4, pass: gifs <= 3, label: 'Not too many GIFs', tip: 'Heavy GIFs make the profile slow, especially on mobile. Keep 3 at most.' },
    { id: 'fragile', weight: 6, pass: !FRAGILE.some((re) => re.test(md)), label: 'No cards from overloaded public servers', tip: 'Public stats servers often hit rate limits and show errors. Generate the cards in your own repository instead (Readme Editor does it with a daily workflow).' },
    { id: 'modes', weight: 6, pass: /<picture|gh-(dark|light)-mode-only|prefers-color-scheme/i.test(md) || !images.length, label: 'Looks good in light and dark mode', tip: 'Use <picture> with a light and a dark version of your images, so they suit both GitHub themes.' },
    { id: 'repos', weight: 6, pass: own.length > 0 && described / own.length >= 0.7, label: 'Repositories have descriptions', tip: `${own.length - described} of ${own.length} repositories have no description. Add one in each repository's About box.` },
  ]
  const total = checks.reduce((s, c) => s + c.weight, 0)
  const got = checks.reduce((s, c) => s + (c.pass ? c.weight : 0), 0)
  const score = Math.round((got / total) * 100)
  const grade = GRADES.find(([min]) => score >= min)[1]
  return { score, grade, checks, images: images.length }
}
