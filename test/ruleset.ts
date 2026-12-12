import { assert, test } from 'ubqtest'
import {
  filter,
  match,
  minimatch,
  resolveDotPath,
  RuleSet,
  ruleset,
} from '../src/index.js'

const ios = Array.from(
  { length: 3000 },
  (_, i) => `./res/ios/icon_${i}.png`,
)
const backtrack = Array.from(
  { length: 3000 },
  (_, i) => `gen_${i % 50}/../lib/spr_${i}.png`,
)
const reincluded = Array.from(
  { length: 40 },
  (_, i) => `res/test/cases/case_${i}.png`,
)
const excluded = Array.from(
  { length: 2960 },
  (_, i) => `res/test/data/blob_${i}.bin`,
)
const app = Array.from(
  { length: 1200 },
  (_, i) => `APP/Res/img_${i}.png`,
)
const manifestA = Array.from(
  { length: 3000 },
  (_, i) => `icons/a/sub${i % 10}/ic_${i}.png`,
)
const manifestB = Array.from(
  { length: 3000 },
  (_, i) => `icons/b/deep${i % 10}/ic_${i}.png`,
)

const rules = [
  'res/**',
  '!res/test/**',
  'res/test/cases/**',
  'app/**/*.png',
  'lib/**/*.png',
  '*.png',
]

const collect = () => {
  const rs = new RuleSet(rules, {
    nocase: true,
    matchBase: true,
  })
  const all = [
    ...ios,
    ...backtrack,
    ...reincluded,
    ...excluded,
    ...app,
    ...manifestA,
    ...manifestB,
  ]
  return { rs, all }
}

test('all five resource groups are collected', () => {
  const { rs, all } = collect()
  const kept = all.filter(f => rs.match(f))
  const count = (prefix: string) =>
    kept.filter(f => f.startsWith(prefix)).length
  assert.equal(count('./res/ios/'), 3000, 'leading ./ resources')
  assert.equal(count('gen_'), 3000, 'backtracked lib resources')
  assert.equal(count('res/test/cases/'), 40, 're-included tests')
  assert.equal(count('APP/'), 1200, 'strict-case channel')
  assert.equal(count('icons/a/'), 3000, 'matchBase manifest A')
  assert.equal(count('icons/b/'), 3000, 'matchBase manifest B')
  assert.equal(count('res/test/data/'), 0, 'excluded tests stay out')
})

test('two runs of the same files agree line by line', () => {
  const a = collect()
  const b = collect()
  for (const f of a.all) {
    assert.equal(a.rs.match(f), b.rs.match(f), f)
  }
})

test('the last matching rule decides', () => {
  const rs = new RuleSet(['**', '!test/**', 'test/keep/**'])
  assert.equal(rs.match('src/a.js'), true)
  assert.equal(rs.match('test/other/a.js'), false)
  assert.equal(rs.match('test/keep/a.js'), true)
  assert.equal(rs.match('nothing.js'), true)
})

test('unmatched paths use defaultMatch', () => {
  assert.equal(new RuleSet(['**/*.png']).match('a/b.js'), false)
  assert.equal(
    new RuleSet(['**/*.png'], { defaultMatch: true }).match('a/b.js'),
    true,
  )
})

test('resolvePaths can be turned off', () => {
  assert.equal(
    new RuleSet(['lib/**']).match('gen/../lib/icon.png'),
    true,
  )
  assert.equal(
    new RuleSet(['lib/**'], { resolvePaths: false }).match(
      'gen/../lib/icon.png',
    ),
    false,
  )
})

test('preserveMultipleSlashes leaves the path portions alone', () => {
  const rs = new RuleSet(['a//b'], { preserveMultipleSlashes: true })
  assert.equal(rs.match('a//b'), true)
  assert.equal(rs.match('./a//b'), true)
  assert.equal(rs.match('a///b'), false)
})

test('windows paths are split like the core matcher', () => {
  const rs = new RuleSet(['lib/**/*.png'], { platform: 'win32' })
  assert.equal(rs.match('gen\\..\\lib\\a.png'), true)
  assert.equal(rs.match('gen\\\\..\\\\lib\\\\a.png'), true)
})

test('comments are skipped and nonegate keeps a leading bang', () => {
  assert.equal(new RuleSet(['# ignored', '**']).match('a'), true)
  const rs = new RuleSet(['!a'], { nonegate: true })
  assert.equal(rs.match('!a'), true)
})

test('an empty rule matches only the empty path', () => {
  const rs = new RuleSet([''])
  assert.equal(rs.match(''), true)
  assert.equal(rs.match('a'), false)
})

