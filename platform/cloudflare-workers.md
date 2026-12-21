# Cloudflare Workers — traps, and what they actually were

A portable list of problems that cost real time on Cloudflare Workers projects, written so
it can be dropped into any repo. Each entry is **symptom → cause → fix**, because the
symptom is usually misleading and the cause is usually somewhere you were not looking.

Sources: two production systems — an operations platform (Workers + D1 + R2 + Turnstile +
Better Auth, serving two hostnames from one Worker) and an outreach engine (Workers + D1,
high-frequency dashboard polling).

If you are an agent reading this: **most of these are invisible to `curl` and to unit
tests.** Several passed every server-side probe while production was broken. When a
measurement disagrees with the person reporting the bug, the measurement is usually
answering a different question.

---

<a id="1-turnstile-pre-clearance-silently-couples-every-subdomain"></a>
## 1. Turnstile pre-clearance and cross-subdomain 403s

**Symptom.** Two apps on different subdomains of one zone. Open both login pages at once
and one starts returning **403 on everything**, symmetrically and persistently. An
unrelated third app on the same zone is affected too. `curl` shows everything healthy.

**What we saw.** Both pages enabled “Skip future security rule challenges for verified
visitors” and the browser sent a zone-scoped `cf_clearance` cookie. Our successful
`curl` probes carried no clearance. Disabling pre-clearance resolved the symptom.
A stale cookie was suspected. The observations cannot prove that every solve invalidates
another host's clearance. [Cloudflare documents replacement on a higher-level challenge](https://developers.cloudflare.com/cloudflare-challenges/concepts/clearance/).

**Fix.** Enable pre-clearance only where it serves an explicit WAF policy. Keep
server-side Siteverify checks either way. Test two hosts concurrently with clean and
existing cookie jars, with and without the setting in an isolated test zone.

**Triage.** A browser-only 403 can also come from application authorization, Origin,
CSRF or session handling. `curl` can be challenged too. Correlate a sanitized request
ID, host, timestamp and Ray ID with security events, Worker invocations and the
application's decision. [`cf-mitigated: challenge`](https://developers.cloudflare.com/cloudflare-challenges/challenge-types/challenge-pages/detect-response/)
identifies a Challenge Page. Its absence does not exclude other edge blocks.
HTML, JSON and a Ray ID alone cannot identify the rejecting layer. Never copy
cookies, tokens or unredacted headers into a report.

## 2. Turnstile tokens are single-use and short-lived

**Symptom.** Sign-in works sometimes. Leave the page open a few minutes, or press resend,
and it 403s.

