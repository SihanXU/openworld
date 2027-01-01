// Refresh only the live game context of the curated Rule instructions.
// From the repository root: node --import tsx games/openworld/ai/bench/rule_brief.mjs [--write]
import '@openworld/modules'
import { RuleLibrary } from '@openworld/engine'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { briefOf } from '../../../../packages/ai/src/modder/request.ts'
import { materialize } from '../src/bench/build/rule.ts'

const root = fileURLToPath(new URL('./tasks/rule/', import.meta.url))
const json = file => JSON.parse(readFileSync(file, 'utf8'))

// Use the live no-tool brief from the starter world. Keep current properties,
// omit sibling directories and long rule listings. Never copy example tests.
function rolesOf(event) {
  const roles = Object.entries({ host: event.host, ...event.roles })
    .filter(([role, e]) => e && role !== 'story' && role !== 'world')
  const groups = new Map()
  for (const [role, e] of roles) {
    const key = e.id ?? role
    if (!groups.has(key)) groups.set(key, { names: [], entity: e })
    groups.get(key).names.push(role)
  }
  return [...groups.values()]
}

function context({ request, ontology, library }, missing) {
  const brief = briefOf(request, RuleLibrary.fromJSON(library), ontology, false)
  const [roles] = brief.split('\n## ')
  const examples = (brief.split('## The closest ones in full (as examples of the format)\n')[1] ?? '')
    .trim().split('\n').filter(Boolean).map(line => {
      const { id, on, host, doc: description, tree } = JSON.parse(line)
      // Game development notes may cite files that are absent from the task.
      const doc = description?.replace(/(?:, | — |: )?(?:docs\/)?[\w-]+\.md(?: §\d+(?:\.\d+)*(?:, §\d+\.\d+)*)?(?:, D9|: what F took down)?/g, '').replace(/ \((?:§\d+\.\d+)?\)/g, '')
      if (!id || id === missing) throw Error('Unexpected rule in starter examples')
      const rule = JSON.stringify({ id, on, host, doc, tree })
      return rule.length <= 1400 ? rule : JSON.stringify({ id, on, host, doc })
    })
  const event = request.event
  const facts = rolesOf(event).map(({ names, entity: e }) =>
    '- ' + names.join(' = ') + ': ' + JSON.stringify({
      name: e.name, type: e.type, tags: e.tags, statuses: e.statuses, props: e.props,
    }))
  const lines = roles.split('\n').filter(line => /^- (event|undefined at|detail|whose and where|instrument: none)/.test(line))
  if (!lines.some(line => line.startsWith('- undefined at:'))) throw Error('Missing event context')
  const result = ['## Game context for the first replay', '', ...lines, ...facts]
  if (examples.length) result.push('', '### Related game rules', '',
    'These are existing rules, in order of relevance. Long rules show only their descriptions. Only built-in rules may use "inherit".', '',
    '```json', '[\n' + examples.join(',\n') + '\n]', '```')
  return result.join('\n')
}

const tasks = readdirSync(root).filter(name => !name.startsWith('.')).sort()
for (const task of tasks) {
  const dir = join(root, task)
  const file = join(dir, 'instruction.md')
  const spec = json(join(dir, 'environment/spec.json'))
  const tmp = mkdtempSync(join(tmpdir(), 'rule-brief-'))
  try {
    await materialize(spec, tmp)
    const block = context(json(join(tmp, '.lsw/state.json')), spec.heldOut)
    const text = readFileSync(file, 'utf8')
    const [start, end] = ['## Game context for the first replay', '## Writing the patch'].map(h => text.indexOf(h))
    if (start < 0 || end < start) throw Error('Missing context boundaries in ' + task)
    const draft = text.slice(0, start) + block + '\n\n' + text.slice(end)
    // Replay IDs are local to the sandbox. Derive event aliases from the
    // actual participant IDs, never by comparing their names or types.
    const updated = draft.replace(/^### Case (\d+)\n\n(Host: .+)$/gm, (_, n, line) => {
      const { event } = json(join(tmp, 'cases', n + '.json'))
      const aliases = rolesOf(event).filter(g => g.names.length > 1).map(g => g.names.join(' = '))
      const suffix = aliases.length ? ' Same entity: ' + aliases.join(', ') + '.' : ''
      return '### Case ' + n + '\n\n' + line.split(' Same entity: ')[0] + suffix
    })
    if (process.argv.includes('--write')) writeFileSync(file, updated)
    else if (updated !== text) throw Error('Stale game context in ' + task)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}
console.log('Live game contexts: ' + tasks.length)
