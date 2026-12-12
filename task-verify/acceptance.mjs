import assert from 'node:assert/strict'
import {
  filter,
  match,
  minimatch,
  RuleSet,
} from '../dist/esm/index.js'
import { expected, groups, options, paths, rules } from './lib/scenario.mjs'

const rs = new RuleSet(rules, options)

assert.equal(paths.length, expected.total, 'file count')
assert.equal(rules.length, expected.rules, 'rule count')

const counts = {
  ios: 0,
  backtrack: 0,
  reincluded: 0,
  excluded: 0,
  app: 0,
  manifestA: 0,
  manifestB: 0,
}
for (const [name, list] of Object.entries(groups)) {
  for (const path of list) if (rs.match(path)) counts[name]++
}

assert.equal(counts.ios, 3000, 'leading ./ resources')
assert.equal(counts.backtrack, 3000, 'backtracked lib images')
assert.equal(counts.reincluded, 40, 're-included test cases')
assert.equal(counts.excluded, 0, 'excluded test data')
assert.equal(counts.app, 1200, 'APP/ resources on the nocase channel')
assert.equal(counts.manifestA, 3000, 'matchBase manifest A')
assert.equal(counts.manifestB, 3000, 'matchBase manifest B')

let included = 0
const first = new Uint8Array(paths.length)
for (let i = 0; i < paths.length; i++) {
  const hit = rs.match(paths[i])
  first[i] = hit ? 1 : 0
  if (hit) included++
}
assert.equal(included, expected.included, 'included total')

// Same files, fresh compiled rules: every line must agree.
const second = new RuleSet(rules, options)
for (let i = 0; i < paths.length; i++) {
  assert.equal(
    second.match(paths[i]),
    first[i] === 1,
    `two runs differ at ${paths[i]}`,
  )
}

// A later re-include only counts when the rules stay in order.
const ordered = new RuleSet([
  'res/**',
  '!res/test/**',
  'res/test/cases/**',
])
const withoutReinclude = new RuleSet(['res/**', '!res/test/**'])
for (const path of groups.reincluded) {
  assert.equal(ordered.match(path), true)
  assert.equal(withoutReinclude.match(path), false)
}

// The array forms use the same ordered rules.
const sample = [...groups.ios.slice(0, 10), ...groups.reincluded]
assert.deepEqual(match(sample, rules, options), sample)
const accept = filter(rules, options)
for (const path of sample) {
  assert.equal(accept(path), rs.match(path))
  assert.equal(minimatch(path, rules, options), rs.match(path))
}

console.log(
  JSON.stringify(
    {
      ok: true,
      files: paths.length,
      rules: rules.length,
      included,
      groups: counts,
      deterministic: true,
    },
    null,
    2,
  ),
)
console.log('PACKER ACCEPTANCE OK')
