import type { MinimatchOptions } from './index.js'

/**
 * Options for the ordered rule set. All {@link MinimatchOptions} are
 * passed on to every compiled rule, so one compiled set of rules can
 * be shared by every channel that collects resources.
 */
export interface RuleSetOptions extends MinimatchOptions {
  /**
   * Resolve `.` and `..` portions of each tested path before
   * matching, the way a file system would. A manifest entry of
   * `./res/icon.png` then matches `res/*.png`, and a generated path
   * such as `gen9/../lib/sprite.png` matches `lib/*.png`.
   *
   * Default `true`. Ignored when `preserveMultipleSlashes` is set,
   * because resolving would change the portions that mode keeps.
   */
  resolvePaths?: boolean
  /**
   * The result for a path that no rule matches. Default `false`,
   * which makes the set an allowlist: only what the rules include
   * is collected. Set to `true` for a denylist, where the rules
   * only exclude.
   */
  defaultMatch?: boolean
}

// a portion of a path that is exactly `.` or `..`
const dotPortionRe = /(^|\/)\.\.?(\/|$)/

// a drive letter portion, the root of a Windows path
const driveRe = /^[A-Za-z]:$/

/**
 * Resolve the `.` and `..` portions of a `/`-separated path, and
 * squeeze out duplicate separators, the way `path.posix.normalize`
 * does. Leading `..` portions that can not be resolved are kept, a
 * root or drive letter is never removed, and a trailing separator
 * is preserved.
 */
export const resolveDotPath = (f: string): string => {
  if (f === '.' || f === './') {
    return f
  }
  if (!dotPortionRe.test(f)) {
    return f
  }
  // a UNC path keeps its leading portions
  if (f.startsWith('//')) {
    return f
  }
  const parts = f.split('/')
  const out: string[] = []
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]!
    if (p === '.') continue
    if (p === '') {
      // keep the root and a trailing slash, drop the duplicates
      // that `//` would make, the same split that match() does
      if (i === 0 || i === parts.length - 1) out.push(p)
      continue
    }
    if (p === '..') {
      const last = out[out.length - 1]
      if (
        last !== undefined &&
        last !== '..' &&
        last !== '' &&
        !driveRe.test(last)
      ) {
        out.pop()
      } else if (
        out.length === 1 &&
        (out[0] === '' || driveRe.test(out[0]!))
      ) {
        // `/..` is `/`, and a drive letter is not removed
      } else {
        out.push('..')
      }
      continue
    }
    out.push(p)
  }
  return out.length === 1 && out[0] === '' ? '/' : out.join('/')
}
