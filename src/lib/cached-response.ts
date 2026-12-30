/**
 * Edge-caches expensive generated endpoints (sitemap.xml, llms dumps) in the
 * Cloudflare Cache API. Worker responses are not CDN-cached on their own —
 * `cache-control` alone only instructs downstream clients, so every crawler
 * hit re-ran three full-table D1 queries and rebuilt ~800KB of XML. Data
 * changes rarely, so a 24h edge cache is fine and each hit skips every query.
 * New data appears on purge or after the TTL; query strings don't bust the
 * key, so crawlers can't force origin work either.
 */
interface CacheLike {
  match: (key: Request) => Promise<Response | undefined>
  put: (key: Request, response: Response) => Promise<void>
}

export async function cachedResponse(
  request: Request,
  build: () => Promise<Response>,
  ttlSeconds = 86400,
): Promise<Response> {
  // `caches.default` is a Workers runtime global; it's absent from the
  // local DOM lib types, hence the narrow structural cast.
  const cache = (globalThis as unknown as { caches: { default: CacheLike } })
    .caches.default
  const url = new URL(request.url)
  const cacheKey = new Request(url.origin + url.pathname, { method: 'GET' })
  const hit = await cache.match(cacheKey)
  if (hit) return hit

  const fresh = await build()
  const response = new Response(fresh.body, fresh)
  response.headers.set('cache-control', `public, max-age=${ttlSeconds}`)
  await cache.put(cacheKey, response.clone())
  return response
}
