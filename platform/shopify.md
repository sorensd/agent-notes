# Shopify: theme work with an agent, and the traps so far

Written from the Mother of Strays storefront refresh (Oct 2026). Scars first, then the
working method. Re-verify version-specific claims against the store you are on.

---

## Read the store before designing anything

In this project the public storefront provided enough material for an initial concept.
Treat these observations as leads with a date and market, never a complete audit.

- `/products.json?limit=250` and `&page=2` exposed handles, variants, prices,
  `compare_at_price`, images, tags and `body_html` in this sample. `/collections.json`
  and `/collections/<handle>/products.json` suggested membership. Availability, fields
  and coverage can vary. For a known product use the [locale-aware Ajax endpoint](https://shopify.dev/docs/api/ajax/reference/product).
  For authorized listings use the [Storefront products query](https://shopify.dev/docs/api/storefront/latest/queries/products)
  and paginate in the intended buyer context. Reconcile completeness against an
  authorized merchant export or Admin source. Respect access and usage limits.
- `Shopify.theme` in the homepage suggested Dawn 15.2.0. Confirm the deployed code,
  merchant settings and app blocks before selecting a baseline.
- A `JudgemeStar` font pointed to Judge.me. Assets can linger after uninstall.
  Missing subscription markup cannot rule out an installed app. Verify in admin.

Do this before writing a line of design. It is what let the concept use real names, pack
sizes, prices and photos, and what surfaced the two findings that mattered most to the
client (below).

## Two things the catalogue told us that the brief did not

- **Compare-at prices were systematically 2–3× the selling price** on nearly every variant.
  Showing them would have been misleading. Rule: never render `compare_at_price` until the
  client confirms it is a genuine former price; gate it behind a theme setting default-off.
- **Lead photos needed review.** Filenames such as `ChatGPT_Image_*` and
  `Gemini_Generated_*` suggested generated imagery. The original notes reported
  studio shots in 20 of 31 galleries and 16 products with only generated images.
  Those counts cannot both describe disjoint groups of the same 31 products.
  Recount by stable product and media ID, verify provenance with the merchant,
  then reorder confirmed shots or scope a shoot. Filenames alone prove neither origin nor rights.

<a id="cdn-image-sizing-does-not-work-on-files-paths"></a>

## When a Shopify Files image ignores a width change

In the October test, `?width=800` worked on `cdn/shop/products/…` while the tested
`cdn/shop/files/…` images returned original bytes. Changing `format=` or the
store-domain path did not help. For a self-contained concept the team resized
locally with Pillow in a throwaway venv because ImageMagick and ffmpeg were unavailable.
The asset and cause have not been independently reproduced.

Shopify documents a resize on a [Files image object](https://shopify.dev/docs/api/liquid/objects/images)
using [image_url](https://shopify.dev/docs/api/liquid/filters/image_url).
For a known raster wider than 800 px, compare the original against the response for
`{{ images['banner.jpg'] | image_url: width: 800 }}`. Check status, final URL,
format, decoded dimensions and transferred bytes under equivalent request headers.
A different URL or a smaller encoded file alone cannot establish a resize. If the
browser still shows a larger image inspect `currentSrc`, pixel density and `sizes`.

## Concept before theme

The approved-concept page was one HTML file (Tailwind browser build + two Google Fonts), then
a fully inlined 5.5 MB build for sharing. Lessons:
- The Tailwind 4 prototype failed when applying a component class. Use
  [`@apply` with available utilities](https://tailwindcss.com/docs/functions-and-directives)
  and compile production styles. The [Play CDN](https://tailwindcss.com/docs/installation/play-cdn)
  is for development.
- [Preflight](https://tailwindcss.com/docs/preflight) resets margins. In this prototype
  restoring `margin: auto` on `<dialog>` fixed top-left placement. Check computed styles.
- A horizontally scrolling row inside a grid item blew the page to 854 px on phones; the
  affected grid or flex child could shrink with `min-width: 0`. Check `scrollWidth === clientWidth` at 375 px.
- Two literal U+FFFD characters inside Tailwind's JS blocked the artifact publisher; check
  the source encoding first. In JS strings the ASCII escape `\uFFFD` preserves an
  intentional replacement character. It cannot recover lost source bytes.
- The client rejected a full-page colour background instantly. Colour goes on tiles,
  panels, badges and buttons; the page stays white or near-white. Ship a colourway picker
  with several options rather than arguing one.

## Theme build method (Dawn child, orchestrated)

- “Child” here meant a fork. For this fresh build, the exact Dawn tag was committed
  untouched first. For an existing customized theme preserve the actual source and
  settings. Diff against upstream and retest cart, search, facets and checkout handoff.
- `shopify theme check` on untouched Dawn 15.2.0 reported 16 offenses (3 errors, 13
  warnings) in the original run. Pin CLI and rules, compare individual diagnostics,
  and triage inherited blockers even when the count stays flat.
- One token layer (`assets/mos-tokens.css`) with colourways as `[data-colourway]` blocks and
  Dawn's `--color-*` scheme variables mapped onto it in `layout/theme.liquid`, so untouched
  Dawn sections also wear the palette.
- Shared files (`layout/theme.liquid`, `settings_schema.json`, tokens, components, `mos.js`)
  are orchestrator-only. Slice agents own `sections/mos-<name>.liquid`,
  `assets/section-mos-<name>.css`, `assets/mos-<name>.js` and their handoff.
- Contracts first: metafield namespace and keys, settings ids, collection handles, snippet
  signatures and JS globals are written into `docs/plans/01-contracts.md` before fan-out.
- No store access during the build is normal (clients add collaborators slowly). Agents
  verify with theme-check and Liquid review; the orchestrator verifies on a dev store later.
  Say this in every brief so nobody claims a visual check they could not do.
- The original workflow pushed after each integrated slice. Verify which store,
  theme and branch are connected before pushing. The [Shopify GitHub integration](https://shopify.dev/docs/storefronts/themes/tools/github)
  syncs branch updates to a theme and editor changes back to Git. A connected live
  branch can publish a change. Use a development store or an approved unpublished
  preview via [`shopify theme push --unpublished`](https://shopify.dev/docs/api/shopify-cli/theme/theme-push).
  Reconcile merchant edits and get release authority before touching a live theme.

## Commit identity, again

The concept repo's first commits were authored with an email taken from session context,
and GitHub attributed them to a stranger's account. The delivery-rules note already said
"ask, and match the repo"; it still happened. Confirm the intended identity and use the authorized address in
[GitHub email settings](https://docs.github.com/en/account-and-profile/reference/email-addresses-reference).
A private address can be `<id>+<login>@users.noreply.github.com` or the older
`<login>@users.noreply.github.com`. Check `git var GIT_AUTHOR_IDENT` before committing
and inspect the exact SHA after an approved push with
`gh api repos/O/R/commits/SHA --jq '.author.login'`. Keep email addresses private.
