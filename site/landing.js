// Landing screen: a full-screen showcase carousel of ready-made styles. Every slide is rendered live with the same
// src/render.mjs the Action uses (real animations included), and "Use this style" hands the preset to the editor.

// Only look inputs here: the editor keeps the texts the visitor already typed.
export const PRESETS = [
  {
    id: 'neon-city',
    name: { en: 'Neon City', pt: 'Cidade Neon' },
    desc: { en: 'Rain falling over a city that never sleeps.', pt: 'Chuva caindo sobre uma cidade que nunca dorme.' },
    inputs: { theme: 'midnight', scene: 'city', effects: 'rain', pattern: 'none' },
  },
  {
    id: 'frost-peak',
    name: { en: 'Frost Peak', pt: 'Pico Gelado' },
    desc: { en: 'Quiet snowfall over moonlit ridges.', pt: 'Neve caindo em silêncio sobre montanhas ao luar.' },
    inputs: { theme: 'nord', scene: 'mountains', effects: 'snow', font: 'oswald', pattern: 'none' },
  },
  {
    id: 'firefly-forest',
    name: { en: 'Firefly Forest', pt: 'Floresta dos Vaga-lumes' },
    desc: { en: 'Fireflies drifting through a misty pine forest.', pt: 'Vaga-lumes flutuando numa floresta com névoa.' },
    inputs: { theme: 'forest', scene: 'forest', effects: 'fireflies', font: 'rajdhani', pattern: 'none' },
  },
  {
    id: 'deep-space',
    name: { en: 'Deep Space', pt: 'Espaço Profundo' },
    desc: { en: 'A ringed planet, twinkling stars and the odd shooting star.', pt: 'Um planeta com anel, estrelas piscando e estrelas cadentes.' },
    inputs: { theme: 'tokyo-night', scene: 'space', effects: 'stars', font: 'space-grotesk', uppercase: 'false', pattern: 'none' },
  },
  {
    id: 'retro-drive',
    name: { en: 'Retro Drive', pt: 'Viagem Retrô' },
    desc: { en: 'An 80s sunset over an endless neon grid.', pt: 'Um pôr do sol dos anos 80 sobre uma grade neon sem fim.' },
    inputs: { theme: 'sunset', scene: 'horizon', font: 'anton', pattern: 'none' },
  },
  {
    id: 'mainframe',
    name: { en: 'Mainframe', pt: 'Mainframe' },
    desc: { en: 'Pulses of light racing across a circuit board.', pt: 'Pulsos de luz correndo por uma placa de circuito.' },
    inputs: { theme: 'ocean', scene: 'circuit', effects: 'binary', font: 'jetbrains-mono', pattern: 'none' },
  },
  {
    id: 'ember',
    name: { en: 'Ember', pt: 'Brasa' },
    desc: { en: 'Warm sparks rising from the fire.', pt: 'Faíscas quentes subindo da fogueira.' },
    inputs: { theme: 'gruvbox', effects: 'embers', pattern: 'none' },
  },
  {
    id: 'velvet',
    name: { en: 'Velvet', pt: 'Veludo' },
    desc: { en: 'Deep purples with soft sparkles.', pt: 'Roxos profundos com brilhos suaves.' },
    inputs: { theme: 'dracula', effects: 'stars', font: 'oswald', pattern: 'none' },
  },
  {
    id: 'paper',
    name: { en: 'Paper', pt: 'Papel' },
    desc: { en: 'Clean and light, for minimal profiles.', pt: 'Limpo e claro, para perfis minimalistas.' },
    inputs: { theme: 'paper', font: 'space-grotesk', uppercase: 'false', pattern: 'grid' },
  },
  {
    id: 'classic',
    name: { en: 'Classic Glow', pt: 'Glow Clássico' },
    desc: { en: 'The original: soft glows that pulse.', pt: 'O original: brilhos suaves que pulsam.' },
    inputs: {},
  },
]

// Sample person for the showcase only (the editor uses the visitor's own name).
const SAMPLE = { name: 'Alex Rivera', title: 'Full-Stack Developer', subtitle: 'TypeScript · Go · Cloud' }

