/**
 * Host half of the StyleKit bundle.
 *
 * `/style <slug>` records the style in force for the calling agent's Session and
 * installs one agent-scoped prompt section that renders that style's rules into
 * every later model step. Nothing is sent: the next user message is answered with
 * the style rules already in the system prompt.
 *
 * `styles-rules.json` is the slug → { name, rules } table extracted from the
 * StyleKit registry by scripts/build-styles.ts.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const inject = ['commands', 'systemPrompt']

const here = dirname(fileURLToPath(import.meta.url))

/** Prefix that frames the rules as the active design direction. */
function promptFor(name, rules) {
  return '当前设计风格:' + name + '。\n\n以下是该风格的硬性设计规则,必须全部遵守:\n\n' + rules
}

export function apply(ctx) {
  const file = join(here, 'styles-rules.json')
  const table = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  /** sessionId → slug, the style each agent currently works under. */
  const applied = new Map()
  /** agent → section disposer, so one agent never registers the section twice. */
  const sections = new Map()

  const textFor = agent => {
    const slug = applied.get(agent.session.id)
    if (slug === undefined) return ''
    const entry = table[slug]
    return entry === undefined ? '' : promptFor(entry.name, entry.rules)
  }

  const ensureSection = agent => {
    if (sections.has(agent)) return
    const dispose = agent.ctx.systemPrompt.section({
      name: 'stylekit:style',
      order: 520,
      text: () => textFor(agent),
      interpolate: false,
    })
    sections.set(agent, dispose)
  }

  ctx.effect(() => () => {
    for (const dispose of sections.values()) dispose()
    sections.clear()
  })

  ctx.effect(() => ctx.commands.register({
    name: 'style',
    description: 'Apply a StyleKit design style to this conversation',
    input: { hint: '<slug> | clear' },
    handler: ({ agent, rawInput }) => {
      const slug = String(rawInput ?? '').trim().split(/\s+/)[0]
      if (slug === '') return { kind: 'error', text: '用法:/style <slug>,或 /style clear 清除' }
      if (slug === 'clear') {
        applied.delete(agent.session.id)
        return { kind: 'success', text: '样式已清除' }
      }
      const entry = table[slug]
      if (entry === undefined) return { kind: 'error', text: '未知风格:' + slug }
      ensureSection(agent)
      applied.set(agent.session.id, slug)
      return { kind: 'success', text: '样式已更新 · ' + entry.name }
    },
  }))
}
