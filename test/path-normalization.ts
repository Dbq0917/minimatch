import { assert, test } from 'ubqtest'
import { minimatch, Minimatch } from '../src/index.js'

// A manifest writer can prefix every entry with `./`. The leading
// `./` names the same directory, so a path is matched as if it was
// given without the prefix. A bare `.`/`./` and a dot portion in the
// middle of a path keep their existing meaning.

test('a leading ./ is the same path as without it', () => {
  for (const pattern of ['**/*.png', '**/foo.png', '**', 'assets/**']) {
    assert.equal(
      minimatch('./assets/foo.png', pattern),
      minimatch('assets/foo.png', pattern),
      pattern,
    )
  }
  assert.equal(minimatch('./foo.png', '**/*.png'), true)
  assert.equal(minimatch('./a/b/c.png', '**/*.png'), true)
})

test('a leading ./ does not change a non-matching path into a match', () => {
  assert.equal(minimatch('./assets/foo.js', '**/*.png'), false)
  assert.equal(minimatch('./a/b/c.png', '**/foo.png'), false)
})

test('a bare . or ./ keeps its level 2 meaning', () => {
  const o = { optimizationLevel: 2 } as const
  assert.equal(minimatch('./', '.', o), true)
  assert.equal(minimatch('./.', '.', o), true)
  assert.equal(minimatch('./.', '*', o), false)
  assert.equal(minimatch('.', '.', o), true)
})

test('a dot portion in the middle is not stripped', () => {
  assert.equal(minimatch('a/./b', 'a/*/b'), false)
  assert.equal(minimatch('./a/./b', 'a/*/b'), false)
})

test('leading ./ works with matchBase and nocase', () => {
  assert.equal(
    minimatch('./a/b/foo.png', '*.png', { matchBase: true }),
    true,
  )
  assert.equal(
    minimatch('./a/b/FOO.PNG', '*.png', {
      matchBase: true,
      nocase: true,
    }),
    true,
  )
})

test('leading ./ keeps the dotfile rule', () => {
  assert.equal(minimatch('./a/.hidden', '**/*'), false)
  assert.equal(minimatch('./a/.hidden', '**/*', { dot: true }), true)
})

// A generated directory can backtrack into a sibling such as lib with
// a `..` portion, for example generated/../lib. At the default
// optimization level the pattern's own dots are resolved, and a tested
// path that backtracks is resolved too, so these resources are matched
// instead of being silently dropped.

test('a literal backtrack in pattern and path at level 1', () => {
  assert.equal(
    minimatch('generated/../lib/a.png', 'generated/../lib/*.png'),
    true,
  )
  assert.equal(
    minimatch(
      'build/generated/../lib/a.png',
      'build/generated/../lib/*.png',
    ),
    true,
  )
  assert.equal(minimatch('lib/a.png', 'generated/../lib/*.png'), true)
})

test('a globstar followed by a backtrack', () => {
  const pattern = '**/../lib/*.png'
  assert.equal(minimatch('out/gen/../lib/x.png', pattern), true)
  assert.equal(minimatch('lib/x.png', pattern), true)
  assert.equal(minimatch('../lib/x.png', pattern), true)
  assert.equal(minimatch('a/z.js', pattern), false)
})

test('a run of backtracks after a globstar', () => {
  const pattern = 'a/**/../../lib/*.png'
  assert.equal(minimatch('a/b/../../lib/a.png', pattern), true)
  assert.equal(minimatch('lib/a.png', pattern), true)
  assert.equal(minimatch('../lib/a.png', pattern), true)
  assert.equal(minimatch('a/lib/a.png', pattern), true)
})

test('a globstar backtrack between solid portions', () => {
  const pattern = '**/../a/b/**/../c/d'
  assert.equal(minimatch('../a/b/../c/d', pattern), true)
  assert.equal(minimatch('x/a/b/y/c/d', pattern), true)
  assert.equal(minimatch('a/b/c/d', pattern), true)
})

test('a path whose pattern has no dots keeps its dot portions', () => {
  assert.equal(minimatch('a/./c.js', '**/*.js'), false)
  assert.equal(minimatch('a/../c.js', '**/*.js'), false)
  assert.equal(minimatch('../c.js', '**/*.js'), false)
})

test('the level 1 dot split stays bounded', () => {
  const pattern = Array(15).fill('**/../a/b').join('/')
  const mm = new Minimatch(pattern)
  assert.equal(mm.set.length, 1)
  assert.equal(mm.match(pattern), true)
})

test('a dot split past the cell cap falls back to one row', () => {
  const pattern = Array(8).fill('**/../x/y').join('/')
  const mm = new Minimatch(pattern)
  assert.equal(mm.set.length, 1)
  assert.equal(mm.match(pattern), true)
})

test('a row too large to split is still constructed', () => {
  const longTail = Array(5000).fill('z').join('/')
  const mm = new Minimatch('a/**/../x/y/' + longTail)
  assert.equal(mm.set.length, 1)
})

test('level 2 still resolves dots in a path', () => {
  const o = { optimizationLevel: 2 } as const
  assert.equal(minimatch('a/b/../c', 'a/c', o), true)
  assert.equal(minimatch('../b.js', '**/*.js', o), false)
})
