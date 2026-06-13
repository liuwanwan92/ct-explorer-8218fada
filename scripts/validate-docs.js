// Validates the "Reading the data" docs against the real implementation. Three checks:
//
//   1. FRESHNESS  — the committed artifacts equal what scripts/gen-docs.js produces now
//                   (i.e. someone edited the spec but forgot to regenerate/commit).
//   2. STRUCTURE  — every page route + default export and every binding source + symbol the
//                   spec references still exists (catches renames/moves/deletions).
//   3. KEY-DRIFT  — the documented filter/axis/outcome key lists still match what is actually
//                   declared in the source (catches a key added, removed or renamed in code
//                   without updating scripts/docs-spec.cjs).
//
// Any failure prints a ✗ line explaining what to do and exits non-zero. Source modules are never
// executed (they import React/JSX); keys are extracted by text-slice + regex only. If a symbol is
// present (structure passes) but its literal can no longer be parsed, that is reported as a loud
// failure rather than a silent pass.
//
// Run with: yarn script:validate-docs

const fs = require('fs')
const path = require('path')
const spec = require('./docs-spec.cjs')
const { buildArtifactJson, buildMaintainerMd } = require('./gen-docs.js')

const ROOT = path.join(__dirname, '..')
const failures = []
const ok = (msg) => console.log(`  ✓ ${msg}`)
const fail = (msg) => {
  failures.push(msg)
  console.log(`  ✗ ${msg}`)
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')
const exists = (rel) => fs.existsSync(path.join(ROOT, rel))

// Strip whole-line `//` comments (safe for the small literal blocks we parse — none contain `//`
// inside a string). Keeps the parser from picking up commented-out options like `// ['probe_asn']`.
const stripLineComments = (block) =>
  block
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n')

// Slice a balanced {...} or [...] block starting at the declaration matched by `declRe`, ignoring
// delimiters that appear inside string literals. Returns the block text (incl. delimiters) or null.
function sliceBalanced(src, declRe, open, close) {
  const m = declRe.exec(src)
  if (!m) return null
  const start = src.indexOf(open, m.index)
  if (start < 0) return null
  let depth = 0
  let str = null
  for (let i = start; i < src.length; i++) {
    const ch = src[i]
    if (str) {
      if (ch === '\\') {
        i++
      } else if (ch === str) {
        str = null
      }
      continue
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      str = ch
    } else if (ch === open) {
      depth++
    } else if (ch === close) {
      depth--
      if (depth === 0) return src.slice(start, i + 1)
    }
  }
  return null
}

// --- per-kind key extractors. Each returns an array of keys, or null if it could not parse. ---
const extractors = {
  // const NAME = ['a', 'b', ...]
  stringArray(src, b) {
    const block = sliceBalanced(src, new RegExp('const\\s+' + escapeRe(b.symbol) + '\\s*='), '[', ']')
    if (block == null) return null
    const out = []
    const re = /'([^']*)'|"([^"]*)"/g
    let m
    while ((m = re.exec(stripLineComments(block)))) out.push(m[1] !== undefined ? m[1] : m[2])
    return out
  },
  // top-level keys of const NAME = { a: ..., b: ... }
  objectKeys(src, b) {
    const block = sliceBalanced(src, new RegExp('const\\s+' + escapeRe(b.symbol) + '\\s*='), '{', '}')
    if (block == null) return null
    const out = []
    const re = /^\s*['"]?([A-Za-z0-9_.]+)['"]?\s*:/gm
    let m
    while ((m = re.exec(stripLineComments(block)))) out.push(m[1])
    return out
  },
  // first string of each row in const NAME = [['a', ...], ['b', ...]]
  tupleArrayHead(src, b) {
    const block = sliceBalanced(src, new RegExp('const\\s+' + escapeRe(b.symbol) + '\\s*='), '[', ']')
    if (block == null) return null
    const out = []
    // Anchor on line start so only each TOP-LEVEL row's first string is taken — a row like
    // `['category_code', ['web_connectivity'], false]` must not also yield 'web_connectivity'
    // from its nested array.
    const re = /^\s*\[\s*'([^']*)'/gm
    let m
    while ((m = re.exec(stripLineComments(block)))) out.push(m[1])
    return out
  },
  // object keys ending in _count (minus `ignore`)
  objectCountKeys(src, b) {
    const all = extractors.objectKeys(src, b)
    if (all == null) return null
    const ignore = new Set(b.ignore || [])
    return all.filter((k) => k.endsWith('_count') && !ignore.has(k))
  },
  // the <key> of each MAT.Form.TimeGrainOption.<key> message id (no top-level symbol)
  timeGrainMessages(src) {
    const out = []
    const re = /MAT\.Form\.TimeGrainOption\.([a-z]+)/g
    let m
    while ((m = re.exec(src))) if (!out.includes(m[1])) out.push(m[1])
    return out.length ? out : null
  },
}

