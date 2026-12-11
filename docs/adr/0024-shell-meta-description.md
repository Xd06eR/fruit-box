# 0024 — Shell meta description with marker-replaced result meta

**Status:** accepted

**Context.** The accessibility audit's Lighthouse run flagged the app shell for having no meta description (SEO 82). The shell is the site's only indexable page — every `/r/` result page carries `noindex` — so without a description the home page's search snippet is whatever Google extracts from JS-rendered content. The `/r/` route already injected its own per-result description into the shell HTML, so a shell-level description had to not duplicate onto those pages.

**Decision.** The shell carries a meta description — `Drag a rectangle around apples that total exactly 10. Can you clear the whole box?`, the same sentence `metaFor` returns for an invalid code, pinned to it by a test. The result route's meta injection becomes marker-replacement: the shell's SEO block lives between `<!-- seo:start -->` and `<!-- seo:end -->` comments, and `buildResultHtml` replaces that block (and the title marker) instead of appending, so a result page never carries two descriptions; a missing marker throws and fails the request closed. Canonical spec: [sharing.md §Site metadata](../design/sharing.md#site-metadata), [sharing.md §Result route](../design/sharing.md#result-route).

**Considered options.** Keep appending the per-result block before `</head>` (rejected: a shell description would duplicate onto every `/r/` page); no shell description (rejected: the only indexable page leaves its search snippet to chance).

**Consequences.** The shell's head carries two load-bearing markers (the title string and the seo comment pair); editing them without updating `buildResultHtml` 500s every `/r/` request — the failure is loud by design.

**Amendment.** ADR-0095 updates the shell description sentence to `Drag a box around apples that add up to 10. Can you clear them all?` (and adds `og:image:alt` inside the same marked SEO block); the marker-replacement mechanism, the `metaFor` fallback test pin, and the fail-closed behavior on missing markers stand. Current spec: [sharing.md §Site metadata](../design/sharing.md#site-metadata), [sharing.md §Result route](../design/sharing.md#result-route).
