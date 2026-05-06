// S4 adapter — Wikimedia Commons image lookup with sessionStorage caching.
// Client-side only; do not call server-side (uses sessionStorage).

const CACHE_PREFIX = 's4:img:'
const CACHE_NULL = '__null__'
const USABLE_EXT = /\.(jpe?g|png|webp)$/i

export interface ImageResult {
  url: string | null
  fromCache: boolean
}

export async function fetchEntryImage(searchTerm: string): Promise<ImageResult> {
  const cacheKey = CACHE_PREFIX + searchTerm
  const stored = sessionStorage.getItem(cacheKey)
  if (stored !== null) {
    return { url: stored === CACHE_NULL ? null : stored, fromCache: true }
  }

  const endpoint =
    'https://commons.wikimedia.org/w/api.php' +
    '?action=query' +
    '&generator=search' +
    '&gsrsearch=' + encodeURIComponent(searchTerm) +
    '&gsrnamespace=6' +
    '&gsrlimit=20' +
    '&prop=imageinfo' +
    '&iiprop=url' +
    '&iiurlwidth=480' +
    '&format=json' +
    '&origin=*'

  try {
    const resp = await fetch(endpoint)
    if (!resp.ok) {
      sessionStorage.setItem(cacheKey, CACHE_NULL)
      return { url: null, fromCache: false }
    }

    const data = await resp.json()
    const pages = data?.query?.pages
    if (!pages) {
      sessionStorage.setItem(cacheKey, CACHE_NULL)
      return { url: null, fromCache: false }
    }

    // Sort by search-result index so first result wins, not arbitrary object key order
    const sorted = (Object.values(pages) as Array<{ index?: number; imageinfo?: Array<{ url: string; thumburl?: string }> }>)
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))

    for (const page of sorted) {
      const info = page?.imageinfo?.[0]
      const url = info?.url
      // Validate source URL — exclude PDFs/SVGs; thumburl for those ends in .pdf.jpg
      if (url && USABLE_EXT.test(url.split('?')[0])) {
        const displayUrl = info.thumburl ?? url
        sessionStorage.setItem(cacheKey, displayUrl)
        return { url: displayUrl, fromCache: false }
      }
    }

    sessionStorage.setItem(cacheKey, CACHE_NULL)
    return { url: null, fromCache: false }
  } catch {
    return { url: null, fromCache: false }
  }
}