function setDiff(expected, actual) {
  const e = new Set(expected)
  const a = new Set(actual)
  return {
    inSpecNotCode: [...e].filter((x) => !a.has(x)), // documented but gone from source
    inCodeNotSpec: [...a].filter((x) => !e.has(x)), // present in source but undocumented
  }
}
const show = (k) => (k === '' ? '(empty)' : k)

// ---------------------------------------------------------------------------
console.log('\nFRESHNESS — committed artifacts match `yarn script:gen-docs` output')
for (const [rel, expected] of [
  ['data/reading-the-data.json', buildArtifactJson(spec)],
  ['docs/reading-the-data.md', buildMaintainerMd(spec)],
]) {
  if (!exists(rel)) {
    fail(`${rel} is missing — run \`yarn script:gen-docs\` and commit it`)
  } else if (read(rel) !== expected) {
    fail(`${rel} is out of date — run \`yarn script:gen-docs\` and commit the result`)
  } else {
    ok(rel)
  }
}

console.log('\nSTRUCTURE — referenced pages and source symbols still exist')
for (const page of spec.pages) {
  const rel = `pages/${page.route}`
  if (!exists(rel)) {
    fail(`page route ${rel} not found (referenced by page "${page.id}")`)
    continue
  }
  if (!new RegExp('export\\s+default\\s+' + escapeRe(page.symbol) + '\\b').test(read(rel))) {
    fail(`${rel} no longer has \`export default ${page.symbol}\` (page "${page.id}")`)
  } else {
    ok(`${rel} → ${page.symbol}`)
  }
}
for (const b of spec.bindings) {
  if (!exists(b.sourceFile)) {
    fail(`source ${b.sourceFile} not found (binding "${b.id}")`)
    continue
  }
  const token = b.structureToken
    ? new RegExp(b.structureToken)
    : new RegExp('(export\\s+)?const\\s+' + escapeRe(b.symbol) + '\\b')
  if (!token.test(read(b.sourceFile))) {
    fail(`${b.sourceFile} no longer declares ${b.symbol || b.structureToken} (binding "${b.id}")`)
  } else {
    ok(`${b.sourceFile} (${b.id})`)
  }
}

console.log('\nKEY-DRIFT — documented key lists match the source')
for (const b of spec.bindings) {
  if (!exists(b.sourceFile)) continue // already reported by STRUCTURE
  const extract = extractors[b.kind]
  if (!extract) {
    fail(`binding "${b.id}" has unknown kind "${b.kind}" — fix scripts/docs-spec.cjs`)
    continue
  }
  const actual = extract(read(b.sourceFile), b)
  if (actual == null || (actual.length === 0 && b.expected.length > 0)) {
    fail(
      `binding "${b.id}": could not parse keys from ${b.sourceFile} — its literal shape changed; update the extractor in scripts/validate-docs.js`,
    )
    continue
  }
  const { inSpecNotCode, inCodeNotSpec } = setDiff(b.expected, actual)
  if (inSpecNotCode.length || inCodeNotSpec.length) {
    const parts = []
    if (inCodeNotSpec.length) parts.push(`in code but not documented: ${inCodeNotSpec.map(show).join(', ')}`)
    if (inSpecNotCode.length) parts.push(`documented but gone from code: ${inSpecNotCode.map(show).join(', ')}`)
    fail(`binding "${b.id}" drifted — ${parts.join('; ')}. Update scripts/docs-spec.cjs and run \`yarn script:gen-docs\``)
  } else {
    ok(`${b.id} (${actual.length} keys)`)
  }
}

console.log('')
if (failures.length) {
  console.error(`✗ docs validation failed with ${failures.length} problem(s).`)
  process.exit(1)
}
console.log('✓ docs are in sync with the implementation.')
