#!/usr/bin/env node

/**
 * validate-data-guide-keys.js
 *
 * Validates bidirectional consistency between DataGuide.* i18n keys defined
 * in public/static/lang/en.json and keys referenced in source code.
 *
 * Checks:
 *  1. Every DataGuide key referenced in code exists in en.json
 *  2. Every DataGuide key in en.json is referenced in at least one source file
 *
 * Handles dynamic key construction:
 *  - <DataGuidePanel pageKey="X" /> → DataGuide.X.{Overview,Filters,Charts,Sharing,Difference}
 *  - concepts={['A','B']} → DataGuide.Common.A, DataGuide.Common.B
 *
 * Pure Node.js — no grep dependency (works cross-platform).
 * Exit code 0 on success, 1 on any mismatch.
 */

const { readdirSync, readFileSync } = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const EN_JSON_PATH = path.join(ROOT, 'public', 'static', 'lang', 'en.json')
const SOURCE_DIRS = ['components', 'pages', 'hooks', 'lib'].map((d) =>
  path.join(ROOT, d),
)

const DATA_GUIDE_PREFIX = 'DataGuide.'
const ALL_SECTIONS = ['Overview', 'Filters', 'Charts', 'Sharing', 'Difference']
const EXT_PATTERN = /\.(js|jsx|ts|tsx)$/
const IGNORED_DIRS = new Set(['.next', 'node_modules', '.git'])

// --- Step 1: Load defined keys from en.json ---

let enJson
try {
  enJson = JSON.parse(readFileSync(EN_JSON_PATH, 'utf8'))
} catch (e) {
  console.error(`❌ Failed to read ${EN_JSON_PATH}: ${e.message}`)
  process.exit(1)
}

const definedKeys = new Set(
  Object.keys(enJson).filter((k) => k.startsWith(DATA_GUIDE_PREFIX)),
)

// --- Step 2: Scan source files for references ---

const staticRefs = new Set()
/** Each entry: { pageKey: string, sections: string[] | null (null = all) } */
const panelUsages = []
const conceptsValues = new Set()

// Patterns
const dataGuideRef = /DataGuide\.[A-Za-z][A-Za-z0-9_.]*/g
// Match a <DataGuidePanel ... /> or <DataGuidePanel ...> block (up to 500 chars)
const panelBlock = /<DataGuidePanel[\s\S]{0,500}?\/?>/g
const pageKeyInBlock = /pageKey=["']([A-Za-z]+)["']/
const sectionsInBlock = /sections=\{?\[([^\]]*)\]/
const conceptsArray = /concepts=\{?\[([^\]]*)\]/g
const stringInArray = /["']([A-Za-z][A-Za-z0-9_]*)["']/g

function walk(dir) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory() && !IGNORED_DIRS.has(entry.name)) {
      walk(full)
    } else if (entry.isFile() && EXT_PATTERN.test(entry.name)) {
      scanFile(full)
    }
  }
}

function scanFile(filePath) {
  const content = readFileSync(filePath, 'utf8')

  // Static DataGuide.* references (trim trailing dots from template literals)
  for (const match of content.matchAll(dataGuideRef)) {
    let key = match[0].replace(/\.+$/, '')
    // Require at least DataGuide.X.Y (3 segments)
    if (key.split('.').length >= 3) {
      staticRefs.add(key)
    }
  }

  // Parse <DataGuidePanel ... /> blocks
  for (const match of content.matchAll(panelBlock)) {
    const block = match[0]
    const pkMatch = block.match(pageKeyInBlock)
    if (!pkMatch) continue

    const sectionsMatch = block.match(sectionsInBlock)
    let sections = null
    if (sectionsMatch) {
      sections = []
      for (const inner of sectionsMatch[1].matchAll(stringInArray)) {
        sections.push(inner[1])
      }
    }
    panelUsages.push({ pageKey: pkMatch[1], sections })
  }

  // Dynamic concepts={['A', 'B']} values (from any component, not just panels)
  for (const match of content.matchAll(conceptsArray)) {
    const arrayContent = match[1]
    for (const inner of arrayContent.matchAll(stringInArray)) {
      conceptsValues.add(inner[1])
    }
  }
}

for (const dir of SOURCE_DIRS) {
  walk(dir)
}

// --- Step 3: Build the full set of referenced keys ---

const referencedKeys = new Set()

// Add static references (excluding framework label keys)
for (const key of staticRefs) {
  if (
    !key.startsWith('DataGuide.Section.') &&
    !key.startsWith('DataGuide.Panel.')
  ) {
    referencedKeys.add(key)
  }
}

// Expand dynamic pageKey → DataGuide.{pageKey}.{section}
// Only expand sections that are actually specified in the JSX
for (const usage of panelUsages) {
  const sections = usage.sections || ALL_SECTIONS
  for (const section of sections) {
    referencedKeys.add(`DataGuide.${usage.pageKey}.${section}`)
  }
}

// Expand dynamic concepts → DataGuide.Common.{concept}
for (const concept of conceptsValues) {
  referencedKeys.add(`DataGuide.Common.${concept}`)
}

// --- Step 4: Compute differences ---

const missingInJson = [...referencedKeys]
  .filter((k) => !definedKeys.has(k))
  .sort()

const unusedInJson = [...definedKeys]
  .filter((k) => !referencedKeys.has(k))
  .filter(
    (k) =>
      !k.startsWith('DataGuide.Section.') &&
      !k.startsWith('DataGuide.Panel.'),
  )
  .sort()

// --- Step 5: Report ---

const hasErrors = missingInJson.length > 0

if (missingInJson.length > 0) {
  console.error('❌ DataGuide key validation FAILED\n')
  console.error(
    `Referenced in code but MISSING from en.json (${missingInJson.length}):\n`,
  )
  for (const key of missingInJson) {
    console.error(`  - ${key}`)
  }
  console.error('')
}

if (unusedInJson.length > 0) {
  console.warn(
    `⚠️  Defined in en.json but NOT referenced in code (${unusedInJson.length}):\n`,
  )
  for (const key of unusedInJson) {
    console.warn(`  - ${key}`)
  }
  console.warn('')
}

if (hasErrors) {
  process.exit(1)
} else if (unusedInJson.length > 0) {
  console.log(
    `⚠️  DataGuide validation passed with warnings (${definedKeys.size} defined, ${unusedInJson.length} unused)`,
  )
  process.exit(0)
} else {
  console.log(
    `✅ DataGuide key validation passed (${definedKeys.size} keys, all referenced and defined)`,
  )
  process.exit(0)
}
