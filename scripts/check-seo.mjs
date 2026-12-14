// scripts/check-seo.mjs  — editorial SEO guard (runs after fetch-articles, before `vite build`).
//   node scripts/check-seo.mjs            -> prints errors/warnings, never blocks the deployment
//   node scripts/check-seo.mjs --strict   -> exits with code 1 when there is at least one ERROR
//
// What it protects:
//   * Keyword cannibalization: ONE primary keyword per URL (content/keyword-map.json is the registry),
//     near-duplicate titles / meta descriptions / headings between articles.
//   * Broken internal links and orphan articles (no other article links to them).
//   * Basic on-page rules: meta lengths, keyword in the title and in the first 100 words, body length, image alt.

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { htmlToText } from '../shared/articleSchema.js'

const STRICT = process.argv.includes('--strict')
// A bug in this checker must never block a deployment.
process.on('uncaughtException', (error) => {
  console.warn(`[seo-check] skipped: ${error.message}`)
  process.exit(STRICT ? 1 : 0)
})

const ARTICLES_FILE = path.resolve('public/articles.json')
const MAP_FILE = path.resolve('content/keyword-map.json')

const errors = []
const warnings = []
const err = (slug, msg) => errors.push(`${slug}: ${msg}`)
const warn = (slug, msg) => warnings.push(`${slug}: ${msg}`)

if (!fs.existsSync(ARTICLES_FILE)) {
  console.log('[seo-check] public/articles.json not found — run fetch-articles first.')
  process.exit(0)
}

const articles = (JSON.parse(fs.readFileSync(ARTICLES_FILE, 'utf8')).articles || []).filter((a) => a.slug)
const map = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : { articles: {}, pages: {} }
const { default: registry } = await import(pathToFileURL(path.resolve('src/data/articlesRegistry.js')))

const knownSlugs = new Set([...articles.map((a) => a.slug), ...registry.map((r) => r.slug)])
const knownPages = new Set(['/', '/about', '/services', '/specialists', '/resources', '/faq', '/book-consultation', '/contact', '/editorial-policy', ...Object.keys(map.pages || {})])

