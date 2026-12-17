# Delivery rules for agent-built software

Practices that came out of building a production system with a coding agent. These are the
ones that changed outcomes, not the ones that sounded good.

---

## The closed-loop rule

For unattended delivery, also follow [usage-aware continuation](usage-aware-continuation.md):
keep working across verified phases while allowance and authorization permit.

**Scope.** The following merge checklist governed a data-backed interactive
product. For a CLI, library or service, use the real command or consumer as the
acceptance surface. Keep applicable permissions, audits and recovery checks.

**Every increment is a vertical slice: database → API → UI → tests, working end to end.**

No API-only increments. No frontend shells wired to nothing. When a change merges, a person
must be able to open the deployed app and *use* what was added.

A change is not mergeable unless it contains, together:

1. the migration, if the slice needs one
2. the endpoints, with validation and authorisation
3. the UI that exercises them, reachable from the navigation
4. audit events for every state change
5. tests covering the happy path **and** the permission boundary
6. a **demo path** in the description — the literal clicks that prove the loop

If it cannot be finished end to end, open a draft and stop.

**Why it matters more with an agent than without one.** An agent will happily produce a
beautiful API with no screen, or a screen wired to nothing, and both look like progress in
a diff. The closed-loop rule is what makes "done" checkable by a person rather than
inferable from a file listing.

*It gets violated quietly.* On one occasion the API and its tests shipped and the screen
never did — nobody noticed until the feature was needed months later. Check the loop, not
the ticket.

Follow [efficient execution](efficient-execution.md) for scoped development checks and
commit/environment-specific evidence. All required combined release gates still apply.

## Deploy small and often

