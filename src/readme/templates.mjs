// Ready-made READMEs. Each template returns a fresh project, so its blocks get new ids every time.
// Premium templates are not here: only their public card (name, description, preview) is listed in PREMIUM, and the
// content arrives from the license server (see worker/ and premium/).
import { newBlock, newProject } from './project.mjs'

const B = newBlock
const about = (extra = '') =>
  `Hi, I'm a developer who enjoys turning ideas into products people love.${extra}\n\n- 🔭 Currently working on **a side project**\n- 🌱 Learning **something new every week**\n- 💬 Ask me about **web development**\n- ⚡ Fun fact: **I debug with music on**`
const socials = () => B('socials', { links: [{ kind: 'github', value: '' }, { kind: 'linkedin', value: '' }, { kind: 'email', value: '' }] })

export const CATEGORIES = { profile: 'Profile', seasonal: 'Seasonal', project: 'Project', org: 'Organization' }

export const TEMPLATES = [
  {
    id: 'minimal-dev',
    name: 'Minimal Dev',
    desc: 'Clean and to the point: intro, stack and contact.',
    category: 'profile',
    tags: ['minimal', 'clean'],
    build: () =>
      newProject([
        B('title', { text: 'Hi there 👋', style: 'underline' }),
        B('text', { markdown: about() }),
        B('title', { text: 'Tech stack', style: 'underline' }),
        B('techstack'),
        B('title', { text: 'Contact', style: 'underline' }),
        socials(),
      ], { style: { theme: 'glow', theme_light: '', font: 'bebas-neue', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'neon-portfolio',
    name: 'Neon Portfolio',
    desc: 'Rain over a neon city, typing intro and live stats.',
    category: 'profile',
    tags: ['animated', 'stats', 'portfolio'],
    build: () =>
      newProject([
        B('banner', { title: 'Full-Stack Developer', subtitle: 'TypeScript · React · Node.js', scene: 'city', effects: 'rain', pattern: 'none' }),
        B('typing', { lines: 'Building fast, accessible web apps\nOpen source contributor\nAlways shipping' }),
        B('divider', { style: 'glow' }),
        B('title', { text: 'About me', style: 'gradient' }),
        B('text', { markdown: about() }),
        B('title', { text: 'GitHub stats', style: 'gradient' }),
        B('stats', { layout: 'stats', pattern: 'none' }),
        B('streak', { streak_style: 'ring', pattern: 'none' }),
        B('title', { text: 'Tech stack', style: 'gradient' }),
        B('techstack'),
        B('divider', { style: 'glow' }),
        socials(),
      ], { style: { theme: 'midnight', theme_light: 'snow', font: 'oswald', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'gamer',
    name: 'Gamer',
    desc: 'Pixel dividers, terminal titles and deep-space vibes.',
    category: 'profile',
    tags: ['gamer', 'pixel', 'animated'],
    build: () =>
      newProject([
        B('banner', { title: 'Player One · Developer', subtitle: 'Games · Unity · C#', scene: 'space', effects: 'stars', pattern: 'none' }),
        B('divider', { style: 'pixel' }),
        B('title', { text: 'Player stats', style: 'terminal' }),
        B('stats', { layout: 'stats', pattern: 'grid' }),
        B('streak', { streak_style: 'flame', pattern: 'grid' }),
        B('title', { text: 'Inventory', style: 'terminal' }),
        B('techstack', { icons: 'cs,unity,godot,blender,cpp,python,git,discord' }),
        B('divider', { style: 'pixel' }),
        B('title', { text: 'Quest log', style: 'terminal' }),
        B('text', { markdown: '- 🎮 Building an indie game in my free time\n- 🕹️ Speedrunning retro classics\n- 🧩 Game jams every season' }),
        B('socials', { links: [{ kind: 'github', value: '' }, { kind: 'discord', value: '' }, { kind: 'youtube', value: '' }] }),
      ], { style: { theme: 'dracula', theme_light: '', font: 'rajdhani', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'medieval',
    name: 'Medieval Scroll',
    desc: 'Gold ornaments, embers and a tale worth telling.',
    category: 'profile',
    tags: ['medieval', 'fantasy', 'ornate'],
    build: () =>
      newProject([
        B('banner', { title: 'Code Knight of the Realm', subtitle: 'Forging software since the age of dial-up', scene: 'mountains', effects: 'embers', pattern: 'none' }),
        B('divider', { style: 'ornament' }),
        B('title', { text: 'The tale', style: 'ornate', align: 'center' }),
        B('text', { markdown: 'Hail, traveler! I craft sturdy software and keep the bugs at bay.\n\n- ⚔️ Sworn to **clean code**\n- 📜 Studying the ancient scrolls of **algorithms**\n- 🛡️ Defender of **accessibility**', align: 'center' }),
        B('title', { text: 'Arsenal', style: 'ornate', align: 'center' }),
        B('techstack', { icons: 'java,spring,python,postgres,docker,linux,git,idea' }),
        B('divider', { style: 'ornament' }),
        B('title', { text: 'Send a raven', style: 'ornate', align: 'center' }),
        socials(),
      ], { style: { theme: 'medieval', theme_light: 'paper', font: 'anton', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'mystic',
    name: 'Mystic Arcana',
    desc: 'Purple glow, starlight and arcane dividers.',
    category: 'profile',
    tags: ['mystic', 'fantasy', 'glow'],
    build: () =>
      newProject([
        B('banner', { title: 'Weaver of Code', subtitle: 'Spells in TypeScript · Rituals in Rust', scene: 'space', effects: 'stars,fireflies', pattern: 'none' }),
        B('typing', { lines: 'Summoning clean abstractions\nBanishing flaky tests\nReading the stars (and the logs)' }),
        B('divider', { style: 'glow' }),
        B('title', { text: 'Grimoire', style: 'lines', align: 'center' }),
        B('text', { markdown: about(' ✨'), align: 'left' }),
        B('title', { text: 'Familiars', style: 'lines', align: 'center' }),
        B('techstack', { icons: 'ts,rust,svelte,deno,tailwind,figma,git,neovim' }),
        B('divider', { style: 'glow' }),
        socials(),
      ], { style: { theme: 'arcane', theme_light: '', font: 'space-grotesk', accent: '', animations: true, uppercase: false, madeWith: true } }),
  },
  {
    id: 'retro-wave',
    name: 'Retro Wave',
    desc: 'An 80s sunset, boxed titles and wavy lines.',
    category: 'profile',
    tags: ['retro', 'synthwave'],
    build: () =>
      newProject([
        B('banner', { title: 'Creative Developer', subtitle: 'Three.js · WebGL · Motion', scene: 'horizon', pattern: 'none' }),
        B('divider', { style: 'wave' }),
        B('title', { text: 'About', style: 'boxed' }),
        B('text', { markdown: about() }),
        B('title', { text: 'Stats', style: 'boxed' }),
        B('stats', { layout: 'full', scene: 'horizon', pattern: 'none' }),
        B('divider', { style: 'wave' }),
        socials(),
      ], { style: { theme: 'sunset', theme_light: '', font: 'anton', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'data-scientist',
    name: 'Data Scientist',
    desc: 'Circuit board, binary rain and a terminal feel.',
    category: 'profile',
    tags: ['data', 'terminal', 'mono'],
    build: () =>
      newProject([
        B('banner', { title: 'Data Scientist', subtitle: 'Python · SQL · Machine Learning', scene: 'circuit', effects: 'binary', pattern: 'none' }),
        B('title', { text: 'whoami', style: 'terminal' }),
        B('text', { markdown: '```python\nme = {\n    "role": "Data Scientist",\n    "focus": ["forecasting", "NLP", "dashboards"],\n    "currently_learning": "MLOps",\n}\n```' }),
        B('title', { text: 'Toolbox', style: 'terminal' }),
        B('techstack', { icons: 'python,pytorch,tensorflow,sklearn,postgres,docker,aws,githubactions' }),
        B('stats', { layout: 'langs', pattern: 'grid' }),
        B('streak', { streak_style: 'calendar', pattern: 'grid' }),
        socials(),
      ], { style: { theme: 'ocean', theme_light: '', font: 'jetbrains-mono', accent: '', animations: true, uppercase: false, madeWith: true } }),
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    desc: 'Bright, calm and professional, perfect for recruiters.',
    category: 'profile',
    tags: ['light', 'professional'],
    build: () =>
      newProject([
        B('banner', { title: 'Software Engineer', subtitle: 'Open to new opportunities', align: 'left', uppercase: false, pattern: 'grid' }),
        B('title', { text: 'About me', style: 'bar' }),
        B('text', { markdown: about() }),
        B('title', { text: 'Experience', style: 'bar' }),
        B('text', { markdown: '| Role | Company | Years |\n|---|---|---|\n| Software Engineer | Acme Corp | 2024 – now |\n| Intern | Startup Inc. | 2023 – 2024 |' }),
        B('title', { text: 'Contact', style: 'bar' }),
        socials(),
      ], { style: { theme: 'paper', theme_light: 'snow', font: 'space-grotesk', accent: '', animations: true, uppercase: false, madeWith: true } }),
  },
  {
    id: 'halloween',
    name: 'Spooky Season',
    desc: 'Pumpkin glow and embers for October.',
    category: 'seasonal',
    tags: ['halloween', 'october'],
    build: () =>
      newProject([
        B('banner', { title: 'Haunted Developer', subtitle: 'Bugs fear me 🎃', scene: 'forest', effects: 'embers,fireflies', pattern: 'none' }),
        B('divider', { style: 'dots' }),
        B('title', { text: 'Trick or treat', style: 'gradient' }),
        B('text', { markdown: about(' 👻') }),
        B('stats', { layout: 'stats', pattern: 'none' }),
        B('streak', { streak_style: 'flame', pattern: 'none' }),
        socials(),
      ], { style: { theme: 'pumpkin', theme_light: '', font: 'anton', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'christmas',
    name: 'Holiday Snow',
    desc: 'Snowfall over the mountains for the end of the year.',
    category: 'seasonal',
    tags: ['christmas', 'winter', 'snow'],
    build: () =>
      newProject([
        B('banner', { title: 'Happy Holidays!', subtitle: 'Thanks for a great year of code 🎄', scene: 'mountains', effects: 'snow', pattern: 'none' }),
        B('divider', { style: 'double' }),
        B('title', { text: 'This year', style: 'lines', align: 'center' }),
        B('stats', { layout: 'stats', pattern: 'none' }),
        B('streak', { streak_style: 'calendar', pattern: 'none' }),
        B('text', { markdown: 'Wishing everyone a calm deploy and a merge-conflict-free new year! ❄️', align: 'center' }),
        socials(),
      ], { style: { theme: 'evergreen', theme_light: '', font: 'oswald', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'october-open-source',
    name: 'October Open Source',
    desc: 'Celebrate a month of open source contributions.',
    category: 'seasonal',
    tags: ['open source', 'october'],
    build: () =>
      newProject([
        B('banner', { title: 'Open Source Month', subtitle: 'Pull requests welcome 💜', scene: 'circuit', pattern: 'none' }),
        B('title', { text: 'My contributions', style: 'underline' }),
        B('text', { markdown: '- [ ] 1st pull request\n- [ ] 2nd pull request\n- [ ] 3rd pull request\n- [ ] 4th pull request\n\nLooking for good first issues? Check my repositories!' }),
        B('stats', { layout: 'stats', pattern: 'none' }),
        B('streak', { streak_style: 'pulse', pattern: 'none' }),
        socials(),
      ], { style: { theme: 'arcane', theme_light: '', font: 'bebas-neue', accent: '#ff8ae2', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'year-in-code',
    name: 'Year in Code',
    desc: 'Your year on GitHub: streak calendar, stats and highlights.',
    category: 'seasonal',
    tags: ['year in review', 'stats'],
    build: () =>
      newProject([
        B('banner', { title: 'My year in code', subtitle: 'Commits, lessons and wins', scene: 'none', effects: 'stars', pattern: 'grid' }),
        B('streak', { streak_style: 'calendar', pattern: 'none' }),
        B('stats', { layout: 'stats', pattern: 'none' }),
        B('title', { text: 'Highlights', style: 'underline' }),
        B('text', { markdown: '1. 🚀 Shipped my first open source library\n2. 📚 Read 12 tech books\n3. 🎤 Gave my first talk\n\n**Next year:** learn Rust and contribute to a big project.' }),
        socials(),
      ], { style: { theme: 'frost', theme_light: 'snow', font: 'oswald', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
  {
    id: 'project-standard',
    name: 'Project README',
    desc: 'Badges, features, install, usage, contributing and license.',
    category: 'project',
    tags: ['project', 'docs'],
    build: () =>
      newProject([
        B('banner', { name: 'Project Name', title: 'A short, catchy description', subtitle: 'Fast · Simple · Open source', pattern: 'grid' }),
        B('text', { markdown: '[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)', align: 'center' }),
        B('title', { text: 'Features', style: 'bar' }),
        B('text', { markdown: '- ⚡ **Fast**: does the job in milliseconds\n- 🧩 **Simple**: one command to start\n- 🔒 **Safe**: no data leaves your machine' }),
        B('title', { text: 'Installation', style: 'bar' }),
        B('text', { markdown: '```bash\nnpm install project-name\n```' }),
        B('title', { text: 'Usage', style: 'bar' }),
        B('text', { markdown: '```js\nimport { run } from "project-name"\n\nrun({ fast: true })\n```' }),
        B('title', { text: 'Contributing', style: 'bar' }),
        B('text', { markdown: 'Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.' }),
        B('title', { text: 'License', style: 'bar' }),
        B('text', { markdown: '[MIT](LICENSE)' }),
      ], { target: 'project', style: { theme: 'tokyo-night', theme_light: 'snow', font: 'space-grotesk', accent: '', animations: true, uppercase: false, madeWith: true } }),
  },
  {
    id: 'org-welcome',
    name: 'Organization',
    desc: 'Welcome visitors to your company, community or team.',
    category: 'org',
    tags: ['organization', 'team'],
    build: () =>
      newProject([
        B('banner', { name: 'Your Organization', title: 'We build tools developers love', subtitle: 'Open source · Remote-first', scene: 'horizon', pattern: 'none' }),
        B('title', { text: 'Welcome', style: 'lines', align: 'center' }),
        B('text', { markdown: "We're a small team building open source tools. Glad you're here! 👋", align: 'center' }),
        B('title', { text: 'Our projects', style: 'lines', align: 'center' }),
        B('text', { markdown: '| Project | What it does |\n|---|---|\n| **[core](https://github.com)** | The engine behind everything |\n| **[cli](https://github.com)** | Command-line tools |\n| **[docs](https://github.com)** | Guides and API reference |' }),
        B('stats', { layout: 'langs', pattern: 'none' }),
        B('title', { text: 'Join us', style: 'lines', align: 'center' }),
        B('socials', { links: [{ kind: 'website', value: '' }, { kind: 'discord', value: '' }, { kind: 'x', value: '' }] }),
      ], { target: 'org', style: { theme: 'sunset', theme_light: 'paper', font: 'oswald', accent: '', animations: true, uppercase: true, madeWith: true } }),
  },
]

export const templateById = (id) => TEMPLATES.find((t) => t.id === id)

// Public cards of the premium pack. Previews live in site/premium/ (rendered by scripts/premium-previews.mjs).
export const PREMIUM = [
  { id: 'royal-gold', name: 'Royal Gold', desc: 'Crowned banners, gilded ornaments and parchment light mode.', category: 'profile', tags: ['medieval', 'pro'] },
  { id: 'dragonfire', name: 'Dragonfire', desc: 'Ember storms and molten dividers for a legendary profile.', category: 'profile', tags: ['fantasy', 'pro'] },
  { id: 'astral', name: 'Astral', desc: 'Nebula gradients, star trails and glowing constellations.', category: 'profile', tags: ['mystic', 'pro'] },
  { id: 'cyber-noir', name: 'Cyber Noir', desc: 'High-contrast neon on pure black with glitchy titles.', category: 'profile', tags: ['cyberpunk', 'pro'] },
]
