// A deterministic packer scenario: 200,000 files and 400 compiled
// rules, with the five resource groups from the tickets.

export const groups = {
  ios: Array.from(
    { length: 3000 },
    (_, i) => `./res/ios/icon_${i}.png`,
  ),
  backtrack: Array.from(
    { length: 3000 },
    (_, i) => `gen_${i % 50}/../lib/spr_${i}.png`,
  ),
  reincluded: Array.from(
    { length: 40 },
    (_, i) => `res/test/cases/case_${i}.png`,
  ),
  excluded: Array.from(
    { length: 2960 },
    (_, i) => `res/test/data/blob_${i}.bin`,
  ),
  app: Array.from(
    { length: 1200 },
    (_, i) => `APP/Res/img_${i}.png`,
  ),
  manifestA: Array.from(
    { length: 3000 },
    (_, i) => `icons/a/sub${i % 10}/ic_${i}.png`,
  ),
  manifestB: Array.from(
    { length: 3000 },
    (_, i) => `icons/b/deep${i % 10}/ic_${i}.png`,
  ),
}

export const paths = []
for (let i = 0; i < 177050; i++) {
  paths.push(`assets/mod${i % 97}/tex_${i}.png`)
}
for (let i = 0; i < 6750; i++) {
  paths.push(`src/core/mod${i % 31}/code_${i}.js`)
}
for (const group of Object.values(groups)) {
  for (const path of group) paths.push(path)
}

export const rules = [
  'res/**',
  '!res/test/**',
  'res/test/cases/**',
  'app/res/**',
  'lib/*.png',
  '*.png',
  'assets/**/*.png',
  'src/**/*.js',
]
for (let i = 0; i < 392; i++) {
  const kind = i % 8
  if (kind === 0) rules.push(`vendor/pkg${i}/**/*.json`)
  else if (kind === 1) rules.push(`**/cache${i}/**`)
  else if (kind === 2) rules.push(`*.tmp${i}`)
  else if (kind === 3) rules.push(`fonts/**/font_${i}_*.woff2`)
  else if (kind === 4) rules.push(`**/locale/${i}/strings.@(po|mo)`)
  else if (kind === 5) rules.push(`docs/{guide,api}/ch${i}.md`)
  else if (kind === 6) rules.push(`!assets/mod${i % 97}/draft_*.png`)
  else rules.push(`**/*.bak${i}`)
}

export const options = { nocase: true, matchBase: true }

export const expected = {
  total: 200000,
  rules: 400,
  included: 197040,
  excluded: 2960,
  ios: 3000,
  backtrack: 3000,
  reincluded: 40,
  app: 1200,
  manifestA: 3000,
  manifestB: 3000,
}
