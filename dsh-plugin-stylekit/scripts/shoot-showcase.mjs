/**
 * Capture the entrance animation of every style's showcase page as an animated WebP,
 * with a long hold on the final frame so the loop does not flicker.
 *
 * Needs a running local build of this repository:
 *
 *   pnpm run build
 *   node_modules/.bin/next start -p 3399
 *   node dsh-plugin-stylekit/scripts/shoot-showcase.mjs http://127.0.0.1:3399
 *
 * Playwright's bundled browser may not match the version installed here; set
 * SHOT_CHROME to an existing Chromium executable to reuse it.
 *
 * Each output is a real multi-frame WebP (ANIM/ANMF chunks) written to
 * assets/shots/<slug>.webp and served through the host package-asset route.
 */
import { readFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = process.argv[2] || 'http://127.0.0.1:3399'
const root = process.cwd()
const data = JSON.parse(readFileSync(resolve(root, 'dsh-plugin-stylekit/scripts/styles-data.json'), 'utf8'))
const slugs = data.map(entry => entry.slug)
const outDir = resolve(root, 'dsh-plugin-stylekit/assets/shots')
mkdirSync(outDir, { recursive: true })

/** Frames captured after the warm-up; the last one is held for HOLD_MS. */
const FRAMES = 16
const WARMUP_MS = 120
const HOLD_MS = 2600
const WIDTH = 700
const QUALITY = 45

const browser = await chromium.launch(
  process.env.SHOT_CHROME ? { executablePath: process.env.SHOT_CHROME } : {},
)
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
})
const page = await context.newPage()

let done = 0
let skipped = 0
let failed = 0
const failures = []

for (const slug of slugs) {
  try {
    const response = await page.goto(base + '/styles/' + slug + '/showcase', {
      waitUntil: 'commit',
      timeout: 45000,
    })
    if (response === null || response.status() >= 400) {
      skipped += 1
      failures.push(slug + ' status=' + (response === null ? 'none' : response.status()))
      continue
    }
    await page.waitForTimeout(WARMUP_MS)

    const frames = []
    const times = []
    const started = Date.now()
    for (let index = 0; index < FRAMES; index++) {
      times.push(Date.now() - started)
      frames.push(await page.screenshot({ type: 'png' }))
    }
    const span = times[times.length - 1] - times[0]
    const step = Math.max(40, Math.round(span / Math.max(1, FRAMES - 1)))

    // Scale each frame first: resizing a joined animation keeps only one page.
    const scaled = []
    for (const frame of frames) {
      scaled.push(await sharp(frame).resize({ width: WIDTH }).png().toBuffer())
    }
    // `join` + `.webp()` stacks frames in this sharp build, so assemble a GIF and re-encode.
    const delays = scaled.map(() => step)
    delays[delays.length - 1] = HOLD_MS
    const gif = await sharp(scaled, { join: { animated: true } })
      .gif({ delay: delays, loop: 0 })
      .toBuffer()
    await sharp(gif, { animated: true })
      .webp({ quality: QUALITY, loop: 0 })
      .toFile(resolve(outDir, slug + '.webp'))

    done += 1
    if (done % 10 === 0) console.log('captured ' + done + ' (' + slug + ')')
  } catch (error) {
    failed += 1
    failures.push(slug + ' ' + String(error).slice(0, 120))
  }
}

await browser.close()
console.log('done=' + done + ' skipped=' + skipped + ' failed=' + failed)
for (const line of failures.slice(0, 10)) console.log('  ' + line)
if (failed > 0) process.exitCode = 1
