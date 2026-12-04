// Write api/openapi.json from the API's OpenAPI, keeping only the public
// endpoints (FFL + catalog read). Internal surfaces (ai, extensions, sync,
// catalog ops, healthz) and the schemas only they use are dropped, and the
// description is replaced with scripts/api-intro.md. Source is a local path or
// a URL; the daily "Sync API reference" workflow reads the live one and opens
// a PR on change.
import { readFileSync, writeFileSync } from 'node:fs'

const src = process.argv[2] ?? 'https://api.oldsteelarsenal.com/openapi.json'
const raw = /^https?:\/\//.test(src) ? await (await fetch(src)).text() : readFileSync(src, 'utf8')
const PUBLIC = [/^\/v1\/ffl\//, /^\/v1\/catalog\/(?!ops\/|attrs)/]

const spec = JSON.parse(raw)
spec.paths = Object.fromEntries(Object.entries(spec.paths).filter(([p]) => PUBLIC.some((re) => re.test(p))))

// Keep only component schemas reachable from the kept paths.
const all = spec.components?.schemas ?? {}
const keep = new Set()
const walk = (node) => {
  if (Array.isArray(node)) return node.forEach(walk)
  if (!node || typeof node !== 'object') return
  for (const [k, v] of Object.entries(node)) {
    if (k === '$ref' && typeof v === 'string' && v.startsWith('#/components/schemas/')) {
      const name = v.slice('#/components/schemas/'.length)
      if (!keep.has(name)) { keep.add(name); walk(all[name]) }
    } else walk(v)
  }
}
walk(spec.paths)
spec.components.schemas = Object.fromEntries(Object.entries(all).filter(([n]) => keep.has(n)))

const usedTags = new Set(Object.values(spec.paths).flatMap((ops) => Object.values(ops).flatMap((o) => o.tags ?? [])))
spec.tags = (spec.tags ?? []).filter((t) => usedTags.has(t.name))
spec.info = {
  title: 'OpenGunstore API',
  version: spec.info.version,
  contact: { name: 'OpenGunstore', url: 'https://opengunstore.com/' },
  description: readFileSync(new URL('./api-intro.md', import.meta.url), 'utf8'),
}
spec.servers = [{ url: 'https://api.oldsteelarsenal.com' }]

// Sorted keys: the committed file and the live endpoint serialize in different
// orders, and the daily sync must only open a PR on a real change.
const sortKeys = (v) =>
  Array.isArray(v) ? v.map(sortKeys)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]))
  : v
writeFileSync(new URL('../api/openapi.json', import.meta.url), JSON.stringify(sortKeys(spec), null, 2) + '\n')
console.log(`kept ${Object.keys(spec.paths).length} paths, ${keep.size} schemas`)
