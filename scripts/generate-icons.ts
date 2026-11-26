/**
 * Renders the app icon set from the chosen puck badge on the amber tile
 * (docs/design-previews/app-icon-puck-amber*.svg) into public/icons.
 * The SVGs are used exactly as supplied: never redrawn, re-spaced or re-centred.
 * The small variant (no word) is used for 48 px and below.
 * Run with `npm run icons` after changing the design; the PNGs are committed.
 */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = 'public/icons'
const AMBER = '#FFB001'
const FULL = readFileSync('docs/design-previews/app-icon-puck-amber.svg', 'utf8')
const SMALL = readFileSync('docs/design-previews/app-icon-puck-amber-small.svg', 'utf8')

const TARGETS = [
  { file: 'icon-192.png', size: 192, svg: FULL, inset: 1 },
  { file: 'icon-512.png', size: 512, svg: FULL, inset: 1 },
  { file: 'apple-touch-icon.png', size: 180, svg: FULL, inset: 1 },
  // Maskable: the whole tile is scaled to 78 % on amber so the puck (r 208/512) stays
  // inside the 40 % safe-zone radius.
  { file: 'maskable-512.png', size: 512, svg: FULL, inset: 0.78 },
  { file: 'favicon-32.png', size: 32, svg: SMALL, inset: 1 },
]

async function main() {
  mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage()
  for (const t of TARGETS) {
    const inner = t.size * t.inset
    await page.setViewportSize({ width: t.size, height: t.size })
    await page.setContent(
      `<html><body style="margin:0;width:${t.size}px;height:${t.size}px;display:grid;place-items:center;background:${AMBER}">
        <div style="width:${inner}px;height:${inner}px">${t.svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div>
      </body></html>`,
    )
    await page.screenshot({ path: `${OUT}/${t.file}` })
    console.log(`wrote ${OUT}/${t.file}`)
  }
  await browser.close()
  copyFileSync('docs/design-previews/app-icon-puck-amber-small.svg', `${OUT}/icon.svg`)
  console.log(`wrote ${OUT}/icon.svg`)
}

void main()
