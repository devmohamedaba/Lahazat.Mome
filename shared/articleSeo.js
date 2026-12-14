// shared/articleSeo.js
// Pure JavaScript (no Node-only imports) so it runs in the browser (ArticleDetail) AND in the build
// (scripts/prerender-articles.mjs). One implementation = the prerendered HTML and the live page never disagree.

export const DISCLAIMER_AR =
  'هذا المقال للتوعية العامة فقط، ولا يُغني عن تقييم أو تشخيص أو علاج من مختص نفسي مؤهل. إذا كنت في خطر فوري أو تفكر في إيذاء نفسك، فتواصل مع خدمات الطوارئ في بلدك أو مع شخص تثق به الآن.'

export const EDITORIAL_POLICY_PATH = '/editorial-policy'

/** Adds id="s1", id="s2"… to every <h2> (so the table of contents and deep links work) and returns the list. */
export function addHeadingIds(html) {
  const toc = []
  let n = 0
  const out = String(html || '').replace(/<h2>([\s\S]*?)<\/h2>/g, (match, inner) => {
    n += 1
    const id = `s${n}`
    toc.push({ id, text: inner.replace(/<[^>]+>/g, '').trim() })
    return `<h2 id="${id}">${inner}</h2>`
  })
  return { html: out, toc }
}

/**
 * JSON-LD graph for an article page.
 * - Organization (publisher) with a stable @id
 * - Article (+ MedicalWebPage ONLY when a reviewer name and review date exist — never claimed otherwise)
 * - FAQPage when the article has visible FAQ entries
 * - BreadcrumbList
 */
export function buildArticleGraph({ article = {}, url, site, orgName, title, description, image, lang = 'ar', homeLabel = 'الرئيسية', listLabel = 'المقالات' }) {
  const orgId = `${site}/#organization`
  const reviewed = Boolean(article.reviewed_by && article.reviewed_at)
  const faq = Array.isArray(article.faq) ? article.faq : []
  const sources = Array.isArray(article.sources) ? article.sources : []
  const keywords = [article.keyword, ...(article.related_keywords || [])].filter(Boolean)

  const graph = [
    { '@type': 'Organization', '@id': orgId, name: orgName, url: site, logo: `${site}/logo.png` },
    {
      '@type': reviewed ? ['MedicalWebPage', 'Article'] : 'Article',
      '@id': `${url}#article`,
      headline: title,
      description,
      image: [image],
      inLanguage: lang,
      url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      author: { '@type': 'Organization', name: article.author || orgName, url: site },
      publisher: { '@id': orgId },
      datePublished: article.published_at || undefined,
      dateModified: article.updated_at || article.published_at || undefined,
      articleSection: article.category_ar || article.category || undefined,
      keywords: keywords.length ? keywords.join('، ') : undefined,
      isAccessibleForFree: true,
      reviewedBy: reviewed ? { '@type': /^فريق|team/i.test(article.reviewed_by) ? 'Organization' : 'Person', name: article.reviewed_by } : undefined,
      lastReviewed: reviewed ? article.reviewed_at : undefined,
      citation: sources.length ? sources.map((s) => ({ '@type': 'CreativeWork', name: s.title, url: s.url })) : undefined,
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: homeLabel, item: `${site}/` },
        { '@type': 'ListItem', position: 2, name: listLabel, item: `${site}/resources` },
        { '@type': 'ListItem', position: 3, name: title, item: url },
      ],
    },
  ]

  if (faq.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    })
  }

  return { '@context': 'https://schema.org', '@graph': graph }
}
