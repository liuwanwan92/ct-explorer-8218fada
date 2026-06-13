#!/usr/bin/env node

/**
 * generate-data-guide-docs.js
 *
 * Reads all DataGuide.* keys from public/static/lang/en.json and generates
 * a structured Markdown document at docs/data-guide.md for maintainers.
 *
 * Sections:
 *  - Header with generation date and key count
 *  - Table of Contents
 *  - Per-page sections (grouped by PageType)
 *  - Glossary (DataGuide.Common.* keys)
 *  - Metadata table
 */

const { readFileSync, writeFileSync, mkdirSync } = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const EN_JSON_PATH = path.join(ROOT, 'public', 'static', 'lang', 'en.json')
const OUTPUT_PATH = path.join(ROOT, 'docs', 'data-guide.md')

// Load en.json
let enJson
try {
  enJson = JSON.parse(readFileSync(EN_JSON_PATH, 'utf8'))
} catch (e) {
  console.error(`❌ Failed to read ${EN_JSON_PATH}: ${e.message}`)
  process.exit(1)
}

// Extract and classify DataGuide keys
const dataGuideKeys = Object.keys(enJson)
  .filter((k) => k.startsWith('DataGuide.'))
  .sort()

const groups = {}
const commonKeys = []

for (const key of dataGuideKeys) {
  const parts = key.split('.')
  if (parts[1] === 'Common') {
    commonKeys.push(key)
  } else if (parts[1] === 'Panel' || parts[1] === 'Section') {
    // Skip framework label keys
  } else {
    const pageType = parts[1]
    if (!groups[pageType]) groups[pageType] = []
    groups[pageType].push(key)
  }
}

// Page type display names and URL mappings
const pageInfo = {
  Landing: { name: 'Landing Page', url: '/' },
  Search: { name: 'Search Results', url: '/search' },
  MAT: { name: 'Measurement Aggregation Toolkit', url: '/chart/mat' },
  Country: { name: 'Country Page', url: '/country/[countryCode]' },
  Network: { name: 'Network/AS Page', url: '/as/[probe_asn]' },
  Domain: { name: 'Domain Page', url: '/domain/[domain]' },
  Thematic: {
    name: 'Thematic Pages',
    url: '/social-media, /news-media, /circumvention, /human-rights',
  },
  Findings: { name: 'Findings Index', url: '/findings' },
  FindingDetail: { name: 'Finding Detail', url: '/findings/[id]' },
  Measurement: { name: 'Measurement Detail', url: '/m/[measurement_uid]' },
  Countries: { name: 'Countries List', url: '/countries' },
  Networks: { name: 'Networks List', url: '/networks' },
  Domains: { name: 'Domains List', url: '/domains' },
}

// Generate markdown
let md = ''

// Header
md += '# OONI Explorer Data Interpretation Guide\n\n'
md += `> Auto-generated from \`public/static/lang/en.json\` on ${new Date().toISOString().split('T')[0]}\n`
md += `> Total DataGuide keys: ${dataGuideKeys.length}\n\n`
md += '---\n\n'

// Table of Contents
md += '## Table of Contents\n\n'
for (const [pageType, keys] of Object.entries(groups)) {
  const info = pageInfo[pageType] || { name: pageType }
  md += `- [${info.name}](#${pageType.toLowerCase()}) (${keys.length} keys)\n`
}
md += `- [Glossary (Common Concepts)](#glossary) (${commonKeys.length} keys)\n`
md += '\n---\n\n'

// Per-page sections
for (const [pageType, keys] of Object.entries(groups)) {
  const info = pageInfo[pageType] || { name: pageType, url: '' }
  md += `## ${info.name}\n\n`
  md += `**URL**: \`${info.url}\`\n`
  md += `**Page type key**: \`${pageType}\`\n\n`

  for (const key of keys) {
    const section = key.split('.')[2]
    md += `### ${section}\n\n`
    md += `*i18n key: \`${key}\`*\n\n`
    md += `${enJson[key]}\n\n`
    md += '---\n\n'
  }
}

// Glossary
md += '## Glossary\n\n'
md += 'Shared concepts referenced across multiple pages.\n\n'
for (const key of commonKeys) {
  const concept = key.split('.')[2]
  md += `### ${concept}\n\n`
  md += `*i18n key: \`${key}\`*\n\n`
  md += `${enJson[key]}\n\n`
  md += '---\n\n'
}

// Footer metadata
md += '## Metadata\n\n'
md += '| Property | Value |\n'
md += '|---|---|\n'
md += `| Generated | ${new Date().toISOString()} |\n`
md += `| Total keys | ${dataGuideKeys.length} |\n`
md += `| Page types | ${Object.keys(groups).length} |\n`
md += `| Common concepts | ${commonKeys.length} |\n`
md += '| Source file | `public/static/lang/en.json` |\n'

// Write output
mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true })
writeFileSync(OUTPUT_PATH, md)
console.log(`✅ Generated data guide docs: ${OUTPUT_PATH}`)
console.log(
  `   ${dataGuideKeys.length} keys across ${Object.keys(groups).length} page types + ${commonKeys.length} common concepts`,
)
