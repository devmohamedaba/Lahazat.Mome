// src/pages/legal/LegalPage.jsx
// Shared layout for the legal / policy pages (privacy, terms). Content is passed in as sections.
import {Link} from 'react-router-dom'
import {Helmet} from 'react-helmet-async'

import Container from '../../components/ui/Container'
import Section from '../../components/ui/Section'
import Button from '../../components/ui/Button'

import ROUTES from '../../constants/routes'
import siteConfig from '../../config/siteConfig'

import '../../styles/article-content.css'

export default function LegalPage({title, description, path, updated, children}) {
  const url = `${siteConfig.company.website}${path}`

  return (
    <>
      <Helmet>
        <title>{`${title} | ${siteConfig.company.name}`}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={url} />
        <meta name="robots" content="index,follow" />
      </Helmet>

      <Section className="bg-gradient-to-b from-primary/5 to-surface pb-12 pt-32">
        <Container>
          <div className="mx-auto max-w-3xl">
            <h1 className="text-3xl font-bold text-content md:text-4xl">{title}</h1>
            <p className="mt-4 leading-8 text-content-muted">{description}</p>
            {updated && (
              <p className="mt-3 text-sm text-content-muted">آخر تحديث: {updated}</p>
            )}
          </div>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <div className="article-content mx-auto max-w-3xl">{children}</div>

          <div className="mx-auto mt-10 flex max-w-3xl flex-wrap gap-4">
            <Link to={ROUTES.CONTACT}>
              <Button variant="outline">تواصل معنا</Button>
            </Link>
          </div>
        </Container>
      </Section>
    </>
  )
}
