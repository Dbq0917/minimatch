import assert from 'node:assert/strict'
import { RuleSet } from '../dist/esm/index.js'
import { expected, options, paths, rules } from './lib/scenario.mjs'

const rs = new RuleSet(rules, options)

// Warm the JIT on a representative slice, then measure complete
// passes the way the packer does: one file through every rule.
for (const path of paths.slice(0, 20000)) rs.match(path)

const cpu = []
const wall = []
let signature
for (let run = 0; run < 5; run++) {
  const c0 = process.cpuUsage()
  const w0 = performance.now()
  let included = 0
  for (const path of paths) if (rs.match(path)) included++
  const c1 = process.cpuUsage(c0)
  const w1 = performance.now()
  cpu.push((c1.user + c1.system) / 1000)
  wall.push(w1 - w0)
  if (signature === undefined) signature = included
  assert.equal(included, signature, 'same result on every pass')
}

cpu.sort((a, b) => a - b)
wall.sort((a, b) => a - b)
const medianCpu = cpu[2]
const maxCpu = cpu[4]
const medianWall = wall[2]

assert.equal(signature, expected.included, 'included count')
assert.ok(medianCpu < 2500, `median CPU ${medianCpu.toFixed(1)}ms < 2500ms`)
assert.ok(maxCpu < 2800, `max CPU ${maxCpu.toFixed(1)}ms < 2800ms`)

console.log(
  JSON.stringify(
    {
      ok: true,
      files: paths.length,
      rules: rules.length,
      included: signature,
      medianCpuMs: +medianCpu.toFixed(1),
      maxCpuMs: +maxCpu.toFixed(1),
      medianWallMs: +medianWall.toFixed(1),
      cpuRuns: cpu.map(n => +n.toFixed(1)),
      wallRuns: wall.map(n => +n.toFixed(1)),
    },
    null,
    2,
  ),
)
console.log('PACKER PERFORMANCE OK')
