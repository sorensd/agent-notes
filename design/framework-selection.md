# Framework & library selection

Choose per route. Compare a representative page and interaction under the
deployment, accessibility and maintenance constraints of the target project.
The framework table gives starting hypotheses for a prototype.

## 1. The first cut: app or content?

Before naming a framework, answer one question, because it eliminates most of the list:

> **Is this a content surface or an application surface?**

| | Content surface | Application surface |
|---|---|---|
| Examples | Marketing site, blog, docs, landing page | Admin console, dashboard, portal, tool |
| Data | Mostly static / build-time | Live, per-request, behind auth |
| SEO | Critical | Irrelevant (behind login) |
| JavaScript | Ship as little as possible | Depends on the interaction and navigation model |
| Interactivity | A few islands in a static page | The whole page is interactive |
| Starting candidates | **Astro / static SSG** | **SPA (React+Vite) or app-SSR (Next/Remix)** |

One team chose a React SPA because a separate authenticated API already served
the portals. An earlier decision cited an undated Cloudflare popularity ranking.
That ranking cannot establish workload fit. [Astro supports on-demand rendering](https://docs.astro.build/en/guides/on-demand-rendering/)
and [Next.js supports static exports](https://nextjs.org/docs/app/guides/static-exports)
with feature restrictions. Measure a representative public page and authenticated
interaction, including cold JavaScript, HTML content before hydration, cache
boundaries and deployment cost. Select per route where workloads differ.

---

## 2. Web app / rendering frameworks — what each is for

| Framework | Built for | Reach for it when | Not when |
|---|---|---|---|
| **React + Vite (SPA)** | Interactive apps served as static assets + an API | Authed dashboards, consoles, portals; you own a separate API; multi-client reuse | You need SEO or server-rendered content |
| **Astro** | Content-first, JS-light pages (islands) | Marketing, blogs, docs, landing pages; SEO matters | The whole surface is interactive and behind auth |
| **Next.js** | App-SSR + content in one; React Server Components | You need SSR/SEO *and* rich interactivity in one codebase; want file-based routing | A pure static SPA meets all needs with less tooling |
| **Remix / React Router (framework)** | Server-first data loading, web-standards forms | SSR app with heavy form/mutation flows tied to routes | You already separate UI from a versioned API cleanly |
| **SvelteKit** | Small bundles, compiled reactivity | Perf-critical, smaller component ecosystem is fine | You depend on the React component/table ecosystem |
| **SolidStart** | Fine-grained reactive perf | Same as Svelte, React-like JSX | You need ecosystem breadth over raw perf |
| **TanStack Start** | Type-safe full-stack React on TanStack primitives | Deeply invested in TanStack Query/Router/Table | You want a larger, more settled ecosystem |

**Counterexample to choosing by app type alone.** For a dashboard with an
existing API, static files avoid a server render but may require a second trip
for data after JavaScript loads. Compare time to the first usable record and
the first mutation on a cold visit. For a public product page, inspect the
initial HTML without JavaScript. Verify that a cache warmed by one signed-in
account cannot return its private data to another.

## 3. The UI resource layer — pick one per row, project-wide

Choosing a framework is only the first decision. An application also needs a component
library, an icon set, table/form/chart tooling. **Pick one per capability and use it
everywhere** — mixing two icon families or two component libraries is how a product stops
reading as one product.

| Capability | Example React stack | Why / alternatives |
|---|---|---|
| **Component library** | **shadcn/ui** (Radix + Tailwind) | You own the code, themes off CSS variables, a11y from Radix. Alts: Radix Themes, Park UI, Mantine, MUI (heavier, opinionated), Chakra |
| **Styling** | **Tailwind + CSS variables** (shared theme tokens) | shadcn is built on it; one token layer feeds every surface. Alts: vanilla-extract, CSS Modules, Panda CSS |
| **Icons** | **Lucide** (one family, everywhere) | Clean, huge set, tree-shakeable, matches shadcn. Alts: Heroicons, Phosphor, Tabler, Radix Icons. **Never mix families.** |
| **Data tables** | **TanStack Table** (headless) | Sorting/filtering/selection/pagination, you own the markup. Alts: AG Grid (heavier, enterprise), MUI DataGrid |
| **Forms** | **React Hook Form + Zod** (`@hookform/resolvers`) | Zod is already the API contract layer — one schema, both sides. Alts: TanStack Form, Formik (dated) |
| **Data fetching / cache** | **TanStack Query** | Caching, revalidation, mutations against an API. Alts: SWR, RTK Query |
| **Charts** | **Recharts** or **visx**, or shadcn Charts | Recharts = fast/declarative; visx = low-level control. Add only when a real metric needs it |
| **Dates** | **date-fns** or **Day.js** | Tree-shakeable; avoid Moment (legacy, heavy) |
| **Tables → CSV/print, etc.** | native + small libs as needed | Integrate, don't author |
| **Illustrations / decorative SVG** | **none** | Operational product — no hero blobs, no hand-drawn SVGs (see design-system.md). Icons carry the visual load |
| **Animation** | **CSS transitions first**, Framer Motion only if a flow needs it | Density over motion; don't animate for its own sake |

**Icon packs specifically:** one family per product. If a needed glyph
is missing, take it from the *same* family's extended set or draw one in the same stroke
weight/grid — do not import a second pack for one icon.

---

## 4. How to actually decide (the checklist)

1. **App or content?** (§1) — eliminates most of the framework list immediately.
2. **Does the ecosystem you depend on exist there?** Check adapters.
   [TanStack Table](https://tanstack.com/table/latest/docs/overview)
   offers adapters around a framework-independent core. [Query also supports Vue](https://tanstack.com/query/latest/docs/framework/vue/overview).
   Price the actual component and adapter migration.
3. **What already runs the platform?** Can the target host serve the required
   routes, streaming responses, assets and authentication callbacks?
4. **Popularity is a tiebreaker.** Check maintenance and fit directly.
5. **Find its skills.** Verify provenance and scope under
   [skills and tooling](../process/skills-and-tooling.md) before any authorized installation.
6. **One per capability, project-wide.** One component library, one icon family, one token
   layer, one form stack. Consistency is a feature.

For the map underneath this table — what each library actually is, which layer it occupies,
and how to combine primitives, design system and motion consistently — see
[ui-library-ecosystem.md](ui-library-ecosystem.md).

**Do not introduce a second** router, ORM, validation library, auth system, component
library or icon family without documenting what the existing stack cannot do,
who will maintain both and when the overlap ends.