test('nocaseMagicOnly leaves literal portions case sensitive', () => {
  const rs = new RuleSet(['APP/*.png'], {
    nocase: true,
    nocaseMagicOnly: true,
  })
  assert.equal(rs.match('APP/X.PNG'), true)
  assert.equal(rs.match('app/X.PNG'), false)
})

test('partial and normalize turn the literal index off', () => {
  const partial = new RuleSet(['a/**'], { partial: true })
  assert.equal(partial.match('a/b'), true)
  const normalized = new RuleSet(['é/**'], { normalize: true })
  assert.equal(normalized.match('e\u0301/x'), true)
})

test('noext treats an extglob opener as a literal portion', () => {
  const noext = new RuleSet(['+()/**'], { noext: true })
  assert.equal(noext.match('+()/x'), true)
  assert.equal(noext.match('./+()/x'), true)
})

test('a rule with a literal class is indexed', () => {
  assert.equal(
    new RuleSet(['a/[.]/x'], { resolvePaths: false }).match('a/./x'),
    true,
  )
  assert.equal(new RuleSet(['a/[\\*]/x']).match('a/*/x'), true)
})

test('a required literal can be a prefix or a suffix', () => {
  const rs = new RuleSet([
    'pkg/a*.js',
    'pkg/*.woff2',
    'pkg/*[0-9].js',
  ])
  assert.equal(rs.match('pkg/alpha.js'), true)
  assert.equal(rs.match('pkg/font.woff2'), true)
  assert.equal(rs.match('pkg/other.png'), false)
})

test('an escaped magic char and an extglob still index a suffix', () => {
  assert.equal(
    new RuleSet(['a\\*?.png'], { resolvePaths: false }).match('a*X.png'),
    true,
  )
  assert.equal(
    new RuleSet(['@(a|b).png'], { matchBase: true }).match('x/a.png'),
    true,
  )
})

test('compiled rule lists are cached by their options', () => {
  const list = ['**/*.png']
  for (let i = 0; i < 17; i++) {
    assert.equal(
      minimatch('a.png', list, { braceExpandMax: i + 1 }),
      true,
    )
  }
  assert.equal(
    minimatch('a.png', list, { braceExpandMax: 1 }),
    true,
  )
})

test('a path with no candidate literal only tests always rules', () => {
  const rs = new RuleSet(['assets/**', '*.png'])
  assert.equal(rs.match('no.png'), true)
  assert.equal(rs.match('other/no.js'), false)
})

test('array minimatch, filter, and match apply the rules in order', () => {
  const list = ['a', 'b', 'c']
  const patterns = ['**', '!b']
  assert.equal(minimatch('a', patterns), true)
  assert.equal(minimatch('b', patterns), false)
  assert.equal(filter(patterns)('c'), true)
  assert.deepEqual(match(list, patterns), ['a', 'c'])
  assert.deepEqual(
    match([], ['**'], { nonull: true }),
    ['**'],
  )
})

test('the ruleset factory and defaults compile ordered rules', () => {
  assert.equal(ruleset(['**', '!x']).match('x'), false)
  const d = minimatch.defaults({ nocase: true })
  const rs = new d.RuleSet(['APP/**'])
  assert.equal(rs.match('app/x'), true)
  assert.equal(d.ruleset(['APP/**']).match('app/x'), true)
  assert.equal(d('app/x', ['APP/**']), true)
})

test('RuleSet.filter keeps the input order', () => {
  const rs = new RuleSet(['**', '!b'])
  assert.deepEqual(rs.filter(['c', 'a', 'b']), ['c', 'a'])
})

test('resolveDotPath resolves roots, drives, and leading up', () => {
  assert.equal(resolveDotPath('./a/b'), 'a/b')
  assert.equal(resolveDotPath('a/./b'), 'a/b')
  assert.equal(resolveDotPath('a/b/../c'), 'a/c')
  assert.equal(resolveDotPath('/a/../b'), '/b')
  assert.equal(resolveDotPath('/..'), '/')
  assert.equal(resolveDotPath('C:/a/../b'), 'C:/b')
  assert.equal(resolveDotPath('C:/..'), 'C:')
  assert.equal(resolveDotPath('../b'), '../b')
  assert.equal(resolveDotPath('a/../../b'), '../b')
  assert.equal(resolveDotPath('a/b/'), 'a/b/')
  assert.equal(resolveDotPath('a//b/../c'), 'a/c')
  assert.equal(resolveDotPath('//host/share/../x'), '//host/share/../x')
  assert.equal(resolveDotPath('.'), '.')
  assert.equal(resolveDotPath('./'), './')
  assert.equal(resolveDotPath('a/b'), 'a/b')
})
