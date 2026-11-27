#!/usr/bin/env node
// Builds the static editor site into _site/ (used by .github/workflows/pages.yml).
// The site imports the same src/render.mjs the Action uses, so the preview matches the real card.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(import.meta.url), '..', '..')
const out = join(root, '_site')
rmSync(out, { recursive: true, force: true })
mkdirSync(out)
cpSync(join(root, 'site'), out, { recursive: true })
for (const dir of ['src', 'fonts']) cpSync(join(root, dir), join(out, dir), { recursive: true })
console.log(`site built in ${out}`)
