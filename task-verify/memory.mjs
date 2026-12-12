import assert from 'node:assert/strict'
import fs from 'node:fs'
import { RuleSet } from '../dist/esm/index.js'
import { expected, options, paths, rules } from './lib/scenario.mjs'

const rs = new RuleSet(rules, options)
let first
let lastCount

for (let run = 0; run < 3; run++) {
  const seen = new Uint8Array(paths.length)
  let included = 0
  for (let i = 0; i < paths.length; i++) {
    const hit = rs.match(paths[i])
    seen[i] = hit ? 1 : 0
    if (hit) included++
  }
  if (first === undefined) first = seen
  else {
    for (let i = 0; i < paths.length; i++) {
      assert.equal(seen[i], first[i], `run ${run + 1} differs at ${paths[i]}`)
    }
  }
  lastCount = included
}

assert.equal(lastCount, expected.included, 'included count')

const status = fs.readFileSync('/proc/self/status', 'utf8')
const hwmMB = Number(/VmHWM:\s+(\d+)\s+kB/.exec(status)[1]) / 1024
const rssMB = Number(/VmRSS:\s+(\d+)\s+kB/.exec(status)[1]) / 1024
assert.ok(hwmMB <= 215, `VmHWM ${hwmMB.toFixed(1)}MB <= 215MB`)

console.log(
  JSON.stringify(
    {
      ok: true,
      passes: 3,
      files: paths.length,
      rules: rules.length,
      included: lastCount,
      deterministic: true,
      hwmMB: +hwmMB.toFixed(1),
      rssMB: +rssMB.toFixed(1),
    },
    null,
    2,
  ),
)
console.log('PACKER MEMORY OK')