**8 December workflow correction:** use one source/artifact-verified build, bounded job waits and a separate guarded cleanup path. See [the owner rule](efficient-execution.md#owner-rule-one-build-bounded-waits-separate-housekeeping). Activation safety remains blocking; expired-asset housekeeping must not hold a verified feature hostage.

**Owner update, 7 December 2026:** small tweaks must be done and deployed within ten minutes of the request. Follow the [strict small-tweak rule](efficient-execution.md#owner-rule-small-tweaks-ship-within-ten-minutes): focused affected checks, no routine full-suite reruns, no unrelated batching delays, one safe publisher, and a concrete blocker reported before the deadline if safe delivery is prevented. This exception takes precedence over blanket test/batching defaults for small tweaks; financial, authorization, draft and customer-continuity safeguards remain.

**If it is finished and green, get it into the next available release.** Do not leave usable
work in a branch while the user tests an older production build.

When a release candidate for the same application is already active, send the completed,
tested slice to its owner for a combined release when that meets the small-tweak deadline.
Otherwise coordinate the next safe prompt handoff and report any blocking publisher; do not
queue a finished tweak behind unrelated work without explaining the delay. The owner confirms inclusion and revalidates the combined tree before shipping. Do not
publish concurrently, bypass gates, or delay a ready candidate indefinitely for unfinished work.
See [active release integration](parallel-agent-slices.md#integrate-into-the-active-release-candidate)
for the commit handoff, freeze and verification rules.

With no active candidate, ship the small verified slice through the normal approved path.

## Customer continuity is a release invariant

Owner requirement (5 December 2026): **deployment must never cause a customer-facing outage,
checkout interruption, missing asset, stale-chunk import failure or lost successful payment.**
Treat a demonstrated violation as a release blocker, not an acceptable deployment window.
This is an engineering acceptance requirement, not a claim that external providers cannot fail.

- Keep the last healthy release serving until the complete candidate and its assets pass the
  approved release gates. One release owner publishes; never delete/recreate the live service,
  take it offline, or bypass deployment guards to speed up a release.
- Publish immutable versioned assets before activation and retain prior JS/CSS/fonts needed by
  open tabs under the project's retention policy. Verify exact current and retained asset bytes;
  a missing asset must return a real 404, never an HTML fallback masquerading as JavaScript.
- Keep APIs and database migrations compatible with old and new clients during rollout. Use
  expand/contract changes; defer destructive cleanup until old clients no longer depend on it.
- Verify an already-open customer session can continue across a release, including lazy tools,
  roster and payment-result screens. Contain optional chunk failures locally and preserve draft
  data and a provider-confirmed payment outcome; never encourage a second charge after a UI error.
- Payment confirmation cannot depend on the customer keeping a tab open. Signed webhooks must
  persist their admission/outcome durably with idempotent financial writes, truthful acknowledgments
  and retryable transient failures. Reconciliation must compare provider state with the canonical
  receipt, refund, ledger and item allocation; escalate ambiguous or staff-voided money for an
  audited correction instead of silently overwriting history or charging again.
- Check the live customer hosts, APIs, old-tab assets and protected boundaries immediately after
  publication. Halt or roll back the runtime on a regression while retaining compatible data and
  immutable financial/audit history. Record the exact build, checks and any unverified limitation.

## Plan before building, especially when the request is large

For anything with commercial consequences, write the design first and get it agreed. The
agent will otherwise start coding the first plausible interpretation, and the wrong shape is
expensive to unwind.

The corollary: when the plan says *don't build this yet*, don't build it. A request to "add
X to the scope" is a documentation task.

## Integrate, don't invent

Check the dependencies you already have, then the platform's built-ins, then the ecosystem.
Custom code is for your actual business logic.

Two honest exceptions, both worth stating out loud when you take them:

- **Bundle cost.** Pulling ~200 kB gzipped for four simple shapes is a specific technical
  reason to draw them yourself.
- **Contract fidelity.** When you must be byte-compatible with an existing system, use its
  format, not the standard one you would have chosen.

## Never invent crypto, auth or token signing

Ever. Use the library. If the library's model does not fit yours, bridge them deliberately
from one source of truth — do not hand-mint sessions or roll a signature scheme.

## Authorise on the server, always

Every protected route resolves permissions per request from the database. Never hardcode a
role check, never trust the client.

**Hiding a control is not disabling it.** An endpoint that answers is a way in. When a
capability is removed, remove the route — do not hide the button. When a whole surface is
restricted, refuse on every request to it, not in the UI.

Permissions as *data* — editable in an admin screen, effective on the next request with no
deploy — is worth the extra table. It is the difference between a five-minute change and a
release.

## Audit every state change

`event_type`, `entity_type`, `entity_id`, `actor`, `before`, `after`. Append-only.

Record the **whole row** before a delete, not a summary. That is what makes an undo feature
possible later without any new plumbing — the information was there all along.

Do not audit scratch state (drafts, chat threads, UI preferences). It buries the events that
matter.

## Deleting

Deletes should be **refused where something still points at the record**, with a reason a
person can act on:

- a supplier with orders against it → archive instead
- a product already ordered → mark inactive
- an order past draft → cancel it first

Those references carry what was quoted and promised; orphaning them makes the history
unexplainable afterwards.

And **replace the browser's `confirm()`.** It is untranslatable, unstyleable, blocks the
tab, and reads identically whether you are removing a thumbnail or deleting a supplier —
which trains people to dismiss it unread. Separate the description from the consequence, and
for the destructive cases ask for the record's name to be typed. That is not security; it is
a moment to notice which record is actually selected.

## Undo, if you build it

- Reverse **exactly one** recorded change
- **Never build SQL from audit data.** Table and column names come from an allow-list, never
  from the stored blob. An audit row is data; treating it as code turns an undo button into
  arbitrary SQL
- **Refuse when the world has moved on** — if anything has changed that record since,
  reversing would silently discard it
- An undo is itself a change, audited, and cannot itself be undone
- Restrict it to its own permission: re-creating a deleted record and overwriting current
  values are different authority from editing

## Commit and deploy as the human, and ask who that is

**Always ask for the author identity before the first commit. Never commit or deploy as
Claude, as an agent, or as an address you inferred from context.**

This went wrong in a way worth recording. An agent took the email from its own session
context and used it as the git author. That address happened to be registered to a
*different person's* GitHub account, so every commit in a new repository was publicly
attributed to a stranger.

The rules that follow from it:

- **Ask.** "What name and email should the commits use?" is one question and it costs
  nothing. An email visible in a tool's configuration is not necessarily the one the person
  commits under.
- **Match the existing repo.** `git log --format='%an <%ae>' | sort -u` tells you the
  identity already in use. Prefer it over anything you were told elsewhere.
- **Verify the attribution after pushing**, not just the local commit. GitHub matches the
  author *email* to an account; a local `user.name` of the right person means nothing if the
  email belongs to someone else:

  ```bash
  gh api repos/OWNER/REPO/commits --jq '.[] | {author: .commit.author.email, github: .author.login}'
  ```

- **Never add agent co-author trailers or agent-attributed commits** unless the person has
  explicitly asked for them.
- The same applies to deployments, releases and anything else that carries a name. It is
  the human's work and the human's account.

## Evidence over theory when debugging

The mistake worth naming: when a measurement disagrees with the person reporting the bug,
**the measurement is usually answering a different question.**

Server-side probes returned healthy 200s for hours while production was genuinely broken,
because the probe could not carry the state that caused it. The evidence that settled it was
the **browser's request headers**.

So: ask for the actual failing request early — headers, response body, status. A platform
error page and your application's error look identical to a user and are completely
different problems.

## Verify against the deployed thing

Unit tests on a local runtime are necessary and not sufficient. Layers they do not model —
edge caching, asset serving, challenges, WAF rules — are exactly where the surprising
failures live.

After deploying, check the real URL **once**. Twice this caught a bug the whole test suite
was happy about. Do not poll the live endpoint or re-check unchanged state afterwards.

Where behaviour depends on a layer the tests cannot model, **pin the invariant rather than
the behaviour**: assert the file does not exist, assert the route is absent.

## Keep an issue log with blast radius

A changelog says what shipped. An issue log says **what broke, why, and what the fix could
break next** — which is the part that saves time later.

One file in the project, newest first, an entry whenever something costs more than an hour
or a fix touches shared code:

> **Symptom → cause → fix → blast radius → how it was verified.**

**Blast radius is the field people skip and the one that pays.** Write down what the fix
touched and what depends on it. Real examples:

- A permission key referenced in code but missing from the permissions table **403s
  everyone forever, including the super admin** — grants are rows, not implications
- Renaming a build entry file silently restores a bug that only appears on one hostname's
  root path
- Adding a new audit event name quietly changes what an undo feature will refuse
- Widening a function's signature breaks callers that a typecheck catches, but changing its
  *normalisation* (lowercasing, trimming) breaks comparisons that nothing catches

Then keep a short table of **"if you touch X, also check Y"** for the shared modules. The
expensive failures are rarely local mistakes; they are distant consequences.

Two files is the right split when work spans projects: platform traps in a portable
document that travels, and project-specific dependencies in the repo they belong to.

## Write down what cost you time

Every non-obvious cause, in a document that travels: symptom → cause → fix. Include *why it
was hard to find*, because that is the part that saves the next person an afternoon.

Link it from wherever an agent starts reading, so it is hit before debugging rather than
after.

## Chained deploys: never let a pipe mask a gate

A merge → pull → build → deploy chain joined with `&&` is only as safe as each step's exit
code. Piping a gating command into `tail`/`head`/`grep` (`gh pr merge … | tail -2`) replaces
its exit code with the filter's — a failed merge printed "no pull requests found", the chain
continued, and it **redeployed the previous build**. Rules: `set -o pipefail`; merge by PR
*number*, not branch name (a PR is not always findable by branch the second after it is
created); write long outputs to a file and check `$?` explicitly; and once per deploy, verify
the live version endpoint equals the stamp you committed — that check is what caught it. Do
not repeat that check while nothing has changed.

## Verify a vendor's "free" claim from THEIR docs before committing to it
The original vendor and date were not recorded here. The price below is historical and requires a new quote.

"Free tier" routinely does not mean "free API". A tracking vendor's free plan advertised everything,
but the API + webhooks were a paid ($59/mo) feature — the free plan was dashboard-only. Cost: a wrong
integration built and thrown away, plus lost trust. Rule: before choosing a third-party service,
confirm from the VENDOR'S OWN current docs that the specific capability you need (API access, webhooks,
the volume) is on the tier you will actually use — never trust a roundup, a summary, or another agent's
claim. Prefer first-party / carrier-direct free APIs over an aggregator's marketing "free".
