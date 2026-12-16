import { useEffect } from "react"

export interface BreadcrumbItem {
  name: string
  url: string
}

export interface SEOProps {
  title?: string
  description?: string
  canonical?: string
  robots?: string
  keywords?: string
  ogType?: "website" | "article" | "course"
  ogImage?: string
  ogTitle?: string
  ogDescription?: string
  twitterCard?: "summary" | "summary_large_image"
  breadcrumbs?: BreadcrumbItem[]
  jsonLd?: Record<string, any> | Record<string, any>[]
  schema?: Record<string, any> | Record<string, any>[]
}

export const SITE_ORIGIN = "https://skiltrix.ascentracoresolutions.com"
export const DEFAULT_OG_IMAGE = "https://cdn.ascentracoresolutions.com/skiltrix_logo.png"
export const DEFAULT_TITLE = "Learn Java, Python, SQL & Django Online | SkilTrix"
export const DEFAULT_DESCRIPTION =
  "Learn programming with free tutorials, interactive coding practice, online compilers, SQL exercises, and practical developer courses on SkilTrix."

function updateOrCreateMeta(
  attrName: "name" | "property",
  attrValue: string,
  content: string
) {
  let element = document.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`
  )
  if (!element) {
    element = document.createElement("meta")
    element.setAttribute(attrName, attrValue)
    document.head.appendChild(element)
  }
  element.setAttribute("content", content)
}

function updateOrCreateCanonical(canonicalUrl: string) {
  let element = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!element) {
    element = document.createElement("link")
    element.setAttribute("rel", "canonical")
    document.head.appendChild(element)
  }
  element.setAttribute("href", canonicalUrl)
}

function updateOrCreateJsonLd(id: string, data: Record<string, any> | Record<string, any>[] | null) {
  let element = document.getElementById(id) as HTMLScriptElement | null
  if (!data) {
    if (element) {
      element.remove()
    }
    return
  }

  if (!element) {
    element = document.createElement("script")
    element.id = id
    element.type = "application/ld+json"
    document.head.appendChild(element)
  }

  element.textContent = JSON.stringify(data)
}

export default function SEO({
  title,
  description = DEFAULT_DESCRIPTION,
  canonical,
  robots = "index, follow",
  keywords,
  ogType = "website",
  ogImage = DEFAULT_OG_IMAGE,
  ogTitle,
  ogDescription,
  twitterCard = "summary_large_image",
  breadcrumbs,
  jsonLd,
  schema,
}: SEOProps) {
  useEffect(() => {
    // 1. Document Title
    const finalTitle = title ? (title.includes("SkilTrix") ? title : `${title} | SkilTrix`) : DEFAULT_TITLE
    document.title = finalTitle

    // 2. Meta description & robots
    updateOrCreateMeta("name", "description", description)
    updateOrCreateMeta("name", "robots", robots)

    if (keywords) {
      updateOrCreateMeta("name", "keywords", keywords)
    }

    // 3. Canonical Link
    const currentPath = window.location.pathname
    const defaultCanonical = `${SITE_ORIGIN}${currentPath === "/" ? "/" : currentPath.replace(/\/+$/, "")}`
    const finalCanonical = canonical || defaultCanonical
    updateOrCreateCanonical(finalCanonical)

    // 4. Open Graph metadata
    const finalOgTitle = ogTitle || finalTitle
    const finalOgDesc = ogDescription || description
    updateOrCreateMeta("property", "og:type", ogType)
    updateOrCreateMeta("property", "og:site_name", "SkilTrix")
    updateOrCreateMeta("property", "og:title", finalOgTitle)
    updateOrCreateMeta("property", "og:description", finalOgDesc)
    updateOrCreateMeta("property", "og:url", finalCanonical)
    updateOrCreateMeta("property", "og:image", ogImage.startsWith("http") ? ogImage : `${SITE_ORIGIN}${ogImage}`)

    // 5. Twitter Card metadata
    updateOrCreateMeta("name", "twitter:card", twitterCard)
    updateOrCreateMeta("name", "twitter:title", finalOgTitle)
    updateOrCreateMeta("name", "twitter:description", finalOgDesc)
    updateOrCreateMeta("name", "twitter:image", ogImage.startsWith("http") ? ogImage : `${SITE_ORIGIN}${ogImage}`)

    // 6. BreadcrumbList Structured Data if provided
    let routeSchemas: Record<string, any>[] = []
    if (breadcrumbs && breadcrumbs.length > 0) {
      routeSchemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((crumb, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          name: crumb.name,
          item: crumb.url.startsWith("http") ? crumb.url : `${SITE_ORIGIN}${crumb.url}`,
        })),
      })
    }

    // 7. Custom JSON-LD if provided
    const customSchema = jsonLd || schema
    if (customSchema) {
      if (Array.isArray(customSchema)) {
        routeSchemas.push(...customSchema)
      } else {
        routeSchemas.push(customSchema)
      }
    }

    if (routeSchemas.length > 0) {
      updateOrCreateJsonLd("route-json-ld", routeSchemas.length === 1 ? routeSchemas[0] : routeSchemas)
    } else {
      updateOrCreateJsonLd("route-json-ld", null)
    }
  }, [
    title,
    description,
    canonical,
    robots,
    keywords,
    ogType,
    ogImage,
    ogTitle,
    ogDescription,
    twitterCard,
    breadcrumbs,
    jsonLd,
    schema,
  ])

  return null
}
