# Customer-safe deployments, refresh and asset retirement

A healthy new checkout can hide a broken old tab. A route the customer has
never opened still needs its old JavaScript dependencies. Test the transition
itself with a noncharging fixture.

<a id="open-team-pay-across-a-deployment--verified"></a>
## Reproduce the open-tab test

1. Open an unpaid checkout on release A. Select one item and edit fictional
   contact details. Record the amount, paid count, selected IDs and loaded
   entry filename. Leave one lazy feature unopened.
2. Publish B through the guarded release path. Verify B in a fresh tab and
   compare the old tab with its original state before interacting with it.
3. Open the unused feature on A. Compare the fetched chunk with A’s manifest
   and bytes. Request a nonexistent chunk and expect an actual 404. An HTML
   fallback with status 200 fails the check.
4. If the browser detached during activation, restart the experiment with a
   newly observed predecessor tab. A tab opened after deployment proves only
   the fresh path.

**Observed on 6 December 2026.** The item, fictional payer details, amount,
0/2 paid count and prior entry filename survived. The size guide loaded for
the first time afterward. An earlier detached tab was excluded.

All 27 GET-only live checks passed: current assets, predecessor chunks absent from the new candidate, an earlier checkout chunk, version reads on four hosts, genuine missing-asset 404s, protected staff API 401 and health. No agreement, payment preparation, charge, OTP, order/roster mutation or customer message was submitted as QA. This is an unpaid-details/selection continuity test, not a real 3DS/provider transaction test.

Focused evidence: 62 Worker/routing/checkout checks, 29 client/update/handoff checks, 90 actual-SDK/privacy/retention Node checks with zero skips, types/build/budgets, and clean plus seeded 194-migration integrity. Separate local migration guard/upgrade checks passed 12 cases. Not a full-regression claim. A detached earlier browser tab was not used as successful rollout evidence; the verified fresh tab was established before publication and compared afterward.

## Automatic refresh — two-hour minimum, at a safe point

The case study used a two-hour grace period after retirement, replacing proposed seven-day and 30-minute intervals. Choose the interval from your client lifetimes and recovery contract. The server tracks retirement; clients identify their embedded build, not the version returned by their first network poll. Known supported clients receive a fresh deadline from the uncached version endpoint. Missing, invalid or unavailable support data does not force a speculative reload.

- Refresh automatically when required and safe. There is no Later, close, backdrop or Escape dismissal for the mandatory gate. A failed save pauses rather than discards work; the copy says saving could not be confirmed and the page has not refreshed.
- Hold reload during provider preparation/confirmation/authentication, guarded dirty work, saving and open house dialogs. Keep Save/Discard/provider controls usable while held. An expired client checks support before beginning new provider preparation.
- Before refreshing, checkpoint supported server drafts with owner/revision fencing. Preserve only nonfinancial checkout inputs and selected IDs in a 10-minute, one-tab handoff keyed by a hash of the pay-link/account scope. Restore under that same scope, consume once, and recalculate financial data from the server. Do not persist card fields, client secrets, CAPTCHA tokens, prices, attempt authority or agreement acceptance.
- Keep the save/reload coordinator in the entry bundle. Lazy presentation is optional. A deleted update-dialog chunk must not strand an inert old app or prevent eager safe recovery. Fence start/end payment races and unmounts while asynchronous saves finish.

Native local synthetic tests verified payment hold→safe release→automatic reload with the exact draft restored; failed preservation stayed open; a genuinely failed presentation import did not prevent eager save/reload. No real charge was used. The behavior covered staff, partner, customer and chat shells sharing the update coordinator. Separately deployed applications and independent iframe apps require their own adoption; do not claim that a shared prose policy injects new behavior into their old bundles.

## Retired asset cleanup — minimum is not proof of inactivity

Archive immutable, content-hashed public code/style/font/model assets and verify their bytes/dependency closure **before** runtime activation. Old tabs use the retained R2 fallback when the current asset manifest lacks their chunks. Never turn a missing JavaScript URL into SPA HTML 200. HTML/API responses, source maps, uploads and private artwork are not public release assets.

