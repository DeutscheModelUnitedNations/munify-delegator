# Search engines (SEO)

Only a handful of pages are meant for search engines: the home page, the conference selector, the
manual and each public conference's overview and seat overview. Everything else needs a session,
carries a token in its path or is an API, and is kept out of the index.

## Pieces

| Where                                                 | What                                                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `src/api/services/seo/indexing.ts`                    | `isIndexablePath` (which route paths may be indexed), `robotsTxt`                                      |
| `robotsHandle` in `src/hooks.server.ts`               | `X-Robots-Tag: noindex, nofollow` on every response for a path that is not indexable                   |
| `src/routes/robots.txt/+server.ts`                    | `/robots.txt`: keeps crawlers away from APIs, sign-in and token links, names the sitemap               |
| `src/routes/sitemap.xml/+server.ts`, `.../sitemap.ts` | `/sitemap.xml`: the indexable pages per locale with `hreflang` alternates                              |
| `#lib/components/Seo.svelte`                          | Head of an indexable page: title, description, canonical, `hreflang`, Open Graph/Twitter, JSON-LD      |
| `#lib/seo/seo.ts`                                     | `pageTitle`, `localeLinks`, `jsonLdScript`, schema.org builders (`WebSite`, `Organization`, `Event`)   |
| `#lib/seo/conferenceSeo.ts`                           | A conference's meta description; `isIndexableConference`                                               |
| `dashboard/[conferenceId]/ConferenceSeo.svelte`       | The public conference page's head: title, description, `Event` with an `Offer` while registration runs |
| `src/api/services/oidc/routeAccess.ts`                | Which paths need a session (`isAuthenticatedPath`, `isPublicRoute`), shared by OIDC and indexing       |

## Rules

- **Titles** are `<page> – MUNify DELEGATOR` (`pageTitle`), the product name as the brand writes
  it. Pages behind a login set only a `<title>` through `pageTitle`; indexable pages use `Seo`.
- **Indexable means public to anyone.** A conference page is indexed only in the states anonymous
  readers may read it (`publicConference`: registration and preparation); in any other state the
  page says `noindex`, and the sitemap leaves it out. A new public page goes into
  `isIndexablePath`, the sitemap and gets a `Seo` head.
- **Locales**: German has no prefix, English lives under `/en/`. Every indexable page names both as
  `hreflang` alternates and German as `x-default`. A manual page missing in English is served in
  German there; it names the German page as canonical and offers no alternates (a copy), and the
  sitemap lists it only in German.
- **robots.txt does not keep pages out of the index** (a blocked URL linked elsewhere can still be
  listed), the `noindex` header does. robots.txt only saves crawling where the path alone shows the
  page is private; conference subpages cannot be told from a conference id by prefix and rely on
  the header.
- **The share image** is the brand's social card from `BrandHead` (root layout); `Seo` adds only
  texts, so pages never send two `og:image`.
- **Structured data** goes through `jsonLdScript`, which escapes `<` so no stored text (a
  conference title) can end the script element.
