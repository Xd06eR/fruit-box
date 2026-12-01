# 0026 — robots.txt served allow-all; no llms.txt

**Status:** accepted

**Context.** The same Lighthouse run reported robots.txt invalid — `/robots.txt` 404'd, and the dev server answered it with the SPA's HTML fallback, unparseable as robots rules — and llms.txt nonstandard (absent).

**Decision.** Serve `public/robots.txt` as `User-agent: *` + `Allow: /`, with nothing disallowed: result pages stay crawlable so social crawlers can read their OG tags, and their `noindex` meta keeps them out of the index. llms.txt is not served. Canonical spec: [sharing.md §Site metadata](../design/sharing.md#site-metadata).

**Considered options.** Disallow `/r/` in robots.txt (rejected: blocking the crawl hides the OG tags from social crawlers and can still leave the URL indexed without content; `noindex` is the index-keeping mechanism, and it requires the crawl); serve a minimal llms.txt (rejected: a pre-standard convention with no agent use case for a web game, and unlike a static robots.txt it would need ongoing maintenance — revisit only if the convention stabilizes).

**Consequences.** Future crawler rules (a sitemap pointer, path rules) have a standard home.
