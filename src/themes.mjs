// Color themes and bundled fonts. Shared by the Action (src/generate.mjs) and the editor site.
//
// A theme sets the 6 card colors. `dark` tells whether it is meant for a dark background.
// Palettes credited below are open source (MIT): Dracula, Nord, Tokyo Night, Catppuccin, Gruvbox.
export const THEMES = {
  glow: { name: 'Glow', dark: true, background: '#141414', text: '#ffffff', muted: '#9a9a9a', accent: '#e83151', glowPrimary: '#e83151', glowSecondary: '#147de5' },
  midnight: { name: 'Midnight', dark: true, background: '#0d1021', text: '#e8ecff', muted: '#8a93b8', accent: '#7c5cff', glowPrimary: '#7c5cff', glowSecondary: '#00c2ff' },
  sunset: { name: 'Sunset', dark: true, background: '#1a1016', text: '#fff4ec', muted: '#b8998c', accent: '#ff7a45', glowPrimary: '#ff4d6d', glowSecondary: '#ffb347' },
  forest: { name: 'Forest', dark: true, background: '#0f1712', text: '#eaf5ec', muted: '#8fa596', accent: '#3ddc84', glowPrimary: '#3ddc84', glowSecondary: '#1f8a70' },
  ocean: { name: 'Ocean', dark: true, background: '#08141c', text: '#e6f6ff', muted: '#7f9fb0', accent: '#00b4d8', glowPrimary: '#00b4d8', glowSecondary: '#0077b6' },
  mono: { name: 'Mono', dark: true, background: '#111111', text: '#f2f2f2', muted: '#8c8c8c', accent: '#f2f2f2', glowPrimary: '#ffffff', glowSecondary: '#777777' },
  dracula: { name: 'Dracula', dark: true, background: '#282a36', text: '#f8f8f2', muted: '#8b95c9', accent: '#ff79c6', glowPrimary: '#bd93f9', glowSecondary: '#ff79c6' },
  nord: { name: 'Nord', dark: true, background: '#2e3440', text: '#eceff4', muted: '#9aa5b8', accent: '#88c0d0', glowPrimary: '#81a1c1', glowSecondary: '#b48ead' },
  'tokyo-night': { name: 'Tokyo Night', dark: true, background: '#1a1b26', text: '#c0caf5', muted: '#7a82ad', accent: '#7aa2f7', glowPrimary: '#bb9af7', glowSecondary: '#7dcfff' },
  catppuccin: { name: 'Catppuccin Mocha', dark: true, background: '#1e1e2e', text: '#cdd6f4', muted: '#a6adc8', accent: '#cba6f7', glowPrimary: '#f5c2e7', glowSecondary: '#89b4fa' },
  gruvbox: { name: 'Gruvbox', dark: true, background: '#282828', text: '#ebdbb2', muted: '#a89984', accent: '#fe8019', glowPrimary: '#fb4934', glowSecondary: '#fabd2f' },
  medieval: { name: 'Medieval', dark: true, background: '#1b1410', text: '#f3e6c8', muted: '#b39f7e', accent: '#d4a24c', glowPrimary: '#d4a24c', glowSecondary: '#8c2f1e' },
  arcane: { name: 'Arcane', dark: true, background: '#120d1f', text: '#efe7ff', muted: '#a497c4', accent: '#b77dff', glowPrimary: '#b77dff', glowSecondary: '#3de0c8' },
  pumpkin: { name: 'Pumpkin', dark: true, background: '#140f0a', text: '#fff1e0', muted: '#b59a7f', accent: '#ff7518', glowPrimary: '#ff7518', glowSecondary: '#8b3dff' },
  evergreen: { name: 'Evergreen', dark: true, background: '#0c1712', text: '#f1f7f2', muted: '#93ab9c', accent: '#e63946', glowPrimary: '#e63946', glowSecondary: '#2a9d8f' },
  frost: { name: 'Frost', dark: true, background: '#0b1320', text: '#eaf4ff', muted: '#8ea3bd', accent: '#9bd4ff', glowPrimary: '#9bd4ff', glowSecondary: '#c3b5ff' },
  paper: { name: 'Paper', dark: false, background: '#fbfaf7', text: '#1d1d1f', muted: '#6b6b6b', accent: '#e83151', glowPrimary: '#ff8fa3', glowSecondary: '#7cb8ff' },
  snow: { name: 'Snow', dark: false, background: '#ffffff', text: '#0f172a', muted: '#64748b', accent: '#2563eb', glowPrimary: '#60a5fa', glowSecondary: '#a78bfa' },
  'catppuccin-latte': { name: 'Catppuccin Latte', dark: false, background: '#eff1f5', text: '#4c4f69', muted: '#6c6f85', accent: '#8839ef', glowPrimary: '#ea76cb', glowSecondary: '#1e66f5' },
}

// Fonts shipped in fonts/ (Latin subset, woff2), all under the SIL Open Font License 1.1 (see fonts/licenses/).
// `scale` evens out how wide each font runs compared to Bebas Neue, so titles fit the same space.
export const FONTS = {
  'bebas-neue': { name: 'Bebas Neue', file: 'bebas-neue.woff2', weight: 400, scale: 1 },
  oswald: { name: 'Oswald', file: 'oswald.woff2', weight: 500, scale: 0.8 },
  anton: { name: 'Anton', file: 'anton.woff2', weight: 400, scale: 0.8 },
  rajdhani: { name: 'Rajdhani', file: 'rajdhani.woff2', weight: 600, scale: 0.8 },
  'space-grotesk': { name: 'Space Grotesk', file: 'space-grotesk.woff2', weight: 600, scale: 0.7 },
  'jetbrains-mono': { name: 'JetBrains Mono', file: 'jetbrains-mono.woff2', weight: 700, scale: 0.64 },
}

export const LAYOUTS = {
  full: { name: 'Stats + languages', width: 1200 },
  stats: { name: 'Stats only', width: 600 },
  langs: { name: 'Languages only', width: 600 },
}

export const PATTERNS = ['dots', 'grid', 'none']

/**
 * Adds themes at runtime (the editor registers the premium pack this way after a license check).
 * Keys that already exist are left alone, so a pack can never replace a free theme.
 */
export function registerThemes(themes = {}) {
  const added = []
  for (const [key, value] of Object.entries(themes)) {
    if (THEMES[key] || !/^[a-z0-9-]+$/.test(key)) continue
    const keys = ['background', 'text', 'muted', 'accent', 'glowPrimary', 'glowSecondary']
    if (!keys.every((k) => /^#[0-9a-f]{6}$/i.test(value?.[k] || ''))) continue
    THEMES[key] = { name: String(value.name || key), dark: value.dark !== false, premium: true, ...Object.fromEntries(keys.map((k) => [k, value[k]])) }
    added.push(key)
  }
  return added
}
