# Delivery rules for agent-built software

Practices that came out of building a production system with a coding agent. These are the
ones that changed outcomes, not the ones that sounded good.

---

## The closed-loop rule

A team shipped a tested API and discovered months later that nobody could
reach it from the product. The endpoint tests proved the wrong acceptance
criterion.

Choose the real consumer and show the promised result. A CLI can demonstrate
an invocation, exit code and output. A library can use a small downstream
program. A service can exercise an authorized request and a denied one.

One interactive product required each feature to include relevant migrations,
validated and authorized endpoints, a reachable screen, audit records, tests
for success and denial, and a click-by-click demo path. Incomplete changes
stayed in draft. Where a team ships an API or compatible migration first,
track that milestone separately from user-facing availability.

For a repeatable check, start with the same role and navigation as a real user.
Perform the action, reopen the record and confirm persistence. Repeat as a
restricted user and verify there was no unauthorized write.

## Deploy small and often

Use the approved release path and the required checks for the combined
candidate. If another publisher is active, hand off the tested revision,
confirm inclusion and recheck affected paths. Otherwise use the next safe
release window. Avoid competing publishers. Explain a blocking dependency
instead of silently leaving a user testing an older version.

See [execution](efficient-execution.md) for evidence reuse and bounded waits
and [release integration](parallel-agent-slices.md#integrate-into-the-active-release-candidate)
for coordinating the freeze. Time budgets are project decisions.

## Customer continuity is a release invariant

For uninterrupted checkout, treat a deployment-induced outage, stale chunk,
lost payment or interrupted checkout as a release blocker. See the
[open-tab experiment](../platform/customer-safe-deployments.md) for its scope
and the separate tests needed for migrations or provider authentication.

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

Authorize each protected operation on the server against the current policy.
One system resolved grants from the database on every request so revocations
took effect immediately. Test the revocation with an already-open session.

**Hiding a control is not disabling it.** An endpoint that answers is a way in. When a
capability is removed, remove the route — do not hide the button. When a whole surface is
restricted, refuse on every request to it, not in the UI.

Permissions as *data* — editable in an admin screen, effective on the next request with no
deploy — is worth the extra table. It is the difference between a five-minute change and a
release.

## Audit every state change

Define auditable transitions, retention and access rules. A typical append-only
event includes type, entity, actor, time and the permitted before/after fields.
A deletion summary alone cannot restore a row. Store the minimum authorized
recovery data separately when needed. Avoid copying credentials, private
messages or sensitive field values into logs. Decide explicitly which draft
and preference changes are security relevant.

## Deleting

Deletes should be **refused where something still points at the record**, with a reason a
person can act on:

- a supplier with orders against it → archive instead
- a product already ordered → mark inactive
- an order past draft → cancel it first

Those references carry what was quoted and promised; orphaning them makes the history
unexplainable afterwards.

Use the [shared confirmation pattern](../design/ux-patterns.md#confirmations).
A native prompt accepts translated text but its buttons are browser-controlled.
Name the object and consequence. For destructive cases ask for the record name
to be typed so the user checks the selection. Check authority separately.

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

Use the approved author identity and deployment principal. Ask if either is
unclear. A personal identity, service account or automation identity can be
appropriate under different attribution policies.

This went wrong in a way worth recording. An agent took the email from its own session
context and used it as the git author. That address happened to be registered to a
*different person's* GitHub account, so every commit in a new repository was publicly
attributed to a stranger.

- Compare the configured author and committer with project policy before the
  first commit. Session email and repository history alone cannot establish
  the intended identity.

- **Verify the attribution after pushing**, not just the local commit. GitHub matches the
  author *email* to an account; a local `user.name` of the right person means nothing if the
  email belongs to someone else:

  ```bash
  gh api "repos/OWNER/REPO/commits/$(git rev-parse HEAD)" --jq '{sha, author: .author.login, committer: .committer.login}'
  ```

- Follow the project's disclosure and co-author rules. Keep attribution and
  authorization to publish separate.

## Evidence over theory when debugging

The mistake worth naming: when a measurement disagrees with the person reporting the bug,
**the measurement is usually answering a different question.**

Server-side probes returned healthy 200s for hours while production was genuinely broken,
because the probe could not carry the state that caused it. The evidence that settled it was
the **browser's request headers**.

Compare the failing status, response and headers after redacting cookies,
credentials and personal data. A platform
error page and your application's error look identical to a user and are completely
different problems.

## Verify against the deployed thing

Unit tests on a local runtime are necessary and not sufficient. Layers they do not model —
edge caching, asset serving, challenges, WAF rules — are exactly where the surprising
failures live.

After deploying, verify the affected behavior on the real URL. A point check cannot establish uninterrupted availability. Retain monitoring for delayed callbacks and mixed versions. Twice this caught a bug the whole test suite
was happy about. Repeat when evidence changes or a rollout or monitoring policy requires it.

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
  everyone until corrected, including the super admin in that deployment** — grants are rows, not implications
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
