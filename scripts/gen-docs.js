// Generates the "Reading the data" documentation from the single source of truth
// (scripts/docs-spec.cjs) into two artifacts:
//   - data/reading-the-data.json : consumed by pages/docs/reading-the-data.tsx (the public page)
//   - docs/reading-the-data.md   : the terse maintainer-facing copy
//
// The builders are PURE and DETERMINISTIC (no Date, no randomness, stable spec order) so the
// output is byte-stable; scripts/validate-docs.js re-runs them in memory and compares to the
// committed files (the freshness check). Follows the conventions of scripts/build-countries.js
// (writeFileSync + JSON.stringify(_, null, 2) + ✓ log) and scripts/gen-flags.js (Mustache.render).
//
// Run with: yarn script:gen-docs

const fs = require('fs')
const path = require('path')
const Mustache = require('mustache')
const spec = require('./docs-spec.cjs')

const ROOT = path.join(__dirname, '..')
const readTemplate = (name) =>
  fs.readFileSync(path.join(__dirname, 'templates', name), 'utf8')

const backtick = (k) => (k === '' ? '(empty)' : '`' + k + '`')

// Shape the spec into a Mustache view, adding the small computed fields the templates need
// (booleans to gate optional blocks, and pre-joined key lists for the terse maintainer doc).
function buildView(spec) {
  return {
    meta: spec.meta,
    pages: spec.pages.map((p) => ({
      ...p,
      hasSections: p.sections.length > 0,
      hasFilters: p.filters.length > 0,
      hasChartCards: p.chartCards.length > 0,
      filterKeysCsv: p.filters.map((f) => backtick(f.key)).join(', '),
      chartKeysCsv: p.chartCards.map((c) => backtick(c.key)).join(', '),
    })),
    bindings: spec.bindings.map((b) => ({
      ...b,
      expectedCsv: b.expected.map(backtick).join(', '),
    })),
  }
}

// PURE: the public page body (markdown string rendered by markdown-to-jsx in the browser).
function buildPublicMarkdown(spec) {
  return Mustache.render(readTemplate('docs-page.md.tmpl'), buildView(spec))
}

// PURE: the committed in-app artifact. The JSON wrapper is built with JSON.stringify (not
// Mustache) so only the markdown body is templated — this avoids any JSON-escaping pitfalls.
function buildArtifactJson(spec) {
  const obj = {
    title: spec.meta.title,
    subtitle: spec.meta.subtitle,
    menu: spec.pages.map((p) => ({ id: p.id, label: p.title })),
    markdown: buildPublicMarkdown(spec),
  }
  return `${JSON.stringify(obj, null, 2)}\n`
}

// PURE: the terse maintainer-facing markdown.
function buildMaintainerMd(spec) {
  return Mustache.render(readTemplate('docs-maintainer.md.tmpl'), buildView(spec))
}

function writeFile(relPath, contents) {
  const dest = path.join(ROOT, relPath)
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.writeFileSync(dest, contents)
  console.log(`✓ wrote ${relPath}`)
}

function main() {
  try {
    writeFile('data/reading-the-data.json', buildArtifactJson(spec))
    writeFile('docs/reading-the-data.md', buildMaintainerMd(spec))
  } catch (err) {
    console.error('✗ gen-docs failed:', err.message)
    process.exit(1)
  }
}

module.exports = { buildArtifactJson, buildMaintainerMd, buildPublicMarkdown }

if (require.main === module) main()
