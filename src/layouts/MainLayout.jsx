// src/layouts/MainLayout.jsx

import {Helmet} from 'react-helmet-async'
import {Outlet, useLocation} from 'react-router-dom'
import siteConfig from '../config/siteConfig'
import useDirection from '../hooks/useDirection'

import Header from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import ScrollToTop from './ScrollToTop'

const INDEXABLE = [
  '/',
  '/about',
  '/services',
  '/specialists',
  '/resources',
  '/faq',
  '/contact',
  '/book-consultation',
  '/editorial-policy',
  '/privacy-policy',
  '/terms-and-conditions',
]

export default function MainLayout() {
  useDirection()
  const {pathname} = useLocation()
  const path = pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname
  const site = siteConfig.company.website.replace(/\/$/, '')
  const known = INDEXABLE.includes(path) || /^\/resources\/[^/]+$/.test(path)

  return (
    <>
      {known ? (
        <Helmet>
          <link rel="canonical" href={`${site}${path === '/' ? '/' : path}`} />
        </Helmet>
      ) : (
        <Helmet>
          <meta name="robots" content="noindex,follow" />
        </Helmet>
      )}
      <ScrollToTop />

      <a
        href="#main-content"
        className="
          sr-only
          focus:not-sr-only
          focus:fixed
          focus:top-4
          focus:left-4
          focus:z-[9999]
          rounded-lg
          bg-primary
          px-4
          py-2
          text-white
          shadow-lg
        "
      >
        Skip to main content
      </a>

      <Header />

      <main id="main-content">
        <Outlet />
      </main>

      <Footer />
    </>
  )
}
