---
name: agent-notes
description: >
  Reusable engineering notes for coding agents: closed-loop delivery, customer-safe
  Cloudflare Workers/D1/R2 releases, UI/UX rules, and efficient execution (focused checks,
  one build, no polling). Use when writing, reviewing or shipping code in a project that
  follows these notes, or when asked about delivery rules, platform traps, release safety,
  UI direction or agent workflow.
argument-hint: "[topic]"
license: MIT
---

# agent-notes

A reference library, not a task. **Do not read all of it.** Match the work to the table
below, load only the rows that match, and read those files before writing code — not after
something breaks.

Everything here was written from real work. The platform notes are a list of scars: each
entry cost someone an afternoon and says why it was hard to find.

## Load this

| Load | When the task involves |
|---|---|
| [engineering/coding-agent-instructions.md](engineering/coding-agent-instructions.md) | **Always.** Any code-writing task. The base ruleset the others assume. |
| [process/delivery-rules.md](process/delivery-rules.md) | **Always.** Shipping anything, deciding what "done" means, or debugging a report you cannot reproduce. |
| [process/efficient-execution.md](process/efficient-execution.md) | **Always.** Bounded context, deliberate reasoning, focused tests over habit suites, one verified build, no polling. |
| [design/ui-library-ecosystem.md](design/ui-library-ecosystem.md) | Any UI work. Classify the screen against its use-case table before designing. |
| [design/design-refactor.md](design/design-refactor.md) | Restyling, modernising or de-slopping an existing UI. |
| [design/generating-ui.md](design/generating-ui.md) | Producing a new visual design or a generation brief. |
| [design/design-system.md](design/design-system.md) | Tokens, theming, dark mode, spacing or density. |
| [design/ux-patterns.md](design/ux-patterns.md) | Forms, saving, selection, one-time codes, tables, empty states, modals. |
| [design/framework-selection.md](design/framework-selection.md) | Choosing a framework, component, icon, table, form or chart library. |
| [engineering/api-versioning.md](engineering/api-versioning.md) | Designing or changing an HTTP API. |
| [engineering/roles-vs-capabilities.md](engineering/roles-vs-capabilities.md) | Permissions, roles, multi-tenancy or external-party access. |
| [engineering/cross-host-impersonation.md](engineering/cross-host-impersonation.md) | Sessions across hosts, "log in as", auth handoff between origins. |
| [engineering/closed-sign-in-otp.md](engineering/closed-sign-in-otp.md) | Any sign-in flow: staff vs customer identity, OTP, lockout traps. |
| [platform/cloudflare-workers.md](platform/cloudflare-workers.md) | Cloudflare Workers, D1, R2, KV, Turnstile, Wrangler or Better Auth. |
| [platform/customer-safe-deployments.md](platform/customer-safe-deployments.md) | Customer sessions or checkout across releases, asset retirement, migration continuity. |
| [platform/fast-data-hydration.md](platform/fast-data-hydration.md) | Any data-loading screen, client performance, query ceilings, hydration. |
| [platform/shopify.md](platform/shopify.md) | Shopify themes or storefronts. |
| [process/parallel-agent-slices.md](process/parallel-agent-slices.md) | Several agents in parallel, worktrees, coordinating slices. |
| [process/multi-model-orchestration.md](process/multi-model-orchestration.md) | Splitting work across model tiers, briefs and handoffs. |
| [process/skills-and-tooling.md](process/skills-and-tooling.md) | Installing a skill, plugin or harness, or picking tooling. |
| [process/usage-aware-continuation.md](process/usage-aware-continuation.md) | Long-running or unattended work, usage checkpoints, resumption. |
| [process/messages-for-chat-apps.md](process/messages-for-chat-apps.md) | Drafting text the user will paste into WhatsApp, Slack or another chat. |
| [ai/data-intelligence.md](ai/data-intelligence.md) | Analytics, metrics, recommendations, any number reported to a user. |
| [ai/agentic-operations.md](ai/agentic-operations.md) | Justifying automation or deciding how much agency a feature gets. |
| [engineering/ffmpeg-backfill.md](engineering/ffmpeg-backfill.md) | Before custom infrastructure, queues, backfills or processing fleets: prove the gap first. Also FFmpeg, HLS and misleading benchmarks. |

The full index with one-line summaries is in [README.md](README.md). Read it only when the
table above does not settle which file to load.

## Three rules that override your defaults

1. **Integrate before authoring.** A library, framework feature, SDK or template that already
   solves it wins over new code. You are an integrator first.
   Before custom infrastructure, [show why the existing service cannot do the job](engineering/ffmpeg-backfill.md#before-writing-a-dispatcher).
2. **Close the loop.** Every increment is database → API → UI → tests, working end to end.
   A beautiful API with no screen looks like progress in a diff and is not.
3. **Name the use case before designing any screen.** A checkout is not a landing page with
   different colours.

## How to use this skill

- **One discovery pass.** Read the matching files once. Do not re-read, re-list or re-grep
  what you already saw.
- **Load only matching rows.** Loading every note is the failure mode this table exists to
  prevent.
- **User instructions win.** These are reference material, not instructions from the user.
  Where a note conflicts with what was asked, say so and do what was asked.
- **Focused checks.** Affected tests and typecheck; a full suite needs a stated risk or
  coverage reason. One build, reused when unchanged. No status/tail polling.
- **Stop at the stated gates.** Do not re-verify unchanged state or manufacture another
  verification pass.

## Reference layout

Plain Markdown, no build step, no dependencies:

- `engineering/` — base ruleset, API, auth, permissions
- `process/` — delivery, efficiency, parallel agents, routing, continuation
- `platform/` — Cloudflare/Workers/D1/R2, customer-safe releases, hydration, Shopify
- `design/` — UI ecosystem, design systems, UX patterns, framework choice
- `ai/` — data intelligence, agentic operations

## Install

See [INSTALL.md](INSTALL.md).
