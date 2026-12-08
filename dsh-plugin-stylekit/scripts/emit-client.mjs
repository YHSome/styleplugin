/**
 * Inline the extracted style catalog into the Client half.
 *
 * Run from the repository root after build-styles.ts:
 *   node dsh-plugin-stylekit/scripts/emit-client.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = process.cwd()
const templatePath = resolve(root, 'dsh-plugin-stylekit/scripts/client.template.js')
const dataPath = resolve(root, 'dsh-plugin-stylekit/scripts/styles-data.json')
const outPath = resolve(root, 'dsh-plugin-stylekit/client.js')

const template = readFileSync(templatePath, 'utf8')
const data = readFileSync(dataPath, 'utf8')

if (!template.includes('__STYLE_DATA__')) throw new Error('template has no __STYLE_DATA__ placeholder')
const styles = JSON.parse(data)
if (!Array.isArray(styles) || styles.length === 0) throw new Error('style data is empty')
for (const style of styles) {
  if (typeof style.rules !== 'string' || style.rules.length === 0) throw new Error('missing rules: ' + style.slug)
}

const out = template.replace('__STYLE_DATA__', data)
writeFileSync(outPath, out, 'utf8')
console.log('wrote ' + outPath + ' bytes=' + Buffer.byteLength(out, 'utf8') + ' styles=' + styles.length)