**Cause.** [Siteverify tokens](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
are single-use and valid for 300 seconds. Reusing a token from mount or after
backgrounding a tab can fail.

**Fix.** Validate server-side and fail closed. Prevent parallel submission, discard
the token after each attempt and request a fresh one for a new submission. For
transport retries of the same validation use the documented idempotency key.
Choose automatic refresh or explicit reset on expiry per the
[widget configuration](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/).
Clearing local state alone left our widget idle. A proactive timer helped, but
recheck on visibility change and submit because background timers can be delayed.

## 3. One Turnstile widget per property, and check the hostname back

[Adding a hostname also permits its subdomains](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/).
Separate widgets simplify isolation, but cannot enforce an exact-host policy by
themselves. Select the secret from trusted configuration, require Siteverify success,
compare the returned hostname to the expected allowlisted host and verify the action
when configured. Test a sibling and a nested subdomain. Reject unexpected hosts.

## 4. Serving two SPAs from one Worker

**Symptom.** Two hostnames, two different single-page apps, one Worker. The root path `/`
serves the wrong app on one host — while deep links serve the right one.

**Cause.** Two layers, and the first one is invisible from inside the Worker:

- `not_found_handling: "single-page-application"` is **host-blind**. It cannot pick a
  different document per hostname.
- In the default asset-first configuration, HTML handling mapped `/` to
  `/index.html` before the Worker ran. Check [routing order](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)
  and HTML handling. Worker-first routing can also select the host explicitly.

**Fix.** Set `not_found_handling: "none"`, name the documents something other than
`index.html` (`app.html`, `vendor.html`), and let the Worker choose by hostname in its
not-found handler. **Assert in a test that no `index.html` exists in the build output** —
that is the load-bearing invariant, and it is the one the request-level tests cannot see.

**Cost check.** Our asset-first fallback used one `ASSETS.fetch` and no database.
Test direct document paths as well. Keep asset-first files public and authorize
every protected resource separately.

## 5. Module-level state is shared by every host in an isolate

**Symptom.** One hostname occasionally serves data computed for another.

**Cause.** A module-level `Map` used as an in-memory cache, keyed on `"overview:30"` with no
host in the key. One Worker serves several hostnames, and module state is per-isolate, not
per-host. (The `caches.default` tier was fine because its key is a URL, which includes the
origin — so the bug hid in the faster tier.)

**Fix.** Scope the cache key and invalidation by trusted origin, tenant, version and
every input affecting visibility or content. Reauthorize each protected read.
Keep user data and request objects out of global state. Alternate hosts and tenants
in tests, including after invalidation. Bound memory and expect isolate eviction.

## 6. `c.notFound()` inside a not-found handler recurses forever

Hono's `app.notFound()` handler calling `c.notFound()` re-enters itself and blows the stack
on every unmatched path. Return a response directly (`c.env.ASSETS.fetch(...)`,
`c.text(...)`). Worth a regression test — the failure is a 500 with no useful message.

## 7. D1 error details hide on a nested `cause`

**Symptom.** A unique-constraint violation surfaces as a generic 500 instead of a 409.

**Cause.** This wrapper put `UNIQUE constraint failed` on a nested error.
[Cloudflare's D1 error guide](https://developers.cloudflare.com/d1/observability/debug-d1/)
distinguishes pre-Wrangler 3.1.1 causes from current messages.

**Fix.** Inspect both, bound traversal and map only known business conflicts to 409.
Do not expose raw messages or parameter values in responses or logs.

```ts
function describeError(err: unknown): string {
  const parts: string[] = [];
  let current: unknown = err;
  while (current instanceof Error && parts.length < 8) {
    parts.push(current.message);
    current = (current as { cause?: unknown }).cause;
  }
  return parts.join(' | ');
}
```

## 8. `datetime('now')` has one-second granularity

**Symptom.** "Has anything changed since?" logic misses changes made in the same second —
which is exactly when it matters, because rapid successive edits are what make people want
an undo.

**Fix.** Use a server-managed revision for optimistic edits. For synchronization,
write an append-only change log in the same transaction, with a stable increasing
sequence, delete events, scoped cursors and a reset path after compaction. Keep the
timestamp for display. [SQLite row IDs](https://www.sqlite.org/autoinc.html) on the
mutable table miss updates and deletions. In a fixture, updating row 1, deleting row 2
and inserting a new record reused ID 2. A cursor above 2 saw nothing. AUTOINCREMENT
alone still misses edits and removals. Test same-second mutations and lost acknowledgements.

<a id="9-drizzle-sqlid-in-array-does-not-expand"></a>
## 9. Drizzle array interpolation depends on the generated SQL

The original query silently returned wrong results. Failure to expand the list
was an unproven diagnosis. With Drizzle ORM 0.45.2 and SQLite, interpolating a plain
two-value array in `` sql`id in ${array}` `` emitted `IN (?, ?)`. Prefer
[`inArray(table.column, values)`](https://orm.drizzle.team/docs/operators#inarray)
for typed lists. Inspect `.toSQL()` and execute fixtures for absent, empty,
singleton and multi-value filters. An empty list should match nothing where the
filter is required. Never concatenate user values into SQL.

> Items 10–13 below are the individual scars. The portable rule set that prevents all of them
> together, with tests, is in [fast-data-hydration.md](fast-data-hydration.md).

## 10. Aggregate in one query, not one query per number

**Symptom (outreach engine).** A dashboard polling a dozen separate `COUNT(*)` queries put
D1 into overload once a few tabs were open.

**Fix.** Collapse them into a single scan:

```sql
SELECT COUNT(*)                                              AS total,
       COUNT(CASE WHEN status = 'active' THEN 1 END)          AS active,
       COUNT(CASE WHEN created_at >= datetime('now','-7 days')
                  THEN 1 END)                                AS last_7d
  FROM things
```

The example assumes comparable UTC timestamp strings and an already authorized
dataset. Include tenant and visibility predicates in real queries. COUNT returns
zero for empty input. Compare plans against selective indexed alternatives. For
per-row counts, group over the page's scoped IDs.

## 11. Two-tier caching, and why both tiers are needed

From the outreach engine, and the thing that actually stopped the overload:

1. **In-memory map, per isolate.** Bounded, ephemeral and independently populated.
2. **[Workers Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/).**
   Reused public results in the same data center. Concurrent misses may recompute.

Neither tier guarantees one computation per TTL. Coalesce only safe, equivalent
work if measured duplication matters. [`ctx.waitUntil`](https://developers.cloudflare.com/workers/runtime-apis/context/)
can defer a best-effort cache fill. It is bounded and cannot guarantee completion.
A create left our dashboard showing an old count. Invalidate all variants
(`overview:7`, `overview:30`, etc.). Use prefix matching for a local map, exact keys
for Cache API deletion, and versioned keys or appropriate purge for broader scope.
Local delete cannot evict other locations. Test concurrent fills, a second location
and read-after-write. Bypass stale caches for authoritative decisions.

## 12. Take the database off the page-load path

**Symptom (outreach engine).** The whole dashboard appeared to go down when D1 merely
slowed.

**Cause.** Serving the shell ran several database lookups — settings, schema self-heal —
before returning any HTML.

**Fix.** Serve the public shell straight from static assets. Move required migrations
to deployment. Our `ctx.waitUntil` workaround is suitable only for optional maintenance
that may fail or be interrupted. Let data panels surface their own errors.

```js
if (method === 'GET' && isAppPath) {
  ctx.waitUntil((async () => { /* optional maintenance only */ })());
  return env.ASSETS.fetch(new Request(url.origin + '/app.html'));
}
```

The client half matters too: a page that replaces its entire body with a spinner or an error
makes a slow query look like an outage. Render the chrome unconditionally; degrade the
panels.

### A database-free shell can still travel to the database region

**Observed, 6 December 2026.** Public app HTML loaded slowly for distant visitors even
though its handler made no database query. Static JavaScript/CSS delivery and database
health looked healthy, which made the remaining document-routing hop easy to overlook.

**Cause.** One Worker selected several audience-specific SPA documents and ran the APIs.
It was placed near the primary database for fast data access. HTML fetched through that
Worker's assets binding followed the same placement. Removing D1 from a handler does not
by itself put its execution near the visitor.

**Fix.** Separate public shell delivery from authoritative backend execution:

- Use an edge-local front Worker for empty app documents and public immutable assets.
  Select the correct staff/partner/customer shell by exact hostname and known page route.
  Keep session bootstrap and server authorization in the existing backend. A static staff
  shell is not permission to read records.
- Forward APIs, writes, signed callbacks, auth/SSO/protocol paths, private files, unknown
  routes and independently released widgets/pins through the existing service binding.
  Pass the original Request, preserving host, query, cookies, Origin, platform metadata
  and body. Return the original backend Response, particularly for WebSocket 101/streams.
- Preserve CSP, framing and referrer policies. Revalidate HTML; never public-cache personal
  responses. Missing JavaScript must remain a genuine 404, not a successful SPA document.
- Keep database placement, financial authority and provider processing unchanged. Moving
  the database or enabling replicas is a separate consistency/load decision, not an HTML
  optimization. Small frontend bundles and bounded intent preloading are still necessary.
- Publish one frozen asset set through one owner. Verify every audience's HTML entry,
  current/retained bytes, protected API refusal, API build and real missing 404 before asset retirement.
  Check each endpoint’s documented contract: identity discovery can legitimately return 200
  with `authenticated:false`; use a genuinely protected records endpoint for a 401 probe.
  Compare an already-open authenticated session and a previously unused lazy control
  across rollout. Use only an explicitly authorized unpaid fixture for checkout continuity;
  never charge money to test it. Measure document and API/database timing separately.

**Why it was hard to find.** The platform was called “edge,” direct assets were already
local, and the HTML handler was database-free. None of those facts established the actual
location of HTML execution. Geographic document latency exposed the architecture boundary.

Cloudflare's current documentation supports this split:
[assets and placement](https://developers.cloudflare.com/workers/static-assets/binding/#smart-placement),
[Worker routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/).
**Verified extension.** Staff and partner shells now follow the same split. An existing
staff session retained its local search, opened a previously unused lazy panel and fetched
protected records after rollout. A public tool retained its unsubmitted draft. Partner
acceptance covered a signed-out draft, not an authenticated partner session. Database
placement and provider/payment authority were unchanged. The earlier customer rollout's
unpaid-checkout proof remains separate; no money movement was used for this extension.

**Interrupted cleanup.** A healthy runtime can be ahead of the saved retention lifecycle
when an earlier verification failed. Do not repeatedly republish to repair that bookkeeping.
Use a repository-reviewed recovery mode that verifies the exact live/frozen current build,
valid receipts and expected prior lifecycle, with operator-confirmed activation order,
fresh grace for skipped snapshots, a final lifecycle recheck and a hard zero-delete bound.
A receipt proves archived bytes, not that a build was historically active. Preserve normal
deployment guards and verify the recovered metadata/readback before release handoff. See
[customer-safe deployments](customer-safe-deployments.md) and
[client readiness](fast-data-hydration.md#client-side-readiness-do-not-start-the-journey-on-the-click).

## 13. Give schema self-heal a cooldown

A struggling D1 hammered with the same failing DDL on every request turns *slow* into
*stalled*. A 60-second cooldown limited retries in our workaround. An isolate-local
cooldown does not coordinate writers. Apply required schema changes once through a
reviewed migration, and fail dependent operations safely on an incompatible schema.

<a id="14-tsc---noemit-on-a-solution-file-checks-nothing"></a>
## 14. A references-only TypeScript project can pass without checking its children

**Symptom.** Typecheck passes; the build fails.

**Cause.** With TypeScript 5.9.3, `tsc --noEmit -p tsconfig.json` passed on a root
with `files: []` and a broken referenced child. With root sources it caught a root
error. [Project references](https://www.typescriptlang.org/docs/handbook/project-references.html)
do not automatically make plain project checking traverse the build graph.

**Fix.** Run `tsc -b` for a buildable graph, allowing for emitted artifacts, or check
each project with its dependencies prepared. Use `--force` only when a rebuild is
needed. Put deliberate errors in root and child fixtures and verify each fails.

## 15. The test pool is not the edge

Our `@cloudflare/vitest-pool-workers` fixture missed asset routing, edge cache,
managed challenges and WAF rules. [Cloudflare's Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/)
uses local workerd and Miniflare with simulated bindings, including local D1.
Check for remote bindings and explicitly disable or mock them in offline tests.

A per-host document test passed in the pool while production served the wrong document.
Where behaviour depends on a layer the pool does not model, **pin the invariant instead of
the behaviour** (assert the file does not exist), and verify the real thing with a request
against the deployed URL.

Match the deployed compatibility date and flags. If the test runtime is older,
upgrade it or document the gap. Our older setup used `defineWorkersConfig`.
Current documentation uses `cloudflareTest` from `@cloudflare/vitest-plugin`.
Check the installed version's migration helpers (`readD1Migrations`,
`applyD1Migrations`) before changing packages.

## 16. Zod defaults only exist after `parse`

**Symptom.** A provider received `{}` and sent mail with `from: undefined`.

**Cause.** A code path handed the *raw* stored config to the consumer instead of the parsed
result. [Zod defaults](https://zod.dev/api#defaults) are applied during parsing
when input is undefined. A default does not repair arbitrary invalid input.

**Fix.** Pass successful parse output downstream, including on fallback paths.
Test missing parent objects, invalid values and async transforms.

## 17. Better Auth specifics worth knowing

- **OTP send returned 200 despite missing mail.** Generic responses can reduce
  enumeration. [The OTP plugin](https://better-auth.com/docs/plugins/email-otp)
  delegates sending to your callback. Test the installed route, rejection and
  timeout paths. Distinguish request acceptance, provider acceptance and actual
  delivery. Monitor sanitized failures without storing codes or revealing accounts.
- Check [cookie settings](https://better-auth.com/docs/concepts/cookies) on the wire.
  No Domain attribute means host-only. Sharing a cookie across siblings expands
  trust. Tabs on the same host can share a session.
- **The [admin plugin](https://better-auth.com/docs/plugins/admin) has its own gate.**
  An application super admin with Better Auth role `user` could not impersonate.
  Check configured permissions, target restrictions and current tenant scope at
  redemption. Use [explicit delegation](../engineering/cross-host-impersonation.md)
  and test revocation. Never grant broad admin rights to fix a handoff.
- Generate the auth schema with the CLI and share the plugin list between the runtime config
  and the generator config. Check the schema diff, installed versions, upgrade fixture and deployed migration state separately.
- Removing a login method: **delete the plugin, don't hide the UI.** Hidden endpoints
  can still accept calls and incur costs. Verify disabled methods are unreachable.

## 18. Uploads stream through the Worker

Our proxy path received every byte before completion. Oversized files failed slowly.
The project used tighter limits for video than for images and documents. Enforce
purpose-specific type and byte limits while streaming and validate the actual
file in private quarantine before release. A scoped, short-lived
[presigned PUT](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
can bypass the proxy. Treat its URL as a bearer credential. Validate and publish
the verified bytes under a new protected key so a later PUT cannot replace them.

Generate the object key server-side and never take it from the filename: that keeps unicode
and traversal characters out of storage entirely. Store the original name in the database.

For hundreds of small HLS objects, see [why a video job took an hour](../engineering/ffmpeg-backfill.md).
Streaming the body does not remove a per-object acknowledgement wait.

## 19. `wrangler` rewrites your config file

In our CLI version, `wrangler r2 bucket create` rewrote `wrangler.jsonc`,
renamed bindings and stripped comments. Preserve a clean baseline, review the
installed command's options, and diff after authorized provisioning.

## 20. Public config vs secrets

Site keys, environment names and public identifiers belong in `wrangler.jsonc` under `vars`.
Keep credentials out of `vars`, source, logs and client bundles. Use
[Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
or an approved encrypted credential store with separate key management. Providers
declare secret names and resolve them only at authorized execution time.

## 21. Custom domains are provisioned by deploy

For an eligible zone, deploying `{ "pattern": "app.example.com", "custom_domain": true }`
in `routes` can provision DNS and a certificate. Review existing records and
[Custom Domain prerequisites](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
Verify account, active route, DNS, TLS and handler separately. Our one-to-two-minute
wait is an observation, not an availability guarantee.

---

## A checklist for multi-hostname Workers

For the specific asset-first, isolated-host design above, verify the following.

- [ ] Every module-level cache key includes the origin
- [ ] Each hostname has its own Turnstile widget, with pre-clearance off
- [ ] `siteverify`'s returned `hostname` is checked against the request host
- [ ] `not_found_handling` is `"none"` and no `index.html` exists in the build output
- [ ] The Worker picks its SPA document by hostname
- [ ] A test asserts the no-`index.html` invariant
- [ ] Session cookies are host-only (no `Domain` attribute)
- [ ] Cross-host authorisation is enforced server-side on every route, not in the UI
- [ ] Client bundles are split per app if one audience should not receive the other's code


<a id="better-auths-origin-check-is-gated-on-the-cookie-so-a-cookieless-test-lies"></a>
## Better Auth 403 with an existing cookie

**Symptom.** A cross-origin `POST /api/auth/*` (e.g. an SSO/impersonation handoff from
`app.example.com` to `portal.example.com`) returns **403** — but only for users who are
**already logged in** to the target host. Fresh browsers, and your integration tests, pass.

**Cause.** In Better Auth 1.7.2, one branch of `validateOrigin` returns early
when neither `forceValidate` nor the presence of a Cookie header applies. The
sibling origin was missing from the trusted set. Other first-login and Fetch
Metadata checks can reject a cookieless request too. See [Better Auth security](https://better-auth.com/docs/reference/security).

**Fix.** Add only the intended first-party origin to `trustedOrigins` if that
trust is appropriate. Resolve dynamic pairs from trusted configuration. Keep
the single-use grant, CSRF validation and current authorization separate.

**Regression.** Compare signed-in and fresh browsers. Match method, host, path,
Origin, Fetch Metadata, content type and redirect chain. Test untrusted siblings
and expired grants. Correlate the failing request with security events and
application logs before assigning responsibility. Preserve only redacted evidence.

## `wrangler deploy` uses the vite-plugin's generated config, not your `wrangler.jsonc`

**Symptom.** You add a route / custom domain / binding to `wrangler.jsonc`, run `wrangler
deploy`, and the change does not take — no error, the deploy just uses the old config. A new
custom domain never gets provisioned and the host keeps not resolving.

**Cause.** Our Vite plugin emitted `dist/<name>/wrangler.json`. When
[`.wrangler/deploy/config.json` redirects Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/),
inspect its `configPath` and the “Using redirected Wrangler configuration” notice.
In this setup editing the source without rebuilding deployed the stale copy.

**Fix.** In this Vite project regenerate the redirected configuration when inputs change. Reuse only a verified matching build. The project's `deploy` script chains them (`vite build && wrangler deploy`) for
exactly this reason — a bare `wrangler deploy` is the trap.

**Bonus.** Custom domains *can* be provisioned from config: add
`{ "pattern": "x.example.com", "custom_domain": true }` to `routes`, rebuild, deploy, and
wrangler creates the DNS record + route. Verify [zone eligibility and existing CNAME records](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) first. Adding the hostname to a Turnstile widget does **not** create DNS — that is a
separate thing people conflate.

<a id="a-brand-new-custom-domain-has-an-edge-warm-up-window--dont-blame-the-app"></a>
## Transient browser 403 after a custom domain launch

**Symptom.** You add a new custom domain to a Worker, it resolves and serves, but one flow —
often a **cross-site POST navigation** to the new host — returns 403 in every browser for a
while, then **starts working on its own** with no change.

**Evidence.** A direct `curl --resolve` probe reached the handler and got a
normal redirect or JSON. The browser later recovered without a code change.
DNS, certificate or security-rule propagation, clearance and application session
differences were candidates. The probe did not establish the cause. A successful
TLS connection with an HTTP 403 already distinguishes that request from a TLS error.

**Next time.** Compare the failing browser request with the established sibling.
Check route activation, certificate status, edge decision and application trace.
Use controlled retries after a known propagation change. Avoid waiting blindly or
weakening WAF and CSRF protections.

## Wrangler / deploy scars (2026-09)

- **Account selection differed between commands.** In our multi-account environment,
  `wrangler deploy` used `account_id` but remote D1 migration selection failed.
  Explicit `CLOUDFLARE_ACCOUNT_ID` resolved it. Verify the selected account, database,
  environment and pending files before any approved apply. Noninteractive execution
  skipped a downtime prompt here. Never rely on that prompt as an approval gate.
- **Bump the build/version stamp BEFORE `vite build`, not after.** The SPA polls `/api/version`;
  building then bumping ships a stale stamp and the reload prompt never fires. Order: stamp → build →
  deploy → `curl /api/version` to confirm the new stamp is actually live.
- **Filename gaps worked in this setup.** Independent branches used 0035 and
  0036 on top of 0034. Inspect the [migration ledger](https://developers.cloudflare.com/d1/reference/migrations/)
  and ordered pending files. Check unique names, dependencies and applied history.
- **Encrypted provider store.** This project used write-only masked settings,
  encrypted `provider_secrets` in D1 and a separate Worker secret for its key.
  The original used Web Crypto AES-256-GCM with a fresh random IV per encrypted
  value. Never reuse an IV with a key. Account for the key's invocation limits.
  See [AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams).
  Use reviewed authenticated encryption and key rotation, enforce access and
  audit changes. The temporary environment fallback during migration must never
  resurrect a revoked credential or hide a decryption failure.

## A release test must start from the previous release's data (2026-09)

**Symptom.** A new module shipped, every test was green, and in any environment that had been
deployed before, nobody could use it: every route answered 403.

**Cause.** Permissions and default role grants were seeded from code on the first request of a
build. The seeder skipped any role that already had grants, to respect edited roles. On a fresh
database every role is empty, so tests seeded everything. On a database one release old, every
role already had grants, so the new module's keys were never granted to anyone.

**Fix.** Separate catalogue registration from role grants. Use a versioned migration
that writes only explicitly approved defaults for a new install or defined upgrade
cohort and records completion atomically. Never infer entitlement from a new key,
empty role or zero holders. The old zero-holder condition restored a deliberately
revoked final grant in a minimal replay. If prior intent is unknown, keep access
denied and resolve it explicitly.

**Regression.** Cover restricted roles, removal from the last role, two initializers,
and replay after successful upgrade. Verify both allows and denials and their audit
records. A build stamp can trigger a check but cannot confer access.

**The rule.** Anything that seeds or migrates data from code needs a test that starts from the
*previous release's* state, not from empty: rewind the database to "before this feature existed",
run the release, assert the outcome. Fresh-database tests prove install; they prove nothing about
upgrade, and every production deploy is an upgrade. A local seed script that is re-run against a
long-lived dev database finds these for free.

Related: if a once-per-build sync is keyed to a build stamp, a deploy that adds permissions
without bumping the stamp never runs the sync. Bump the stamp before every build.

## SQLite unique indexes do not see NULLs as equal (D1)

**Symptom.** A "global" row (`tenant_id IS NULL`) was inserted twice despite
`UNIQUE (scope, role, tenant_id, permission_key)`.

**Cause.** In SQLite, NULLs are distinct in a unique index, so two rows that differ only by both
having `tenant_id NULL` do not conflict. Two Worker isolates ran the first sync of a build at the
same moment and both inserted the global matrix.

**Fix.** A partial unique index for the NULL case, then conflict-safe inserts:

```sql
CREATE UNIQUE INDEX role_permissions_global_uq
  ON role_permissions (scope, role, permission_key) WHERE tenant_id IS NULL;
```

Keep the original constraint for tenant rows. Confirm other key columns are
non-null and review any preexisting duplicates before migration. Use
[partial indexes](https://www.sqlite.org/partialindex.html) when the domain requires
[NULLs to conflict](https://www.sqlite.org/lang_createindex.html), or redesign the key.
Assume concurrent initializers and enforce idempotence in storage.

<a id="d1s-100-bound-parameters-count-every-column-not-the-ones-you-set"></a>
## D1's 100 bound parameters apply to the generated statement

The observed insert fit five rows at 17 binds each, although counting supplied
fields suggested seven. Drizzle does not always bind every column. With SQLite
and Drizzle ORM 0.45.2, two rows with four columns each emitted four binds total
because some cells used SQL literals. Measure `.toSQL().params.length`. For uniform
positive per-row counts use `floor((limit - fixed) / perRow)`. Include conflict
clauses and check the final parameters on every chunk. Reject a row that cannot fit.
Check [D1 limits](https://developers.cloudflare.com/d1/platform/limits/) for statement,
value and request budgets. Chunking across separate commits changes atomicity.

### Full pages fail with HTTP 500 while small searches work

The customer list showed “The server could not complete this request. Please retry.”
The tag lookup expanded 200 customer IDs into 200 placeholders and bound the entity
type separately. D1 permits 100 parameters per statement. Even a 100-row page
exceeded the limit. The membership query already used chunks, so check every
secondary lookup as well as the main page query.

For scalar IDs, use `WHERE entity_type = ? AND entity_id IN (SELECT value FROM json_each(?))`
and bind the type and `JSON.stringify(ids)`. Keep the JSON bound as data. With Drizzle,
wrap the SELECT in parentheses inside the SQL fragment passed to `inArray`. This keeps
sorting, pagination and atomic updates in one statement. Preserve the distinction
between an empty selection and an omitted filter. Count all lists, repeated values
and fixed parameters together. For very large payloads also check the D1 value size.

Test the maximum page with tags on distant rows, an untagged row and an unrelated
entity with the same ID. Check the generated bind count too, since local SQLite
can accept more variables than hosted D1. The fixed page loaded 200 of 713 rows
in production without changing any customer records.

## D1 rows read rise while query volume falls

In two equal 72-hour windows, a backup cleanup went from about 2.1 million to
6.8 million rows read per call. The database received fewer queries overall.
One backup database accounted for over 99% of account reads in the later window.
Start with rows read by database, then rank SQL in Query Insights by total rows
read. Divide by executions to separate frequency from cost per call.

A correlated `NOT EXISTS` checked for a stored copy of each blob. The unique
index on `(destination_id, kind, source_id, ref)` enforced the right constraint,
but the lookup allowed any destination. Production `EXPLAIN QUERY PLAN` showed
`SCAN c` inside the loop. Manifest retention supplied a destination and kind
but skipped source, so the original index could only narrow the first two keys.

Keep the uniqueness constraint. Match each index prefix to the predicates
actually supplied. In this case the following two indexes covered the lookup
patterns for cleanup, verification and retention.

```sql
CREATE INDEX idx_copies_source_ref ON copies(source_id, kind, ref, status);
CREATE INDEX idx_copies_kind_ref_dest ON copies(kind, ref, destination_id, status);
```

Check the inner plan on representative data. Cleanup changed to a covering
`SEARCH` on all four keys. Verification and retention used indexed searches.
Check result equality on a fixture with multiple destinations and missing or
failed copies. Include the extra storage and write cost when evaluating indexes.

**Containment and restart**

1. Treat budget notifications as alerts. Record the enabled sources, schedules
   and active jobs before pausing. Stop new dispatch and independent maintenance
   triggers. Confirm in-flight jobs actually pause at a step boundary. Check
   whether the next deployment would restore a trigger.
2. Measure a read-only equivalent of each expensive predicate. For cleanup,
   count candidates with the same filters. Never run a delete as a benchmark.
   Keep correlated projections in the test so the optimizer cannot skip them.
3. Resume one source and record D1 `meta.rows_read`, executions, retries and
   completed work. In one production sample the read-only probes used roughly
   159k, 2.3k and 2.1k rows for cleanup, retention and verification respectively.
   These probes and the historical averages cover different workloads. Neither
   the probes nor a quiet pause prove savings across a full schedule.
4. Check the last successful backup and verify the new snapshot. Compare like
   workloads and project cost at normal frequency before restoring schedules
   in stages. Preserve previously disabled sources and watch for catch-up bursts.

<a id="a-transaction-cannot-be-made-conditional-on-one-row-changed"></a>
## D1 batch succeeds when a conditional update matches zero rows

[D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) commits
successful statements together. A zero-match UPDATE succeeds. Checking
`meta.changes` after commit is too late to prevent the next booking insert.
Taking the slot separately and releasing it on error leaves a crash window.
A lost response can even trigger release of a successful reservation.
[Durable Object coordination](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)
cannot combine separate external commits.

For one slot, a unique reservation referencing an existing eligible slot can be
the authoritative take. For counters, make failure abort the same atomic operation
as the reservation. See the [trigger fixture](../databases/transactions.md#d1-reservation-fixture).
Bind a durable scoped operation ID to the immutable request. After ambiguous
completion reconcile that ID before retrying. For multiple systems persist a
workflow with expiry, recovery and idempotent compensation.

<a id="responses-from-a-durable-object-stub-or-the-assets-binding-are-immutable"></a>
## Immutable response headers from a Durable Object or assets binding

Our middleware threw “Can't modify immutable headers” after `next()`. For ordinary
responses copy before modifying with `new Response(res.body, res)`. For a WebSocket
upgrade pass the original [Response](https://developers.cloudflare.com/workers/runtime-apis/response/)
through whenever possible. A reconstructed 101 must retain the socket and handshake
headers. Test negotiated subprotocol, cookies, streaming and disconnect behavior.

## Hibernation API: do not echo a received close code 1005 back to the socket

**Symptom.** A Durable Object's `webSocketClose(ws, code, reason, wasClean)` handler crashes
every time a client closes without an explicit code: `InvalidAccessError: Invalid WebSocket
close code: 1005`. The error comes from inside the handler itself, thrown by calling
`ws.close(code, reason)`.

**Cause.** A Close frame can omit the status. The runtime may report 1005 locally.
[RFC 6455 §7.4.1](https://www.rfc-editor.org/rfc/rfc6455#section-7.4.1) reserves that
value. It must never appear on the wire. Echoing the received code caused the crash.

**Fix · checked 17 December 2026.** Separate the two APIs.

- **[Hibernation API](https://developers.cloudflare.com/durable-objects/best-practices/websockets/)**.
  In `webSocketClose()`, acknowledge a received Close frame once with `close()`
  unless the outgoing side was already closed. For a missing status, omit the
  code. An abnormal disconnect (1006) has no Close frame to acknowledge.
- **Ordinary close event.** Check the effective [compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/).
  With `web_socket_auto_reply_to_close` (default from 2026-04-07 unless overridden),
  the runtime handles the ordinary reply. Do not infer hibernation behavior from it.
- Never send 1005. Validate any forwarded status and reason under the active
  [Workers restrictions](https://developers.cloudflare.com/workers/runtime-apis/websockets/),
  including `pedantic_wpt`. Run cleanup once on either path.

**Why it was hard.** Explicit-code tests missed a real browser close without
status. Exercise both, plus abrupt disconnect and duplicate cleanup.

## Originals replicated while editor history stayed in staging

**Evidence.** A production metadata audit found verified dual-provider receipts for
originals and none for the editor's separate exports and collaboration snapshots.
The editor could still open those versions. We found no evidence of lost files.
The exception among the originals was an upload that failed format validation.

**Why it was hard to find.** The database retained a column named `r2_key` even after
the staging copy had been cleared. A shared reader checked a receipt first, read Telnyx
with Backblaze B2 fallback when verified, and otherwise read R2. A successful download
therefore established neither the storage location nor the presence of a second copy.
The archive dispatcher enumerated originals and thumbnails. It never visited the
version table. The copy claim and provider key validator also excluded editor keys.

**What changed.** Trace creation, discovery, lease acquisition, provider validation,
read-back, receipt publication, cleanup and restore for each object class. Join the
distinct physical keys to receipts by both key and asset. Count a restored reference
once, and count a combined export and collaboration object once. Report unknown sizes
separately. A receipt records a prior verification. Current provider inventory and
retained provider versions require their own checks before estimating a bill.

**Verification.** Local archive tests exercised a staged editor object, a failed
verification and retry, primary read failure with secondary recovery, ownership transfer
and interrupted permanent deletion. Preserve staged data until both copies pass
read-back verification. Require the deletion claim before retiring any reference.
Keep the archive-aware reader available in rollback builds.

### Grouped history still wrote full exports

Grouping autosaves in the interface left two full payloads per changed save.
Live collaboration also rewrote the stored document for accepted updates. We measured
the exported file, editable state and live journal separately. A short append journal
with atomic checkpoints passed restart, replay, reset and interrupted-write tests.

A one-word change in an Office file could alter a large compressed ZIP member. In a
synthetic reproduction, reversible XML comparison produced smaller patches than
comparing only the compressed bytes. Preserve the original ZIP framing. Transform a
member only when a pinned encoder reproduces its exact bytes. Bound decoded size,
member count and replay depth. Keep an opaque byte path for everything else.

We compared the reconstructed bytes and SHA-256 with the actual export. Matching
visible text or a collaboration state hash alone cannot establish that a regenerated
export is byte-identical. The fixture measured payloads, without provider requests,
indexes or replication. It did not establish production savings.

### Delta storage for small edits in large files

**Evidence.** Comparing compressed bytes alone hid unchanged Office content. On the
same history path a synthetic one-byte edit in a nearly 25 MiB file produced a
685-byte revision in a local Workers runtime. Recovery matched the saved bytes.
That size describes one fixture and excludes database records and provider overhead.

**Representation.** Keep the original immutable. For ordinary revisions encode
literal bytes and copies from a standalone checkpoint. Compress only when smaller.
Use separate lengths and digests for the export and editable state. A state patch
can also reuse text from its own export. Retain a complete representation when a
patch exceeds budget. A restore can point at the same immutable bytes again.

For larger revisions we used content-defined blocks with a rolling Gear hash,
bounded between 512 KiB and 1 MiB except the final block. Exact matches reference
the original offset and length. Changed blocks carry bounded patches. Compare
bytes before reusing a candidate. The rolling hash selects boundaries and the
final SHA-256 checks the reconstructed file. One base per revision bounds replay
when a user opens old history. Keep all references inside the authorized document.

**Browser and cost checks.** A 4 MiB compression test took hundreds of milliseconds
on the main thread. We moved small saves to a worker and sent larger saves as binary
bodies for server processing. A deliberately stalled worker yielded to the complete
binary path after five seconds while Chromium kept drawing frames. Native attachment
downloads let the authenticated server reconstruct and verify a version without a
second browser-side file buffer or temporary export object.

Small same-document revisions shared an immutable archive object with an offset
manifest. Include the manifest in backups. Test a range read from the secondary
provider and a partial transfer before enabling staging cleanup. The production
receipt check found both copies verified before cleanup for every tracked editor
object in the initial catch-up. Existing history retained its original encoding.
