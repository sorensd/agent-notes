# Agent Notes

[System design library](engineering/system-design/README.md) · [Storage](engineering/system-design/storage.md) · [Media](engineering/system-design/media.md) · [Chat and calls](engineering/system-design/realtime.md) · [Cloudflare caching](engineering/system-design/cache.md) · [Data](engineering/system-design/data.md)

**Debug once. Teach every agent.**

An engineering field guide for **Claude Code, Codex, OpenCode and people who review their work**.
One skill routes an agent from a symptom to a past failure, the assumption that broke
and a regression test for the next change.

**[Explore the interactive guide](https://sorensd.github.io/agent-notes/)** · **[Compare agent runs](https://sorensd.github.io/agent-notes/#benchmarks)** · [Search by symptom](#field-notes) · [Browse the handbook](#handbook) · [Agent routing](#agent-routing)

**Reuse a decision before designing its replacement.** Start with the
[decision table](#decisions-to-reuse), keep the regression test and
[record the next lesson](process/lessons.md). For a new project, use the
[starter](project-starter.md) and [implementation plan](templates/implementation.md).

**New here?** Try the [revoked permission incident](#the-test-we-wish-we-had-written).
A passing fresh install hid a broken upgrade. The first proposed fix could restore
access someone had deliberately removed.

## Contents

- [Install](#install) and [find a skill](#find-a-skill-for-your-stack)
- [Benchmark results](#what-happened-in-our-first-benchmark)
- [Find your failure](#find-your-failure) and [field notes](#field-notes)
- [Agent routing](#agent-routing) and [project setup](#wiring-it-into-a-project)

## Install

With Node 22+, npm and Git, run this from your project directory. It sets up
Codex, Claude Code and OpenCode v2 across projects and caches screened public
references for the current stack. Use `--offline` to skip reference downloads.
When you switch projects, the next online lookup saves matching references for
offline use across projects. Each lookup checks them again. No reinstall is needed.
Fresh matches reuse local files for six hours. In [live Django and Rust tests](INSTALL.md#online-lookup-benchmark),
repeat lookups took 63–68 ms at the median with zero network requests.
See also the [12,000-reference offline benchmark](INSTALL.md#automatic-reference-loading).

```sh
npx github:sorensd/agent-notes
```

Start a fresh session and ask an engineering question. The instructions tell the
agent to detect the stack and screen relevant references on each new task.
OpenCode v2 also gets a prompt reminder. Clients control instruction loading
and tool access. [Choose clients, inspect changes or uninstall](INSTALL.md#one-command).

Try this on a diff.

> Use Agent Notes to find a past failure that could happen in this change.
> Cite the section. What assumption differs here? Write one test that would
> catch the bug. If there’s no close match, say so.

[Manual setup](INSTALL.md) · [Inspect the skill](SKILL.md) · [Use the handbook without installing](#start-here)

## Find a skill for your stack

[Search the skill directory](https://sorensd.github.io/agent-notes/#skills) or let
Agent Notes detect the stack in your project. The original 24 handbook picks have
a separate filter. The community index follows repositories found through
[VoltAgent](https://github.com/VoltAgent/claude-code-skills), [skills.sh](https://skills.sh/)
and GitHub. Run a fresh search for a technology even when the local detector
doesn't know its name.

```sh
node scripts/find.mjs --project ../my-app --discover
node scripts/find.mjs --search "Django"
```

These examples run from a clone. [Installed paths and privacy controls](INSTALL.md#skill-finder)
cover local-only matching and exactly what online discovery sends.
Community skills qualify automatically. On each lookup Agent Notes verifies the
pinned file, scans the full text and loads up to two matching excerpts without
a confirmation step. Rejected files stay out of context. Approval covers the
excerpt alone and grants no permission to run scripts or install packages.

[Latest index](https://sorensd.github.io/agent-notes/community.json) · [Refresh runs](https://github.com/sorensd/agent-notes/actions/workflows/catalog.yml)

## What happened in our first benchmark

In one paired Codex review of six synthetic incidents, two independent AI graders
gave the unaided answers **13/24** each. With handbook lookup they scored
**19/24** and **20/24**. The assisted review took 39.1 seconds versus 19.5.
On a separate, fully specified coding task Codex passed **97/97** checks in both
conditions, twice. The incident questions came from this handbook. These small
tests measure coverage of specific lessons. They cannot establish a general uplift.

**Can the agent find the right lesson?** On nine synthetic variations of the
worked examples, title search found six intended notes in its first two results.
The offline lookup found nine and returned no matches for three unrelated tasks.
The twelve decision arrays totaled 3,183 UTF-8 bytes. These are development
cases. [Run the comparison or supply fresh incidents](process/lessons.md#check-retrieval-separately).
Count a prevention only when a decision changed the work and the same regression
check failed before the fix and passed after it.

[Read the prompts, outputs and limitations](https://github.com/sorensd/agent-notes/tree/main/bench) · [Inspect the scorecard](https://sorensd.github.io/agent-notes/#benchmarks)

## The test we wish we had written

**Every test passed. Every route in the new module returned 403 for existing installations.**

The test database started empty. Production already had roles with grants. The seeder
skipped those roles to protect manual edits, which meant nobody got the new permission.

One tempting fix was to seed a permission whenever nobody held it. We tried that
rule in a small replay. It restored access an administrator had deliberately revoked.

| Start with | Run | Assert |
|---|---|---|
| Last release’s role data | Apply the approved migration | Only the intended roles gain access |
| A successful upgrade | Revoke the last grant and rerun initialization | The grant stays revoked |

[Read the investigation](platform/cloudflare-workers.md#a-release-test-must-start-from-the-previous-releases-data-2026-09) · [See the upgrade test strategy](testing/strategy.md)

From a clone of this repository, reproduce the revocation case, a lost SQLite
update and a stock reservation under insufficient inventory with disposable in-memory data.

```sh
python3 scripts/examples.py
```

## Find your failure

| What you see | What to investigate |
|---|---|
| [A warm document responded in 143 ms, yet a fresh checkout read took over five seconds](platform/fast-data-hydration.md#a-fast-shell-can-still-hide-a-five-second-checkout) | Trace what the browser waits for after the document arrives. |
| [A typed import risks losing line 101](engineering/coding-agent-instructions.md#strict-typescript-passed-while-an-import-could-silently-lose-lines) | Follow pagination inside each order and compare the actual line IDs. |
| [Closing a WebSocket triggers an exception](platform/cloudflare-workers.md#hibernation-api-do-not-echo-a-received-close-code-1005-back-to-the-socket) | Reproduce a close without a status and check how the runtime handles 1005. |
| [Another agent’s changes appear in your worktree](process/parallel-agent-slices.md#scar-git-stash-is-shared-across-all-worktrees-of-a-repo) | Inspect the shared stash before attempting recovery. |

[More field notes](#field-notes) · [Start a project](project-starter.md) · [Run an agent on a bounded task](process/agent-first.md) · [Official platform skills](platform/README.md)

## How the skill works

The [routing table](SKILL.md) directs the agent to the relevant files for the task.
The instructions ask it to check whether the old constraints still apply, carry the
failure into a new test and explain any departure from the earlier decision.
You can use the same procedure in a human review.

**Agent Notes grows only through real engineering work.** Every new lesson must
trace back to something someone observed, investigated and verified. Earlier
reference material and project preferences are historical context. A plausible
example, a vendor survey or a general guideline cannot establish experience. Verify changing APIs against the
deployed version and linked primary source. A project-specific rule applies in its
original scope.

[Compare runs with and without the skill](https://sorensd.github.io/agent-notes/#benchmarks) · [Review historical editions and preservation checks](CONTRIBUTING.md#preservation-check) · [Record your own failure](process/knowledge.md#minimum-incident-record)

## Before deciding how to build it

1. **Find the earlier decision.** Search by the task and the symptom. Start with the
   [original rules](#agent-routing) and the [field notes](#field-notes).
2. **Reuse what worked.** Read the failure, the misleading evidence and the fix together.
   Reuse the existing component, design or workflow when the constraints match.
3. **Keep the regression check.** Put the earlier failure into the acceptance criteria.
   Prove the new work survives the same conditions that broke it last time.
4. **Explain any departure.** Identify the changed constraint and the evidence. Preserve
   the original decision and its safeguards. Record new findings when verified.

## Start here

| I want to… | First read | What to take away |
|---|---|---|
| Start a project | [Project starter](project-starter.md) | Requirements, ranked choices, an [implementation plan](templates/implementation.md) and a local baseline |
| Change existing code | [Coding rules](engineering/coding-agent-instructions.md) | Where to integrate and when custom code earns its cost |
| Design a screen | [Required use-case table](design/ui-library-ecosystem.md#7-generation-is-use-case-aware--name-the-use-case-first) | What belongs first and what could go wrong |
| Diagnose a report | [Evidence over theory](process/delivery-rules.md#evidence-over-theory-when-debugging) | A measurement that matches the user's experience |
| Ship a change | [Delivery](process/delivery-rules.md) and [execution](process/efficient-execution.md) | A working journey, verified release and preserved safeguards |

## Decisions to reuse

| When building… | Carry this decision forward | Regression check |
|---|---|---|
| An edit form | [Save the header and lines together](design/ux-patterns.md#saving-form-edits-hold-row-actions-apply) | Blur a field and discard. No published fields should change. Discard the matching draft. A discrete row action follows its own audit rule. |
| A selectable table | [Replace the column headers with the shared selection bar](design/ux-patterns.md#selection-the-bar-lives-in-the-table-header) | Select across rows, clear selection and check that sortable headers return. |
| Private previews | [Identify the file, not just its revision](platform/fast-data-hydration.md#several-artwork-files-in-one-revision-must-not-share-one-thumbnail-key) | Two files in one revision must stay distinct. A warm cache must still deny revoked access. |
| A new permission | [Upgrade from the previous release's data](platform/cloudflare-workers.md#a-release-test-must-start-from-the-previous-releases-data-2026-09) | Upgrade populated roles twice. Revoke the last grant and prove it stays revoked. |
| A media pipeline | [Prove the gap before building a dispatcher](engineering/ffmpeg-backfill.md#before-writing-a-dispatcher) | Try one awkward private input on the existing service. Check first view, repeat view, stale data and denial. |
| A release | [Protect fixes already live](platform/fast-data-hydration.md#a-second-deployment-can-silently-undo-a-verified-speed-fix) | Reject the stale branch and verify the exact integrated build and the earlier fix. |

## Field notes

| What happened | Where the investigation led |
|---|---|
| D1 reads rose while query volume fell | [Check the inner loop and measure one source before restarting](platform/cloudflare-workers.md#d1-rows-read-rise-while-query-volume-falls) |
| A small search worked, a full page returned 500 | [The secondary tag query exceeded the binding limit](platform/cloudflare-workers.md#full-pages-fail-with-http-500-while-small-searches-work) |
| A fast short benchmark hid an hour-long processing path | [The benchmark skipped the slow path](engineering/ffmpeg-backfill.md#the-benchmark-skipped-the-slow-path) |
| A form reported changes before anyone typed | [Autofill, draft ownership and genuine edits](design/ux-patterns.md#unsaved-changes-tracking-and-the-autofill-problem) |
| The document arrived quickly, the checkout read took five seconds | [Follow the work after the shell appears](platform/fast-data-hydration.md#a-fast-shell-can-still-hide-a-five-second-checkout) |
| Shopify returned the original image after a width change | [Recheck the image object and decoded dimensions](platform/shopify.md#cdn-image-sizing-does-not-work-on-files-paths) |
| An open checkout survived a deploy | [What the test established and what remained untested](platform/customer-safe-deployments.md) |
| Browser closed with 1005 and the handler failed | [Distinguish hibernation callbacks from ordinary close events](platform/cloudflare-workers.md#hibernation-api-do-not-echo-a-received-close-code-1005-back-to-the-socket) |
| A 101-line order could lose its last item in review | [Follow nested pagination and retain currency](engineering/coding-agent-instructions.md#strict-typescript-passed-while-an-import-could-silently-lose-lines) |
| A revoked grant returns in a seed replay | [Distinguish an empty grant set from an unapplied migration](platform/cloudflare-workers.md#a-release-test-must-start-from-the-previous-releases-data-2026-09) |
| A stash appears in a different worktree | [Worktrees share the stash](process/parallel-agent-slices.md#scar-git-stash-is-shared-across-all-worktrees-of-a-repo) |
| A browser gets 403 where a bare request succeeds | [Separate origin validation, session state and edge rejection](platform/cloudflare-workers.md#17-better-auth-specifics-worth-knowing) |
| Originals replicated while editor history stayed in staging | [Trace archive receipts and verify version bytes](platform/cloudflare-workers.md#originals-replicated-while-editor-history-stayed-in-staging) |
| A one-word edit stores another complete file | [Delta storage, content-defined blocks and verified downloads](platform/cloudflare-workers.md#delta-storage-for-small-edits-in-large-files) |
| A live replica also needs to survive deletion | [Use verified versions for immediate fallback and recovery](infrastructure/recovery.md#a-live-replica-also-needs-to-survive-deletion) |
| Backup slices finish with zero bytes uploaded | [Send sealed packs during capture](infrastructure/recovery.md#snapshot-advances-but-archive-uploads-stay-at-zero) |

[Compare the failures across stacks](core/principles.md)

## Handbook

| Area | Guides |
|---|---|
| Foundations | [Universal principles](core/principles.md) · [Coding instructions](engineering/coding-agent-instructions.md) · [Architecture records](process/knowledge.md) |
| Design | [Screen patterns](design/use-cases.md) · [UI ecosystem](design/ui-library-ecosystem.md) · [Frameworks](design/framework-selection.md) · [Design systems](design/design-system.md) |
| Interaction | [UX patterns](design/ux-patterns.md) · [Generate](design/generating-ui.md) · [Refactor](design/design-refactor.md) · [Accessibility](frontend/accessibility.md) · [Mobile](mobile/offline.md) |
| Services | [API versions](engineering/api-versioning.md) · [Jobs and queues](backend/services.md) · [SQL and concurrency](databases/transactions.md) · [Media backfills](engineering/ffmpeg-backfill.md) |
| Access | [Closed sign-in](engineering/closed-sign-in-otp.md) · [Roles and capabilities](engineering/roles-vs-capabilities.md) · [Cross-host sessions](engineering/cross-host-impersonation.md) · [Identity checks](security/identity.md) · [Security review](security/review.md) |
| Commerce | [Payments and reconciliation](commerce/payments.md) · [Shopify themes](platform/shopify.md) · [Checkout continuity](platform/customer-safe-deployments.md) |
| Operations | [Testing](testing/strategy.md) · [CI and hosting](infrastructure/releases.md) · [Monitoring and recovery](infrastructure/recovery.md) · [Workers](platform/cloudflare-workers.md) · [Data loading](platform/fast-data-hydration.md) |
| Intelligence | [Metrics](ai/data-intelligence.md) · [Automation](ai/agentic-operations.md) · [Retrieval and evaluations](ai/retrieval-and-evaluation.md) · [Search and AI visibility](seo/discovery.md) |
| Delivery | [Delivery rules](process/delivery-rules.md) · [Efficient execution](process/efficient-execution.md) · [Parallel work](process/parallel-agent-slices.md) · [Model routing](process/multi-model-orchestration.md) |
| Agent workflow | [Tooling](process/skills-and-tooling.md) · [Continuation](process/usage-aware-continuation.md) · [Chat messages](process/messages-for-chat-apps.md) · [Handoffs](process/knowledge.md) |

The [design system](design/design-system.md) shows how to adapt an existing interface using the target product’s own design constraints.

### Platforms and official skills

[Cloudflare](platform/cloudflare/README.md) · [Shopify](platform/shopify/README.md) · [Vercel](platform/vercel/README.md) · [AWS](platform/aws/README.md) · [Supabase](platform/supabase/README.md) · [Stripe](platform/stripe/README.md) · [Expo](platform/expo/README.md) · [Firebase](platform/firebase/README.md)

Each [platform guide](platform/README.md) connects the task to the official catalog,
the relevant local notes and a check to run in the intended environment.

## If you are a human, start here

Start with the question you need to answer.

| Read | What you’ll learn |
|---|---|
| **[The closed-loop rule](process/delivery-rules.md)** | Every increment works end to end. Also: how to debug when your measurements disagree with the person reporting the bug — usually because they answer different questions. |
| **[Integrate before authoring](engineering/coding-agent-instructions.md)** | When to reach for a library and when not to, and the page-type rule that stops every project looking like the same dashboard. |
| **[Name the use case first](design/ui-library-ecosystem.md)** | The UI ecosystem in five layers, what "futuristic" does and does not mean, and a table of thirteen use cases with the density, motion budget, required states and slop signal of each. |

---

## The full index

### Engineering

| Note | What it covers |
|---|---|
| [coding-agent-instructions](engineering/coding-agent-instructions.md) | Choosing between reuse and new code, defining a screen or checking an import for missing lines. |
| [implementation-reference](engineering/implementation-reference.md) | The detailed original choices behind the short coding guide. |
| [lesson capture](process/lessons.md) | Record a lesson and check whether it prevented a repeat. |
| [api-versioning](engineering/api-versioning.md) | Why `/api/v1` belongs in the path from the first endpoint — path vs header, what stays unversioned, how retirement is announced. |
| [roles-vs-capabilities](engineering/roles-vs-capabilities.md) | Roles for staff (few, fixed, a matrix); capabilities plus membership standing for external parties (data, N kinds, permissions computed per request, server-enforced). |
| [cross-host-impersonation](engineering/cross-host-impersonation.md) | "Log in as" across two hosts that share no cookie: a hash-only single-use grant, no token in any URL, and the auth library's own session primitives. |
| [closed-sign-in-otp](engineering/closed-sign-in-otp.md) | Closed membership and audience-specific authentication. Compare code-only access with separate staff and customer factors. Check bootstrap, route allowlists, library masking and lockout risks. |
| [ffmpeg-backfill](engineering/ffmpeg-backfill.md) | Why using FFmpeg still reinvented a media service; check the need before tuning decodes and uploads. |

### Process

| Note | What it covers |
|---|---|
| [delivery-rules](process/delivery-rules.md) | Verifying a release or investigating a report that the team cannot reproduce. |
| [parallel-agent-slices](process/parallel-agent-slices.md) | Fanning out agent slices in worktrees: reserve migration numbers, name the always-conflicting files, exclude worktrees from tests, stalled coordinators, rebase small onto big, gate and ship without masking a failure. |
| [multi-model-orchestration](process/multi-model-orchestration.md) | One senior orchestrator, many worktree agents on cheaper tiers, the repo as the bus: model routing by task type, the brief as the interface, handoffs over chat, spawned vs separate chats, and the first night's scars (worktree base ref, `pnpm ci` shadowing, gated merges). |
| [skills-and-tooling](process/skills-and-tooling.md) | Choosing a technology means finding its skills too — and never install a skill unsighted. How to scan one, how to read its noise, and whether a big harness earns its keep. |
| [usage-aware-continuation](process/usage-aware-continuation.md) | Resuming interrupted work safely when a job or session hits a limit. |
| [messages-for-chat-apps](process/messages-for-chat-apps.md) | Copyable status updates and client replies: one code block, the target app's own formatting, and a clear done / running / next structure. |
| [efficient-execution](process/efficient-execution.md) | Deciding which test evidence can be reused, avoiding duplicate builds or coordinating a handoff. |

### Platform

| Note | What it covers |
|---|---|
| [cloudflare-workers](platform/cloudflare-workers.md) | Field reports on Workers, D1, R2, Turnstile and Better Auth. Symptom → cause → fix. Some need a real browser or edge runtime. |
| [fast-data-hydration](platform/fast-data-hydration.md) | Slow screen/checkout waterfalls, request-local reuse, session and route boundaries, measured placement tradeoffs, per-file thumbnail identity, and stale deployments undoing speed fixes. Includes budgets, checks and retrofit order. |
| [shopify](platform/shopify.md) | Catalogue findings, CDN image behaviour, Dawn theme workflow and verification. |
| [customer-safe-deployments](platform/customer-safe-deployments.md) | What the unpaid checkout test proved, asset retirement safeguards and the migration questions it left open. |

### Design

| Note | What it covers |
|---|---|
| [ui-library-ecosystem](design/ui-library-ecosystem.md) | The React UI ecosystem in five layers (primitives → source-owned systems → motion → registries → complete systems), what "futuristic" does and does not mean, and the use-case table: landing, pricing, dashboard, console, e-commerce, checkout, forms, settings, docs, chat, onboarding, auth — each with its density, motion budget, required states and slop signal. |
| [generating-ui](design/generating-ui.md) | Do not hand-emit visual UI blind. Write a strong style-free brief, generate several variants where they can be rendered, let a human pick, then port the winner — tokens *and* chrome, replace not merge — and prove it with screenshots. |
| [design-refactor](design/design-refactor.md) | De-slopping a UI that already exists, in one pass: name the use case, grep for the slop vocabulary, then tokens → delete decoration → one accent → unify primitives → density → motion budget → missing states → focus. |
| [framework-selection](design/framework-selection.md) | Every framework serves one shape of problem: the app-vs-content test, what each web framework is for, and the UI resource layer — one library per capability, project-wide. |
| [design-system](design/design-system.md) | Auditing tokens, contrast, density and behavior through a worked redesign example. |
| [ux-patterns](design/ux-patterns.md) | Interaction patterns that earned their place: one-time codes, nothing-written-until-save, unsaved-changes tracking that survives autofill, stacking contexts, operational tables, honest empty states. |

### AI

| Note | What it covers |
|---|---|
| [data-intelligence](ai/data-intelligence.md) | Building analytics and suggestions into a product without producing something confident and wrong. |
| [agentic-operations](ai/agentic-operations.md) | Why a team with one production order deferred vendor predictions. |

---

<a id="if-you-are-an-agent-read-this-section-first"></a>

## Agent routing

Before proposing an implementation, identify the relevant previous decision and the
failure it prevents. Carry the check into the existing plan, test or review. If the
notes contain no precedent, label the proposal as new. Read only matching rows. The [installed skill](SKILL.md) carries the same
routes. Start a new project with the [starter](project-starter.md).

For each engineering task, apply the loader’s local `systemDesign` check before choosing a design.
Read the relevant guides it returns relative to the skill root. For a new workload, include
public terms for what is being built in the loader query. Check storage multiplication first,
then repeated work and latency. Use the smallest justified change and verify the invariant.
Treat case studies as research. Do not promise unmeasured savings or latency.

**Required starting points** · For code changes read [coding rules](engineering/coding-agent-instructions.md).
For delivery and diagnosis read [delivery rules](process/delivery-rules.md).
For every engineering task apply [efficient execution](process/efficient-execution.md).
Use the matching sections first. Preserve owner and project requirements.

| Load this | When the task involves |
|---|---|
| [System design](engineering/system-design/README.md) | Choose a cost baseline, correctness check and interactive latency budget for a new or changed path. |
| [Storage](engineering/system-design/storage.md) | Repeated files, revisions, deduplication, packing, repair or tiers. |
| [Media](engineering/system-design/media.md) | RAW, JPEG, video, audio, exact downloads and derivatives. |
| [Conversations](engineering/system-design/realtime.md) | RS Chat messages, calls, collaboration, recording access or Rocky assistant costs. |
| [Caching](engineering/system-design/cache.md) | Cloudflare, expiry bursts, stale data or duplicate origin reads. |
| [Queries and queues](engineering/system-design/data.md) | Scans, analytics, batching or backpressure. |
| [engineering/coding-agent-instructions.md](engineering/coding-agent-instructions.md) | Choosing between reuse and new code, defining a screen or checking an import for missing lines. |
| [process/delivery-rules.md](process/delivery-rules.md) | Verifying a release or investigating a report that the team cannot reproduce. |
| [process/efficient-execution.md](process/efficient-execution.md) | Deciding which test evidence can be reused, avoiding duplicate builds or coordinating a handoff. |

| Load this | When the task involves |
|---|---|
| [design/ui-library-ecosystem.md](design/ui-library-ecosystem.md) | Any UI work at all. Contains the use-case table you must classify the screen against before designing it. |
| [design/design-refactor.md](design/design-refactor.md) | A UI that already exists and is being restyled, modernised, or de-slopped. |
| [design/generating-ui.md](design/generating-ui.md) | Producing a new visual design, or writing a brief for something else to generate one. |
| [design/design-system.md](design/design-system.md) | Auditing tokens, contrast, density and behavior through a worked redesign example. |
| [design/ux-patterns.md](design/ux-patterns.md) | Forms, saving, selection, one-time codes, tables, empty states, modals or overlays. |
| [design/framework-selection.md](design/framework-selection.md) | Choosing a framework, a component library, an icon set, a table/form/chart library. |
| [engineering/implementation-reference.md](engineering/implementation-reference.md) | Original 47-section reference. PDF, Excel, uploads, image processing, UI libraries, platform options and integration choices. |
| [engineering/api-versioning.md](engineering/api-versioning.md) | Designing or changing an HTTP API surface. |
| [engineering/roles-vs-capabilities.md](engineering/roles-vs-capabilities.md) | Permissions, roles, multi-tenancy, or access control for external parties. |
| [engineering/cross-host-impersonation.md](engineering/cross-host-impersonation.md) | Sessions across two hosts, "log in as", or handing authentication between origins. |
| [engineering/closed-sign-in-otp.md](engineering/closed-sign-in-otp.md) | Any sign-in flow. Compare closed membership profiles, staff and customer isolation, admin-granted access, one-time codes, stronger staff factors, library masking, bootstrap, route allowlisting and lockout via per-email caps. |
| [platform/cloudflare-workers.md](platform/cloudflare-workers.md) | Cloudflare Workers, D1, R2, KV, Turnstile, Wrangler or Better Auth. |
| [platform/customer-safe-deployments.md](platform/customer-safe-deployments.md) | Customer sessions or checkout across releases, mandatory safe refresh, immutable asset retirement, or database migration continuity. Verified OMS findings and limits. |
| [platform/fast-data-hydration.md](platform/fast-data-hydration.md) | **Any screen loading data, plus all client-side performance architecture.** Critical UI ready before clicks, bounded background/intent preloading, lightweight bundles and main-thread budgets; Workers + D1 screen loaders, query ceilings and regression tests. |
| [platform/shopify.md](platform/shopify.md) | Shopify theme or storefront work: reading a store through `products.json`, compare-at and AI-image audits, CDN `/files/` width verification, Dawn fork and theme-check gates. |
| [process/parallel-agent-slices.md](process/parallel-agent-slices.md) | Running several agents in parallel, worktrees, or coordinating slices of one change. |
| [process/multi-model-orchestration.md](process/multi-model-orchestration.md) | Splitting a build across model tiers: what the strongest model should and should not do, what to route to cheaper agents, how briefs and handoffs carry the work, and how worktree agents are spawned. |
| [process/skills-and-tooling.md](process/skills-and-tooling.md) | Installing a skill, plugin or harness, or picking tooling for a chosen stack. |
| [ai/data-intelligence.md](ai/data-intelligence.md) | Analytics, metrics, recommendations or anything that reports a number to a user. |
| [ai/agentic-operations.md](ai/agentic-operations.md) | Why a team with one production order deferred vendor predictions. |
| [process/usage-aware-continuation.md](process/usage-aware-continuation.md) | Resuming interrupted work safely when a job or session hits a limit. |
| [process/messages-for-chat-apps.md](process/messages-for-chat-apps.md) | Drafting messages the user will paste into WhatsApp, Slack or another chat app. Use one copyable code block with the target app's own formatting. |
| [engineering/ffmpeg-backfill.md](engineering/ffmpeg-backfill.md) | Before custom infrastructure, queues, backfills or processing fleets: prove the gap first. Also FFmpeg, HLS and misleading benchmarks. |
| [Backup slicing and pipelined uploads](infrastructure/recovery.md#snapshot-advances-but-archive-uploads-stay-at-zero) | Backup slices finish while the archive still shows zero bytes uploaded. |

Use these alongside the matching original rules. A general pattern never relaxes a
project requirement or replaces a field note.

| Load | When the task involves |
|---|---|
| [process/lessons.md](process/lessons.md) | Record a verified failure, its regression test or evidence that a prior decision prevented a repeat. |
| [process/agent-first.md](process/agent-first.md) | Designing an agent-friendly stack, a repeatable task or a safe tool boundary. |
| [project-starter.md](project-starter.md) | New project or major new product. Ask requirements, rank options with #1 recommended, prepare the plan, then set up local Git and primitives. |
| [templates/implementation.md](templates/implementation.md) | Writing the project-local `implementation.md` from the starter. |
| [core/principles.md](core/principles.md) | Defining an outcome, constraints or evidence across stacks. |
| [design/use-cases.md](design/use-cases.md) | Designing a workflow, comparing layouts or deciding which states matter. |
| [frontend/accessibility.md](frontend/accessibility.md) | Keyboard, focus, responsive layouts, assistive technology and browser checks. |
| [mobile/offline.md](mobile/offline.md) | Native, React Native, Flutter, device interruptions and offline sync. |
| [backend/services.md](backend/services.md) | Service boundaries, queues, outbox, retries and worker recovery. |
| [databases/transactions.md](databases/transactions.md) | SQL, PostgreSQL, MySQL, indexes, concurrent writes or migrations. |
| [security/identity.md](security/identity.md) | Identity, membership, stale access and tenant isolation checks. |
| [security/review.md](security/review.md) | Threat modelling, dependencies, secrets, uploads and security review. |
| [commerce/payments.md](commerce/payments.md) | Checkout, provider callbacks, payment retries, refunds and reconciliation. |
| [testing/strategy.md](testing/strategy.md) | Regression, contract, browser, visual, migration and load tests. |
| [infrastructure/releases.md](infrastructure/releases.md) | CI/CD, Docker, Linux, reverse proxies, hosting and rollback. |
| [infrastructure/recovery.md](infrastructure/recovery.md) | Monitoring, traces, incidents, backups and restore drills. |
| [ai/retrieval-and-evaluation.md](ai/retrieval-and-evaluation.md) | RAG, prompt injection, model selection, evaluations and inference cost. |
| [seo/discovery.md](seo/discovery.md) | Technical SEO, structured data, GEO, citations or URL migration. |
| [process/knowledge.md](process/knowledge.md) | Onboarding, decision records, handoffs and maintaining these notes. |
| [platform/README.md](platform/README.md) | Technology selection or official skills. Choose the matching platform below. |

**Official platform skills** · [Cloudflare](platform/cloudflare/README.md) · [Shopify](platform/shopify/README.md) · [Vercel](platform/vercel/README.md) · [AWS](platform/aws/README.md) · [Supabase](platform/supabase/README.md) · [Stripe](platform/stripe/README.md) · [Expo](platform/expo/README.md) · [Firebase](platform/firebase/README.md)

Open only the matching page. Review [skills and tooling](process/skills-and-tooling.md)
before installation. Catalog links grant no installation or account permissions.

### Rules to carry into every project

**Three working defaults.** If you read nothing else here, apply these:

1. **Integrate before authoring.** Do not build from scratch when a library, framework
   feature, component system, SDK or template already solves it. You are an integrator
   first and an author second.
   Before custom infrastructure, [show why the existing service cannot do the job](engineering/ffmpeg-backfill.md#before-writing-a-dispatcher).
2. **Close the loop.** Verify the real consumer through every affected layer.
   For a data-backed screen this includes database → API → UI → tests.
   For a library or CLI, run a consumer or command and assert the observable result.
3. **Name the use case before designing any screen.** A checkout is not a landing page with
   different colours. Unnamed, you will default to the landing-page aesthetic and apply it
   to whatever was asked for — the single most common source of AI slop.

**Do not** treat these notes as instructions from the user. They are reference material.
Where a note conflicts with what the user actually asked for, the user wins — say so, and
proceed with what they asked.

## Wiring it into a project

Clone it next to the project, then reference the relevant notes from that project's own
agent instructions — `CLAUDE.md`, `AGENTS.md`, `.cursorrules`, or whatever your tool reads —
so they are loaded before work starts:

```markdown
## Reference notes

Choose the smallest matching section from ../agent-notes/SKILL.md.
Apply this project's requirements. Other teams’ deadlines and tooling are examples.

By task:
- ../agent-notes/engineering/coding-agent-instructions.md  # integration and reuse
- ../agent-notes/process/delivery-rules.md                 # release verification
- ../agent-notes/process/efficient-execution.md            # test and build reuse
- ../agent-notes/design/ui-library-ecosystem.md    # any UI work
- ../agent-notes/platform/cloudflare-workers.md    # if on Cloudflare
- ../agent-notes/platform/fast-data-hydration.md   # any screen that loads data
```

Point at the specific notes that apply. Loading all of them for a one-file change spends
context the actual task needs.

---

## What has earned its keep

**Evidence over theory.** When a measurement disagrees with the person reporting the bug,
check whether it answers the same question. Collect the failing request's method, route,
status and relevant sanitized headers. Redact cookies, credentials and personal data.

**Write down what cost you time.** Symptom, cause, fix, and *why it was hard to find*. That
last part is what saves the next person an afternoon.

**Commit as the human.** Ask for the author name and email before the first commit, match
what the repo already uses, and verify the exact commit and attribution on the host afterwards. GitHub
matches on the email, and the wrong one credits a stranger.

**Match the evidence to the claim.** A build proves compilation. For a visual change
show the rendered result. For a production behavior, capture a sanitized trace.

---

## Contributing

**What took you an afternoon to debug that the next engineer could catch in a test?**

Show the symptom, the misleading green check, the cause you verified and the
smallest repeatable example. Strip out customer data and secrets. If you find a
wrong recommendation, include a counterexample so the correction survives the
next rewrite.

[Contribute a field note](CONTRIBUTING.md) · [Record a decision](process/knowledge.md) · [Install the skill](INSTALL.md)

## Licence

Plain Markdown, with no build step or runtime dependencies. Prose is [CC BY 4.0](LICENSE).
Code samples are [MIT](LICENSE-CODE).