**Revised rollout, 8 December 2026.** [Separate housekeeping](../process/efficient-execution.md#owner-rule-one-build-bounded-waits-separate-housekeeping) supersedes the 6 December schedule below. Verify assets, rollback protection, live continuity and activation records during release with zero deletion. Run expired-asset inventory and deletion separately through the guarded cleanup path. Verify current and rollback IDs again under the publisher lock. Defer cleanup when uncertain.

These retention safeguards applied to the original rollout and must survive that separation.

1. Protect current and immediate rollback releases, all references from retained/unexpired/actively leased manifests, and shared assets. A first observation starts a full grace period; old build timestamps never shorten it.
2. Only known protocol-aware releases past the two-hour grace can qualify. The original publisher considered at most 200 eligible objects per successful publication. In a separate cleanup job, keep a bounded batch and use a durable sweep cursor to prevent already-removed objects starving later candidates. Recheck the active build and referencing leases before deletion and verify deletion afterward. Retain the small receipt manifests as provenance. An older provider rollback requires restoring/certifying its full asset set first if its nonpayment assets have been reclaimed.
3. **Pin the exact full transitive Pay/PaymentResult graph across all receipts**, even without a heartbeat. A phone can freeze longer than the lease while provider authentication is unresolved. Browser silence is not proof the payment finished. Do not remove this protection without a separately verified authoritative safe-retirement design.
4. Legacy bundles without this update protocol remain pinned: a new server cannot retroactively install an automatic refresh mechanism into an already-running old customer bundle. Independent chat and viewer asset families are deletion-exempt until their own activation/rollback roots are indexed.
5. Malformed/incomplete inventories, corrupt lifecycle/lease metadata, unknown publication state or failed verification stop cleanup. A published Worker plus failed cleanup must be reported as such; do not blindly deploy again thinking nothing was published.

Initial live run: 61 receipts, 60 legacy receipts pinned, 177 payment dependency assets protected, **0 eligible/0 deleted**. No production deletion was invented for the test. Aged local fixtures positively verified deletion of exclusive eligible assets and preservation of current/rollback/shared/leased/payment/independent assets. That original run coupled reclamation to publication. The two-hour grace is only an eligibility floor. Browser/edge immutable caches can outlive R2 origin reclamation; this is storage cleanup, not remote privacy erasure.

The [R2 REST list path](https://developers.cloudflare.com/api/resources/r2/subresources/buckets/subresources/objects/methods/list/) has no trailing slash. In this integration the last short page could omit `result_info`. Require a valid advancing cursor when truncated and reject contradictory or ambiguous completion metadata. The actual API behavior was verified read-only, and full ambiguous pages fail closed. Restrict deletion to receipt-member public asset keys, never a broad bucket lifecycle expiry that can erase live shared code or uploads.

## Database migration downtime — what is and is not established

This rollout had **no new migration**. Passing its open-tab test does not measure live D1 migration downtime.

The rollout used these safeguards — latest-main ancestry; a read-only production migration-name guard before publishing; refusal on missing migrations or unreadable production; deliberate reviewed migration application separately; clean and populated local upgrade tests with retained inventory/audit/receipt evidence, close/reopen integrity and foreign-key checks. The reviewed examples added operations and indexes without removing checkout fields. Guard comparison is by filename, not a checksum of historical SQL or proof of every live schema contract; unknown applied names currently warn. There is no automatic destructive-DDL classifier or complete old-client/new-server compatibility matrix.

An individual D1 database processes queries serially. Excess requests may queue or fail as overloaded. A large index build, table rebuild or data update can delay customer reads even when the schema change is additive. See [D1 concurrency and limits](https://developers.cloudflare.com/d1/platform/limits/) and [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/). A local fast run is not a production latency measurement.

For every migration-bearing release:

- Expand first: add compatible tables/columns/indexes while the currently serving Worker still works. Test old clients against the expanded schema and new code against realistic populated data before activation. Historical migration files are immutable.
- Separate large data backfills into bounded idempotent batches. Rehearse expensive DDL against representative volume; record duration, concurrent request latency/errors and preserved financial aggregates. Do not run an unmeasured hot-table rebuild and call it zero downtime. If it cannot satisfy the continuity budget, resolve the architecture/operational decision before applying it.
- Apply reviewed compatible migrations, confirm the production schema, then publish code. Defer destructive contraction until retained clients and provider callbacks no longer need it. The filename guard alone cannot establish that compatibility.
- Keep signed callback admission, retries and idempotent receipts/refunds/ledger/item allocations independent of the browser. Reconcile provider state rather than retrying a charge to repair a display discrepancy.
- Rollback the runtime while preserving compatible data. A [Worker rollback](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/) does not roll back D1. Do not automatically restore the database or rewrite financial history: a database restore can erase successful post-checkpoint payments and requires explicit recovery/reconciliation planning.

The conclusion is bounded: deployed checkout continuity and conservative retirement passed the stated tests; **universal zero D1 lock/queue latency was not established**. The customer-continuity requirement remains release-blocking. Preserve exact evidence and report an unverified edge honestly instead of weakening a gate or claiming third-party uptime guarantees.

Related: [delivery rules](../process/delivery-rules.md#customer-continuity-is-a-release-invariant), [Cloudflare platform scars](cloudflare-workers.md), and [fast data hydration](fast-data-hydration.md).
