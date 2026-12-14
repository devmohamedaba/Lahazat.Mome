// src/pages/ArticleDetail.jsx
import {useMemo} from 'react'
import {useParams, Link, useNavigate} from 'react-router-dom'
import {Helmet} from 'react-helmet-async'
import {useTranslation} from 'react-i18next'
import DOMPurify from 'dompurify'
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  UserRound,
  CalendarDays,
  ShieldCheck,
  ListOrdered,
} from 'lucide-react'

import Container from '../components/ui/Container'
import Section from '../components/ui/Section'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import LoadingScreen from '../components/common/LoadingScreen'

import ROUTES from '../constants/routes'
import articlesRegistry from '../data/articlesRegistry'
import siteConfig from '../config/siteConfig'
import useArticleCards from '../hooks/useArticleCards'
import {
  addHeadingIds,
  buildArticleGraph,
  DISCLAIMER_AR,
  EDITORIAL_POLICY_PATH,
} from '../../shared/articleSeo.js'

import '../styles/article-content.css'

const DEFAULT_IMAGE = '/images/seo-cover.jpg'

const absoluteUrl = (url) =>
  /^https?:\/\//.test(url || '')
    ? url
    : `${siteConfig.company.website}${url || DEFAULT_IMAGE}`

export default function ArticleDetail() {
  const {slug} = useParams()
  const {t, i18n} = useTranslation('resources')
  const {cards, cms, loading, isAr} = useArticleCards()
  const navigate = useNavigate()

  const cmsEntry = cms.find((item) => item.slug === slug)
  const legacyEntry = articlesRegistry.find((item) => item.slug === slug)

  const pick = (field) =>
    cmsEntry
      ? isAr
        ? cmsEntry[`${field}_ar`] || cmsEntry[`${field}_en`] || ''
        : cmsEntry[`${field}_en`] || cmsEntry[`${field}_ar`] || ''
      : ''

  // Clean HTML coming from the CMS. The server already sanitizes it; this is a second layer.
  // Headings get ids here so the table of contents and #section links work.
  const cmsParsed = useMemo(
    () =>
      cmsEntry
        ? addHeadingIds(DOMPurify.sanitize(pick('content')))
        : {html: '', toc: []},
    [cmsEntry, isAr],
  )
  const cmsHtml = cmsParsed.html

  // Internal links inside the article body navigate without a full page reload.
  const handleArticleClick = (event) => {
    const link = event.target.closest && event.target.closest('a')
    const href = link && link.getAttribute('href')
    if (!href || !/^\/(?!\/)/.test(href)) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    navigate(href)
  }

  if (!cmsEntry && !legacyEntry) {
    // Wait for /articles.json before deciding the article does not exist.
    if (loading) return <LoadingScreen />

    return (
      <>
        <Helmet>
          <title>{t('article.notFound')}</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>

        <Section className="pt-32 md:pt-40">
          <Container>
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="text-3xl font-bold text-content">
                {t('article.notFound')}
              </h1>

              <div className="mt-8">
                <Link to={ROUTES.RESOURCES}>
                  <Button>
                    <ArrowLeft size={18} className="me-2" />
                    {t('article.back')}
                  </Button>
                </Link>
              </div>
            </div>
          </Container>
        </Section>
      </>
    )
  }

  // ----- Normalize both sources into one view model -----
  let view

  if (cmsEntry) {
    const card = cards.find((item) => item.slug === slug)
    const title = pick('title')
    const excerpt = pick('excerpt')

    view = {
      title,
      seoTitle: pick('seo_title') || title,
      excerpt,
      seoDescription: pick('seo_description') || excerpt,
      author: cmsEntry.author,
      category: pick('category'),
      readTime: card ? card.readTime : '',
      date: cmsEntry.published_at
        ? new Date(cmsEntry.published_at).toLocaleDateString(
            isAr ? 'ar-EG' : 'en-US',
            {year: 'numeric', month: 'long', day: 'numeric'},
          )
        : '',
      image: cmsEntry.image,
      imageAlt: pick('image_alt') || title,
      publishedAt: cmsEntry.published_at,
      modifiedAt: cmsEntry.updated_at || cmsEntry.published_at,
      html: cmsHtml,
      toc: cmsParsed.toc,
      raw: cmsEntry,
      blocks: null,
    }
  } else {
    const key = legacyEntry.translationKey
    const title = t(`articles.${key}.title`)
    const excerpt = t(`articles.${key}.excerpt`)

    view = {
      title,
      seoTitle: title,
      excerpt,
      seoDescription: excerpt,
      author: t(`articles.${key}.author`),
      category: t(`articles.${key}.category`),
      readTime: t(`articles.${key}.readTime`),
      date: t(`articles.${key}.date`),
      image: legacyEntry.image,
      imageAlt: title,
      publishedAt: legacyEntry.publishedAt,
      modifiedAt: legacyEntry.publishedAt,
      html: '',
      toc: [],
      raw: {},
      blocks: t(`articles.${key}.content`, {returnObjects: true}),
    }
  }

  const canonicalUrl = `${siteConfig.company.website}/resources/${slug}`
  const imageUrl = absoluteUrl(view.image)
  const locale = i18n.language === 'ar' ? 'ar_EG' : 'en_US'
  const preferred = (view.raw.related || [])
    .map((relatedSlug) => cards.find((item) => item.slug === relatedSlug))
    .filter(Boolean)
  // Articles that carry their own "related articles" list inside the body don't need the card section twice.
  const relatedArticles = preferred.length
    ? []
    : cards.filter((item) => item.slug !== slug).slice(0, 2)
  const reviewedBy = view.raw.reviewed_by
  const sources = Array.isArray(view.raw.sources) ? view.raw.sources : []

  return (
    <>
      <Helmet>
        <title>{`${view.seoTitle} | ${siteConfig.company.name}`}</title>
        <meta name="description" content={view.seoDescription} />
        <link rel="canonical" href={canonicalUrl} />
        <meta
          name="robots"
          content="index,follow,max-image-preview:large"
        />

        {/* Open Graph */}
        <meta property="og:type" content="article" />
        <meta property="og:title" content={view.seoTitle} />
        <meta property="og:description" content={view.seoDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={imageUrl} />
        <meta property="og:locale" content={locale} />
        <meta property="og:site_name" content={siteConfig.company.name} />
        <meta property="article:published_time" content={view.publishedAt} />
        <meta property="article:modified_time" content={view.modifiedAt} />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={view.seoTitle} />
        <meta name="twitter:description" content={view.seoDescription} />
        <meta name="twitter:image" content={imageUrl} />

        {/* JSON-LD Structured Data */}
        <script type="application/ld+json">
          {JSON.stringify(
            buildArticleGraph({
              article: {
                ...view.raw,
                author: view.author,
                category: view.category,
                published_at: view.publishedAt,
                updated_at: view.modifiedAt,
              },
              url: canonicalUrl,
              site: siteConfig.company.website,
              orgName: siteConfig.company.name,
              title: view.title,
              description: view.seoDescription,
              image: imageUrl,
              lang: isAr ? 'ar' : 'en',
              homeLabel: isAr ? 'الرئيسية' : 'Home',
              listLabel: isAr ? 'المقالات' : 'Articles',
            }),
          )}
        </script>
      </Helmet>

      <Section className="bg-gradient-to-b from-primary/5 to-surface pb-16 pt-32">
        <Container>
          <div className="mx-auto max-w-3xl">
            <Link
              to={ROUTES.RESOURCES}
              className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              <ArrowLeft size={16} />
              {t('article.back')}
            </Link>

            {view.category && (
              <span className="mt-6 inline-flex w-fit rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                {view.category}
              </span>
            )}

            <h1 className="mt-5 text-3xl font-bold leading-tight text-content md:text-4xl">
              {view.title}
            </h1>

            <div className="mt-6 flex flex-wrap gap-5 text-sm text-content-muted">
              <div className="flex items-center gap-2">
                <UserRound size={16} className="text-primary" />
                <span>{view.author}</span>
              </div>

              <div className="flex items-center gap-2">
                <CalendarDays size={16} className="text-primary" />
                <time dateTime={view.publishedAt}>{view.date}</time>
              </div>

              <div className="flex items-center gap-2">
                <Clock3 size={16} className="text-primary" />
                <span>{view.readTime}</span>
              </div>

              {reviewedBy && (
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-primary" />
                  <span>
                    {isAr ? 'راجعه: ' : 'Reviewed by: '}
                    {reviewedBy}
                  </span>
                </div>
              )}
            </div>
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <div className="mx-auto max-w-3xl">
            {view.image && (
              <div className="overflow-hidden rounded-3xl bg-primary/10">
                <img
                  src={view.image}
                  alt={view.imageAlt}
                  width="1200"
                  height="630"
                  fetchpriority="high"
                  className="h-72 w-full object-cover md:h-96"
                />
              </div>
            )}

            {view.toc.length >= 3 && (
              <nav
                aria-label={isAr ? 'محتويات المقال' : 'Table of contents'}
                className="mt-8 rounded-2xl border border-border bg-surface-alt p-5"
              >
                <p className="flex items-center gap-2 font-bold text-content">
                  <ListOrdered size={18} className="text-primary" />
                  {isAr ? 'محتويات المقال' : 'In this article'}
                </p>
                <ol className="mt-3 list-decimal space-y-1 ps-6 text-sm text-content-muted">
                  {view.toc.map((item) => (
                    <li key={item.id}>
                      <a href={`#${item.id}`} className="hover:text-primary hover:underline">
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {view.html ? (
              <article
                className="article-content mt-8"
                onClick={handleArticleClick}
                dangerouslySetInnerHTML={{__html: view.html}}
              />
            ) : (
              <article className="mt-8">
                {Array.isArray(view.blocks) &&
                  view.blocks.map((block, index) => {
                    if (block.type === 'heading') {
                      return (
                        <h2
                          key={index}
                          className="mt-8 text-2xl font-bold text-content"
                        >
                          {block.value}
                        </h2>
                      )
                    }

                    if (block.type === 'list') {
                      return (
                        <ul
                          key={index}
                          className="mt-4 list-disc space-y-2 ps-6 text-content-muted"
                        >
                          {block.items.map((listItem, itemIndex) => (
                            <li key={itemIndex}>{listItem}</li>
                          ))}
                        </ul>
                      )
                    }

                    return (
                      <p
                        key={index}
                        className="mt-4 leading-8 text-content-muted"
                      >
                        {block.value}
                      </p>
                    )
                  })}
              </article>
            )}

            {cmsEntry && (
              <aside className="mt-10 rounded-2xl border border-border bg-surface-alt p-5 text-sm leading-7 text-content-muted">
                <p>
                  <strong className="text-content">{isAr ? 'تنبيه: ' : 'Notice: '}</strong>
                  {DISCLAIMER_AR}{' '}
                  <Link to={EDITORIAL_POLICY_PATH} className="text-primary underline">
                    {isAr ? 'سياسة المحتوى والمراجعة' : 'Editorial policy'}
                  </Link>
                </p>
              </aside>
            )}

            {sources.length > 0 && (
              <section className="mt-8">
                <h2 className="text-lg font-bold text-content">
                  {isAr ? 'مصادر للاستزادة' : 'Further reading'}
                </h2>
                <ul className="mt-3 list-disc space-y-1 ps-6 text-sm text-content-muted">
                  {sources.map((source) => (
                    <li key={source.url}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline"
                      >
                        {source.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </Container>
      </Section>

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <Section className="bg-secondary-50 dark:bg-secondary-500/10">
          <Container>
            <div className="mx-auto max-w-3xl">
              <h2 className="text-2xl font-bold text-content">
                {t('related.title')}
              </h2>

              <p className="mt-2 text-content-muted">
                {t('related.description')}
              </p>

              <div className="mt-8 grid gap-6 md:grid-cols-2">
                {relatedArticles.map((related) => (
                  <Card key={related.slug} className="p-6">
                    <h3 className="text-lg font-semibold text-content">
                      {related.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-content-muted">
                      {related.excerpt}
                    </p>

                    <Link
                      to={`/resources/${related.slug}`}
                      className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
                    >
                      {t('readMore')}
                      <ArrowRight size={16} />
                    </Link>
                  </Card>
                ))}
              </div>
            </div>
          </Container>
        </Section>
      )}
    </>
  )
}
