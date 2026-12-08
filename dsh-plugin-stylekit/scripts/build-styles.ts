/**
 * Extract the StyleKit catalog into the plain JSON the Client half inlines.
 *
 * Run from the repository root:
 *   node_modules/.bin/tsx dsh-plugin-stylekit/scripts/build-styles.ts
 *   node dsh-plugin-stylekit/scripts/emit-client.mjs
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { styles } from '../../lib/styles/registry'

interface Entry {
  slug: string
  name: string
  nameEn: string
  description: string
  category: string
  styleType: string
  colors: { primary: string; secondary: string; accent: string[] }
  keywords: string[]
  doList: string[]
  dontList: string[]
  philosophy: string
  rules: string
  /** Self-contained cover image: a data URI, so the tab needs no network asset route. */
  preview: string
}

const categoryOrder = ['minimal', 'modern', 'retro', 'expressive']
const coverDir = resolve(process.cwd(), 'public/styles')

/** Strip declarations and comments, then collapse whitespace: the SVG is embedded, not edited. */
function squeezeSvg(source: string): string {
  return source
    .replace(/<\?xml[^>]*\?>/g, '')
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim()
}

const MIME: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
}

function coverDataUri(cover: string): string {
  const file = cover.split('/').pop()
  if (file === undefined || file.length === 0) throw new Error('cover has no file: ' + cover)
  const absolute = resolve(coverDir, file)
  if (!existsSync(absolute)) throw new Error('missing cover asset: ' + absolute)
  const extension = file.slice(file.lastIndexOf('.')).toLowerCase()
  const mime = MIME[extension]
  if (mime === undefined) throw new Error('unsupported cover type: ' + file)
  const bytes = readFileSync(absolute)
  const payload = extension === '.svg'
    ? Buffer.from(squeezeSvg(bytes.toString('utf8')), 'utf8')
    : bytes
  return 'data:' + mime + ';base64,' + payload.toString('base64')
}

const entries: Entry[] = styles
  .map(style => ({
    slug: style.slug,
    name: style.name,
    nameEn: style.nameEn,
    description: style.description,
    category: style.category,
    styleType: style.styleType,
    colors: {
      primary: style.colors.primary,
      secondary: style.colors.secondary,
      accent: Array.isArray(style.colors.accent) ? style.colors.accent.slice(0, 4) : [],
    },
    keywords: (style.keywords ?? []).slice(0, 8),
    doList: (style.doList ?? []).slice(0, 8),
    dontList: (style.dontList ?? []).slice(0, 8),
    philosophy: style.philosophy ?? '',
    rules: style.aiRules ?? '',
    preview: coverDataUri(style.cover),
  }))
  .sort((a, b) => {
    const byCategory = categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category)
    return byCategory !== 0 ? byCategory : a.name.localeCompare(b.name, 'zh-Hans-CN')
  })

if (entries.length === 0) throw new Error('style registry is empty')
const missingRules = entries.filter(entry => entry.rules.trim().length === 0)
if (missingRules.length > 0) {
  throw new Error('missing aiRules for: ' + missingRules.map(entry => entry.slug).join(', '))
}

const json = JSON.stringify(entries)
const out = resolve(process.cwd(), 'dsh-plugin-stylekit/scripts/styles-data.json')
writeFileSync(out, json, 'utf8')

console.log(`styles=${entries.length} bytes=${Buffer.byteLength(json, 'utf8')} out=${out}`)
console.log('categories=' + JSON.stringify(
  entries.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.category] = (acc[entry.category] ?? 0) + 1
    return acc
  }, {}),
))
const previewBytes = entries.reduce((sum, entry) => sum + entry.preview.length, 0)
console.log('preview data URI total MB=' + (previewBytes / 1024 / 1024).toFixed(2))
