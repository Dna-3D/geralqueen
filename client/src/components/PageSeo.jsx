import { useEffect } from 'react'

const SCHOOL_NAME = 'Geralqueen International School'
const SCHOOL_DESCRIPTION = 'Geralqueen International School in Mgbirichi, Imo State nurtures confident learners through purposeful education, a caring community, and a secure family portal.'
const SCHOOL_ADDRESS = 'Along Port Harcourt Road, Summarecon Bus Stop, Mgbirichi, Ohaji'
const SCHOOL_PHONE = '+2347063167125'
const CREST_PATH = '/geralqueen-crest.png'

function updateMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.append(element)
  }
  element.setAttribute('content', content)
}

function updateCanonical(href) {
  let element = document.head.querySelector('link[rel="canonical"]')
  if (!element) {
    element = document.createElement('link')
    element.rel = 'canonical'
    document.head.append(element)
  }
  element.href = href
}

export default function PageSeo({ title, description, noIndex = false, schoolSchema = false }) {
  useEffect(() => {
    const pageTitle = `${title} | ${SCHOOL_NAME}`
    const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '')
    const canonicalUrl = `${siteUrl}${window.location.pathname}`
    const imageUrl = `${siteUrl}${CREST_PATH}`

    document.title = pageTitle
    updateMeta('name', 'description', description)
    updateMeta('name', 'robots', noIndex ? 'noindex,follow' : 'index,follow')
    updateMeta('name', 'googlebot', noIndex ? 'noindex,follow' : 'index,follow')
    updateMeta('property', 'og:title', pageTitle)
    updateMeta('property', 'og:description', description)
    updateMeta('property', 'og:type', 'website')
    updateMeta('property', 'og:site_name', SCHOOL_NAME)
    updateMeta('property', 'og:locale', 'en_NG')
    updateMeta('property', 'og:url', canonicalUrl)
    updateMeta('property', 'og:image', imageUrl)
    updateMeta('property', 'og:image:alt', `${SCHOOL_NAME} crest`)
    updateMeta('name', 'twitter:card', 'summary_large_image')
    updateMeta('name', 'twitter:title', pageTitle)
    updateMeta('name', 'twitter:description', description)
    updateMeta('name', 'twitter:image', imageUrl)
    updateCanonical(canonicalUrl)

    let schema = document.getElementById('school-structured-data')
    if (schoolSchema) {
      if (!schema) {
        schema = document.createElement('script')
        schema.id = 'school-structured-data'
        schema.type = 'application/ld+json'
        document.head.append(schema)
      }
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'EducationalOrganization',
        '@id': `${siteUrl}/#school`,
        name: SCHOOL_NAME,
        description: SCHOOL_DESCRIPTION,
        url: siteUrl,
        logo: imageUrl,
        image: imageUrl,
        telephone: SCHOOL_PHONE,
        slogan: 'From cradle to crown',
        address: {
          '@type': 'PostalAddress',
          streetAddress: SCHOOL_ADDRESS,
          addressRegion: 'Imo State',
          addressCountry: 'NG',
        },
      })
    } else {
      schema?.remove()
    }
  }, [description, noIndex, schoolSchema, title])

  return null
}