export function createLanding({ shared, fontCss, t, lang, onUse }) {
  const { renderCard, resolveOptions, demoData, THEMES, FONTS, SCENES, EFFECTS } = shared
  const root = document.querySelector('#landing')
  const track = root.querySelector('#track')
  const dotsEl = root.querySelector('#dots')
  const nameEl = root.querySelector('#preset-name')
  const descEl = root.querySelector('#preset-desc')
  const tagsEl = root.querySelector('#preset-tags')
  const useBtn = root.querySelector('#use-preset')
  const n = PRESETS.length
  const wrap = (i) => (i + n) % n
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  let active = 0
  const pause = { hover: false, offscreen: false, focus: false }

  track.innerHTML = PRESETS.map(
    (p, i) => `<div class="slide" data-i="${i}" role="group" aria-roledescription="slide">
      <div class="combo"><img class="hd" alt="" draggable="false"><img class="st" alt="" draggable="false"></div>
    </div>`,
  ).join('')
  const slides = [...track.children]

  // Rendered once per preset, on demand (only the slide in front and its neighbours hold an image).
  const cache = new Map()
  function images(i) {
    if (!cache.has(i)) {
      cache.set(
        i,
        (async () => {
          const p = PRESETS[i]
          const header = resolveOptions({ ...SAMPLE, ...p.inputs, card: 'header' })
          const stats = resolveOptions({ ...p.inputs, card: 'stats' })
          const css = await fontCss(header.fontKey, header.fontWeight)
          const url = (svg) => URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
          return { header: url(renderCard(null, header, css)), stats: url(renderCard(demoData(5), stats, css)) }
        })(),
      )
    }
    return cache.get(i)
  }

  const POS = { 0: 'pos-0', 1: 'pos-r1', '-1': 'pos-l1', 2: 'pos-r2', '-2': 'pos-l2' }
  function layout() {
    slides.forEach((el, i) => {
      let d = i - active
      if (d > n / 2) d -= n
      if (d < -n / 2) d += n
      el.className = `slide ${POS[d] || 'pos-far'}`
      el.setAttribute('aria-hidden', String(d !== 0))
      const [hd, st] = el.querySelectorAll('img')
      if (Math.abs(d) <= 1) {
        images(i).then((u) => {
          if (hd.src !== u.header) {
            hd.src = u.header
            st.src = u.stats
          }
        })
      } else if (hd.hasAttribute('src')) {
        // far slides drop their image, so their animations stop running in the background
        hd.removeAttribute('src')
        st.removeAttribute('src')
      }
    })
    images(wrap(active + 2)) // ready before it slides in
    const inputs = PRESETS[active].inputs
    const theme = THEMES[inputs.theme || 'glow']
    root.style.setProperty('--p1', theme.glowPrimary)
    root.style.setProperty('--p2', theme.glowSecondary)
    relabel()
  }

  function relabel() {
    const l = lang()
    const p = PRESETS[active]
    const i = p.inputs
    root.querySelector('#eyebrow-text').textContent = t('land.eyebrow', {
      themes: Object.keys(THEMES).length,
      scenes: SCENES.length - 1,
      effects: EFFECTS.length,
    })
    nameEl.textContent = p.name[l]
    descEl.textContent = p.desc[l]
    const tags = [
      THEMES[i.theme || 'glow'].name,
      i.scene && t(`scene.${i.scene}`),
      ...(i.effects ? i.effects.split(',').map((e) => t(`fx.${e}`)) : []),
      FONTS[i.font || 'bebas-neue'].name,
    ].filter(Boolean)
    tagsEl.innerHTML = tags.map((tag) => `<span>${tag}</span>`).join('')
    useBtn.setAttribute('aria-label', `${t('land.use')}: ${p.name[l]}`)
    for (const [k, el] of [['land.prev', '#prev'], ['land.next', '#next']]) root.querySelector(el).setAttribute('aria-label', t(k))
    dotsEl.innerHTML = PRESETS.map(
      (preset, idx) =>
        `<button type="button" data-go="${idx}" class="${idx === active ? 'on' : ''}" aria-label="${t('land.goto', { name: preset.name[l] })}"${
          idx === active ? ' aria-current="true"' : ''
        }>${idx === active ? '<i></i>' : ''}</button>`,
    ).join('')
  }

  function go(i) {
    active = wrap(i)
    layout()
  }

  // Autoplay is driven by the progress bar of the active dot: when its animation ends, the next style comes in.
  // Pausing the carousel pauses that animation, so the bar and the slides never drift apart.
  function updatePause() {
    root.classList.toggle('paused', reduceMotion || pause.hover || pause.offscreen || pause.focus)
  }
  if (reduceMotion) root.classList.add('no-autoplay')
  dotsEl.addEventListener('animationend', () => go(active + 1))
  dotsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]')
    if (b) go(Number(b.dataset.go))
  })
  root.querySelector('#prev').addEventListener('click', () => go(active - 1))
  root.querySelector('#next').addEventListener('click', () => go(active + 1))
  useBtn.addEventListener('click', () => onUse(PRESETS[active], PRESETS[active].name[lang()]))

  const stageArea = root.querySelector('.showcase')
  stageArea.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') {
      pause.hover = true
      updatePause()
    }
  })
  stageArea.addEventListener('pointerleave', () => {
    pause.hover = false
    updatePause()
  })
  stageArea.addEventListener('focusin', () => {
    pause.focus = true
    updatePause()
  })
  stageArea.addEventListener('focusout', (e) => {
    if (!stageArea.contains(e.relatedTarget)) {
      pause.focus = false
      updatePause()
    }
  })
  stageArea.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(active + 1)
    if (e.key === 'ArrowLeft') go(active - 1)
  })

  // swipe on touch screens, click on a side slide to bring it forward
  let startX = null
  track.addEventListener('pointerdown', (e) => {
    startX = e.clientX
  })
  track.addEventListener('pointerup', (e) => {
    if (startX === null) return
    const dx = e.clientX - startX
    startX = null
    if (Math.abs(dx) > 40) return go(active + (dx < 0 ? 1 : -1))
    const slide = e.target.closest('.slide')
    if (slide && Number(slide.dataset.i) !== active) go(Number(slide.dataset.i))
  })

  new IntersectionObserver(([entry]) => {
    pause.offscreen = !entry.isIntersecting
    updatePause()
  }).observe(track)

  layout()
  updatePause()
  return { relabel }
}
