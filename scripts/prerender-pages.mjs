// scripts/prerender-pages.mjs  (runs after prerender-articles.mjs)
// Problem it solves: only article pages had real HTML; Home/About/Services/... shipped an empty
// <div id="root"> with one generic English title, so Google saw them as duplicates ("Discovered - currently not indexed").
// For every static route it writes dist/<route>/index.html with a unique Arabic <title>, description, canonical,
// Open Graph, H1, intro text and crawlable internal links. It also writes dist/404.html (noindex) so unknown URLs
// return a real HTTP 404 instead of a soft-404 (see vercel.json).
// Tags carry data-rh="true" so react-helmet-async replaces them once React starts.

import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST = path.resolve('dist')
const SRC = path.resolve('src')
const { default: siteConfig } = await import(pathToFileURL(path.join(SRC, 'config/siteConfig.js')))
const SITE = siteConfig.company.website.replace(/\/$/, '')
const NAME = siteConfig.company.name

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const readJson = (f, fb) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')) } catch { return fb } }
const ar = (ns) => readJson(path.join(SRC, `i18n/locales/ar/${ns}.json`), {})

const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8')

const NAV = [
  ['/', 'الرئيسية'], ['/about', 'من نحن'], ['/services', 'خدماتنا'], ['/specialists', 'الأخصائيون'],
  ['/resources', 'المقالات'], ['/faq', 'الأسئلة الشائعة'], ['/contact', 'تواصل معنا'], ['/book-consultation', 'احجز جلستك'],
]

// Latest articles for internal links (articles.json is produced by fetch-articles; sitemap already lists them)
const articles = (readJson(path.join(DIST, 'articles.json'), { articles: [] }).articles || []).slice(0, 12)
const articleLinks = articles.length
  ? `<h2>أحدث المقالات</h2><ul>${articles.map((a) => `<li><a href="/resources/${esc(a.slug)}">${esc(a.title_ar)}</a></li>`).join('')}</ul>`
  : ''

const faq = ar('faq')
const faqHtml = faq.questions
  ? `<h2>أسئلة شائعة</h2>${Object.values(faq.questions).map((q) => `<h3>${esc(q.question)}</h3><p>${esc(q.answer)}</p>`).join('')}`
  : ''

const pages = []
const fromNs = (route, ns, extra = '') => {
  const d = ar(ns)
  pages.push({ route, title: d.seo?.title, description: d.seo?.description, h1: d.hero?.title, intro: d.hero?.description, extra })
}
const home = ar('home')
pages.push({
  route: '/',
  title: `${NAME} | لحظات نفسية — استشارات وصحة نفسية`,
  description: 'منصة عربية تجمعك بأخصائيين نفسيين لتقديم استشارات ودعم نفسي إنساني، مع مقالات موثوقة تساعدك على فهم نفسك.',
  h1: home.hero?.title, intro: home.hero?.description, extra: articleLinks,
})
fromNs('/about', 'about')
fromNs('/services', 'services', `<p><a href="/book-consultation">احجز جلستك</a></p>`)
fromNs('/specialists', 'specialists')
fromNs('/resources', 'resources', articleLinks)
fromNs('/faq', 'faq', faqHtml)
fromNs('/contact', 'contact')
fromNs('/book-consultation', 'booking')
pages.push({ route: '/editorial-policy', title: `سياسة المحتوى والمراجعة | ${NAME}`, description: 'كيف نكتب مقالاتنا النفسية ونراجعها، ومصادرها، وحدود ما تقدمه.', h1: 'سياسة المحتوى والمراجعة', intro: 'نوضح هنا كيف نُعدّ المحتوى النفسي ونراجعه وما حدود استخدامه.', extra: '' })
pages.push({ route: '/privacy-policy', title: `سياسة الخصوصية | ${NAME}`, description: 'كيف نجمع بياناتك ونستخدمها ونحميها عند استخدام منصة لحظات نفسية.', h1: 'سياسة الخصوصية', intro: 'نلتزم بحماية خصوصيتك. توضح هذه السياسة ما نجمعه من بيانات وكيف نستخدمه.', extra: '' })
pages.push({ route: '/terms-and-conditions', title: `شروط الاستخدام | ${NAME}`, description: 'الشروط التي تحكم استخدام موقع لحظات نفسية وخدماته.', h1: 'شروط الاستخدام', intro: 'باستخدامك الموقع فإنك توافق على الشروط التالية.', extra: '' })

function render(p) {
  const url = `${SITE}${p.route === '/' ? '/' : p.route}`
  const title = p.title
  const head = [
    `<meta name="description" content="${esc(p.description)}" data-rh="true" />`,
    `<link rel="canonical" href="${esc(url)}" data-rh="true" />`,
    `<meta name="robots" content="index,follow,max-image-preview:large" data-rh="true" />`,
    `<meta property="og:type" content="website" data-rh="true" />`,
    `<meta property="og:title" content="${esc(title)}" data-rh="true" />`,
    `<meta property="og:description" content="${esc(p.description)}" data-rh="true" />`,
    `<meta property="og:url" content="${esc(url)}" data-rh="true" />`,
    `<meta property="og:image" content="${esc(SITE + siteConfig.seo.image)}" data-rh="true" />`,
    `<meta property="og:locale" content="ar_EG" data-rh="true" />`,
    `<meta property="og:site_name" content="${esc(NAME)}" data-rh="true" />`,
    `<meta name="twitter:card" content="summary_large_image" data-rh="true" />`,
  ].join('\n    ')
  const nav = `<nav aria-label="روابط الموقع"><ul>${NAV.map(([h, l]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul></nav>`
  const body = `<main style="max-width:46rem;margin:0 auto;padding:6rem 1rem 2rem;font-family:system-ui,sans-serif;line-height:1.9">
      <h1>${esc(p.h1)}</h1>
      <p>${esc(p.intro)}</p>
      ${p.extra || ''}
      ${nav}
    </main>`
  return template
    .replace(/<html[^>]*>/i, '<html lang="ar" dir="rtl">')
    .replace(/<title>[\s\S]*?<\/title>/i, `<title data-rh="true">${esc(title)}</title>`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`)
}

for (const p of pages) {
  const out = p.route === '/' ? path.join(DIST, 'index.html') : path.join(DIST, p.route, 'index.html')
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, render(p))
}
console.log(`[seo] prerendered ${pages.length} static page(s)`)

// Real 404 page (Vercel serves dist/404.html with status 404 for paths that match no file/rewrite)
const notFound = template
  .replace(/<html[^>]*>/i, '<html lang="ar" dir="rtl">')
  .replace(/<title>[\s\S]*?<\/title>/i, `<title>الصفحة غير موجودة | ${esc(NAME)}</title>`)
  .replace('</head>', `    <meta name="robots" content="noindex,follow" />\n  </head>`)
  .replace('<div id="root"></div>', `<div id="root"><main style="max-width:36rem;margin:0 auto;padding:8rem 1rem;text-align:center;font-family:system-ui,sans-serif"><h1>404</h1><p>الصفحة التي تبحث عنها غير موجودة.</p><p><a href="/">العودة إلى الرئيسية</a></p></main></div>`)
fs.writeFileSync(path.join(DIST, '404.html'), notFound)
console.log('[seo] 404.html written')
