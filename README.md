# Readme Editor for GitHub Profile

**English** · [Português](README.pt-BR.md)

Build a stunning **GitHub profile README visually**: animated banners, section titles in any font, dividers,
typing text, stats and streak cards, tech stack icons and social badges, with a **live preview** that looks like
GitHub. When you're done, **download every file** or **publish straight to GitHub** in one commit.

**[Open Readme Editor →](https://educoppi.github.io/readme-editor/)**

![Banner made with Readme Editor](examples/header.svg)

## Why

GitHub strips CSS from READMEs, so fonts, colors and layouts can only come from images, and stats cards from public
servers break when they hit rate limits. Readme Editor builds the **whole README and every file it needs** (SVGs with
fonts embedded, light-mode copies, images and a daily workflow) and shows you exactly what goes into your repository.

## Features

- **Block editor**: banner, section title, divider, text (Markdown), typing text, image, GitHub stats, contribution
  streak, tech stack, social links and spacer. Drag to reorder, duplicate, undo/redo, autosave.
- **Any font, for real**: section titles are SVGs with the font embedded, in 7 styles (underline, side bar, boxed,
  gradient, center lines, terminal, ornate) and 6 OFL fonts.
- **9 divider styles** (gradient, solid, dashed, dots, wave, glow, double, ornament, pixel) and **typing text**
  generated as static, animated SVG files.
- **GitHub-accurate preview**: dark/light, desktop/mobile, plus an exact render through GitHub's Markdown API.
- **Files panel**: every file that lands in your repository, live, with sizes and a viewer.
- **Light and dark mode**: transparent images get a light copy, switched with `<picture>` to follow GitHub's theme.
- **Stats without rate limits**: stats and streak cards are refreshed daily by a workflow in *your* repository,
  using the cards Action in this repository.
- **Download .zip** (with a setup guide) or **Publish to GitHub** (OAuth; creates the repository if needed).
- **Reopen and edit later**: `.readme-editor.json` keeps your design in the repository. **Import** any existing
  README too (headings can become styled titles).
- **Profile, project and organization READMEs** (`username/username`, any repo, `org/.github` → `profile/README.md`).
- **Templates**: Minimal Dev, Neon Portfolio, Gamer, Medieval Scroll, Mystic Arcana, Retro Wave, Data Scientist,
  Clean Light, seasonal ones (Spooky Season, Holiday Snow, October Open Source, Year in Code), Project and
  Organization. Plus the optional **Pro pack**.
- **Rate my GitHub Profile**: a 0–100 score with a checklist of fixes and a "Fix it in the editor" button.
- **Card studio**: already have a README? Make a single stats, streak or banner card and paste one workflow.
- **"Made with Readme Editor"** badge, on by default and removable with one click.

## How it works

- 100% static site (GitHub Pages). Everything is generated in your browser with the same pure modules the tests
  cover (`src/`), so the preview is exactly what you get.
- Static ornaments (banner, titles, dividers, typing text, images) are **files committed to your repository**: no
  server of ours involved when people view your profile.
- Dynamic cards come from [`action.yml`](action.yml), a GitHub Action that runs in your repository once a day with
  your own `GITHUB_TOKEN`. Full Action docs: [docs/ACTION.md](docs/ACTION.md).
- One optional Cloudflare Worker ([`worker/`](worker)) handles GitHub sign-in (the client secret never reaches the
  browser), Pro license checks and anonymous product events.
- **Open core**: the editor, cards and free templates are MIT. The Pro pack is not in this repository; it is served
  by the Worker after a license check.

## Project layout

```
site/            the website (home, editor, templates, rate, card studio, guides, privacy)
site/config.js   every public key and link; empty = feature off (see docs/SETUP.md)
src/             card renderer used by the Action and the site
src/readme/      editor engine: blocks → README + files, SVG ornaments, zip, Markdown, import, score, templates
worker/          Cloudflare Worker (OAuth token exchange, Pro pack, events)
premium/         Pro pack format (the real pack stays private)
docs/            ACTION.md (the cards Action), SETUP.md (turning on each feature), PROMPT.md (product spec)
```

## Run it locally

```bash
node scripts/serve.mjs        # http://localhost:4173
node --test                   # unit tests
node scripts/build-site.mjs   # production build in _site/
```

No dependencies, no build tools: plain ES modules and Node.js 20+.

## Configuration

Publishing, Pro, ads, newsletter and analytics are off until configured. Step-by-step guide: [docs/SETUP.md](docs/SETUP.md).

## Contributing

Issues and pull requests are welcome: new templates, divider and title styles, themes and language colors
(`src/colors.mjs`) are great first contributions. Run `node --test` before opening a PR.

## License

[MIT](LICENSE). Bundled fonts are under the SIL Open Font License 1.1 (see `fonts/licenses/`). Not affiliated with GitHub.