const STOP = new Set(['في', 'من', 'على', 'إلى', 'عن', 'مع', 'ما', 'هو', 'هي', 'كيف', 'متى', 'لماذا', 'وكيف', 'ولمن', 'لمن', 'أو', 'و', 'هل', 'ماذا', 'التي', 'الذي'])
const tokens = (text) =>
  new Set(
    String(text || '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .map((w) => w.replace(/^(ال|لل|بال|وال)/, ''))
      .filter((w) => w.length > 2 && !STOP.has(w)),
  )
const jaccard = (a, b) => {
  const inter = [...a].filter((x) => b.has(x)).length
  const union = new Set([...a, ...b]).size
  return union ? inter / union : 0
}
const h2s = (html) => [...String(html).matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim())
const links = (html) => [...String(html).matchAll(/<a\s[^>]*href="([^"]+)"/g)].map((m) => m[1])

// ---- 1) one primary keyword per URL --------------------------------------------------------------
const owner = new Map() // keyword -> slug (from the registry)
for (const [slug, info] of Object.entries(map.articles || {})) {
  if (info.status === 'published' && info.keyword) owner.set(info.keyword, slug)
}
const seenKeyword = new Map()
const seenTitle = new Map()
const seenDescription = new Map()
const inbound = new Map(articles.map((a) => [a.slug, 0]))

for (const a of articles) {
  const title = a.seo_title_ar || a.title_ar
  const description = a.seo_description_ar || a.excerpt_ar
  const text = htmlToText(a.content_ar)
  const words = text.split(' ').filter(Boolean)

  if (a.keyword) {
    if (seenKeyword.has(a.keyword)) err(a.slug, `primary keyword "${a.keyword}" is also the primary keyword of ${seenKeyword.get(a.keyword)} (cannibalization)`)
    seenKeyword.set(a.keyword, a.slug)
    if (owner.has(a.keyword) && owner.get(a.keyword) !== a.slug) err(a.slug, `keyword "${a.keyword}" is already owned by /resources/${owner.get(a.keyword)} (see content/keyword-map.json)`)
    if (!map.articles[a.slug]) warn(a.slug, 'not registered in content/keyword-map.json')
    if (!title.includes(a.keyword)) warn(a.slug, 'primary keyword is not in the SEO title')
    if (!a.title_ar.includes(a.keyword)) warn(a.slug, 'primary keyword is not in the H1')
    if (!words.slice(0, 100).join(' ').includes(a.keyword)) warn(a.slug, 'primary keyword is not in the first 100 words')
  } else {
    warn(a.slug, 'no primary keyword set (add "keyword" to the article)')
  }

  if (seenTitle.has(title)) err(a.slug, `same SEO title as ${seenTitle.get(title)}`)
  seenTitle.set(title, a.slug)
  if (seenDescription.has(description)) err(a.slug, `same meta description as ${seenDescription.get(description)}`)
  seenDescription.set(description, a.slug)

  if (title.length > 65) warn(a.slug, `SEO title is ${title.length} chars (keep it ≤ 65)`)
  if (title.length < 30) warn(a.slug, `SEO title is only ${title.length} chars`)
  if (description.length > 165 || description.length < 90) warn(a.slug, `meta description is ${description.length} chars (target 90–165)`)
  if (words.length < 700) warn(a.slug, `body is ${words.length} words (target ≥ 700 for a guide)`)
  if (!a.image) warn(a.slug, 'no cover image')
  if (!a.image_alt_ar) warn(a.slug, 'no image alt text')

  const found = links(a.content_ar)
  let internal = 0
  for (const href of found) {
    if (!href.startsWith('/')) continue
    internal += 1
    const m = href.match(/^\/resources\/([^/?#]+)/)
    if (m) {
      if (!knownSlugs.has(m[1])) err(a.slug, `broken internal link ${href}`)
      else if (m[1] === a.slug) warn(a.slug, 'links to itself')
      else if (inbound.has(m[1])) inbound.set(m[1], inbound.get(m[1]) + 1)
    } else if (!knownPages.has(href.split(/[?#]/)[0])) {
      err(a.slug, `internal link to an unknown page ${href}`)
    }
  }
  if (internal < 3) warn(a.slug, `only ${internal} internal link(s) (target ≥ 3)`)
}

// ---- 2) near-duplicates between articles ---------------------------------------------------------
for (let i = 0; i < articles.length; i += 1) {
  for (let j = i + 1; j < articles.length; j += 1) {
    const a = articles[i]
    const b = articles[j]
    const titleSim = jaccard(tokens(a.seo_title_ar || a.title_ar), tokens(b.seo_title_ar || b.title_ar))
    if (titleSim >= 0.6) warn(a.slug, `title is ${Math.round(titleSim * 100)}% similar to ${b.slug} — merge them or change the angle`)
    const ha = new Set(h2s(a.content_ar).map((h) => [...tokens(h)].sort().join(' ')))
    const hb = new Set(h2s(b.content_ar).map((h) => [...tokens(h)].sort().join(' ')))
    ha.delete('')
    const shared = [...ha].filter((h) => hb.has(h) && !/سؤال|الشائعة|ذات صلة|مساعدة مختص/.test(h)).length
    if (shared >= 3) warn(a.slug, `shares ${shared} identical H2 headings with ${b.slug}`)
    // A title that contains another article's full keyword (3+ words) competes for the same query.
    for (const [x, y] of [[a, b], [b, a]]) {
      if (y.keyword && y.keyword.split(' ').length >= 3 && (x.seo_title_ar || x.title_ar).includes(y.keyword) && x.keyword !== y.keyword) {
        warn(x.slug, `title contains the primary keyword of ${y.slug} ("${y.keyword}")`)
      }
    }
  }
}

// ---- 3) orphans ----------------------------------------------------------------------------------
for (const [slug, count] of inbound) if (count === 0 && articles.length > 1) warn(slug, 'orphan: no other article links to it')

// ---- report --------------------------------------------------------------------------------------
console.log(`[seo-check] ${articles.length} article(s) checked — ${errors.length} error(s), ${warnings.length} warning(s)`)
for (const e of errors) console.log(`  ERROR  ${e}`)
for (const w of warnings.slice(0, 60)) console.log(`  warn   ${w}`)
if (warnings.length > 60) console.log(`  … and ${warnings.length - 60} more warning(s)`)
if (STRICT && errors.length) process.exit(1)
