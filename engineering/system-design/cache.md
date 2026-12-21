# A popular key expires and the origin floods

**Evidence.** [Cloudflare’s analysis](https://blog.cloudflare.com/sometimes-i-cache/) demonstrates why moving refresh earlier can simply move the stampede. Its probabilistic alternative spreads refresh attempts without a lock. [Cloudflare CDN cache locks](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/) collapse concurrent misses for the same asset at one location.

## Choose the coordination boundary

| Situation | First choice | Limit |
|---|---|---|
| Public versioned assets | Immutable URLs, long freshness, CDN cache lock | Different keys or locations can still fetch independently. |
| Public catalog with a freshness allowance | CDN through fetch, explicit shared TTL and bounded [stale-while-revalidate](https://developers.cloudflare.com/cache/concepts/cache-control/) where supported | Validate actual cache eligibility, rules, response headers and age. Revalidate inventory and price at checkout. |
| Custom Worker response | [Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/) with explicit stored freshness and hard expiry if needed | cache.match and cache.put do not implement stale-while-revalidate or stale-if-error. [Cache API is local and lacks Tiered Cache](https://developers.cloudflare.com/workers/reference/how-the-cache-works/). |
| One expensive computation | Keyed in-flight promise for overlapping local requests, or a per-key coordinator for cross-instance exclusion | Isolates can restart. A global coordinator adds a round trip and may become the bottleneck. Never share a consumed response stream. |
| Personalized or sensitive data | Bypass shared response caching. Authorize each request. | Avoid stale grants, private messages, call recordings, carts and payment decisions. |

## Build the key before tuning TTL

Allowlist public routes and safe methods. Include environment, host, normalized path, meaningful query, locale, currency, representation and content generation. Ensure origin and cache interpret those dimensions identically. Bypass unknown variations, credentials, session cookies, private responses and Set-Cookie by default. Never key on raw secrets. Test two accounts, anonymous requests, two currencies and conflicting query parameters. A high hit rate can conceal a data leak.

## When the origin needs stronger protection

1. On a fresh hit return immediately. Stagger expirations across different keys with bounded jitter inside the freshness contract. Jitter alone cannot protect a single hot key.
2. During an allowed stale window, serve the last valid public value and have one owner refresh. Recheck after acquiring ownership. Use a deadline, bounded concurrency and conditional validation with the correct ETag. A 304 extends the validated representation. Cache only eligible successful results.
3. On a cold miss or hard expiry, wait briefly for the owner, then shed excess traffic with a retry hint if necessary. Never release every waiter into the origin. Bound retries with jitter. Release ownership on all outcomes and reject obsolete writes using a generation check at publication. An expired lease alone cannot stop a late writer.
4. For manual refresh, distinguish storage lifetime from fresh lifetime. Retain the entry through the allowed stale window only. Fence a purge with a new generation so an old request cannot repopulate the current key. Use explicit invalidation for correctness-sensitive changes.

## When a duplicate is affordable

Cloudflare explores increasing refresh probability as expiry approaches. For a simple fixed probability p over n independent arrivals, the chance of at least one attempt is 1 − (1 − p)^n. At p = 0.01 and 100 arrivals this is about 63%. With 1,000 arrivals the expected attempt count is ten if all still see the old entry. Low traffic may get no refresh. High traffic may get several. Use coordination where duplicates are expensive or unsafe.

## Reproduce before shipping

On a test origin count actual starts by key, generation and location. Compare no cache, normal CDN and candidate refresh under simultaneous cold requests, warm hits, expiry and purge during a slow response. Repeat from multiple locations. Inject timeout, 500 and late success. Check maximum served age, origin concurrency, p95 wait, errors and recovery. Expect collapse only within the measured scope. Verify no stale response after the hard limit and no cross-user content. Roll back with a versioned bypass and a rate-limited origin path.
