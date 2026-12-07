# More agent activity, slower delivery, exhausted allowance

Provenance: owner-approved policy, 2026-12-01, after a local session audit found more
model calls, larger contexts, more reasoning and substantial agent coordination. These
are execution-cost signals, not a per-chat billing ledger or proof of wasted work.

**Symptom.** Allowance runs out sooner while finished work feels slower. A newly added
skill looks suspicious, but installed skill size and cumulative fork totals mislead.

**Cause.** More model activity can come from useful implementation, coordination,
repeated discovery, context rebuilding and verification. It does not prove proportionally
more completed work. The audit did not establish a general provider-side slowdown.

## Owner rule: small tweaks ship within ten minutes

Soren, 7 December 2026: **small tweaks must be done and deployed within 10 minutes of the request.** This is a strict delivery budget, not permission to turn a small fix into an hours-long release.

- Keep one implementer, the smallest complete patch and one coordinated publisher. No extra features, speculative audits, new orchestration or routine full-suite sweeps.
- Select focused happy-path, regression and permission checks for the changed behavior. Run applicable type/build/budget checks and the approved deploy path. Preserve draft, payment, authorization, idempotency, migration and old-client/asset safeguards where affected.
- Reuse exact, still-valid evidence. Do not run a whole suite for a branch and repeat it merely because another branch was combined; rerun affected combined paths. A full suite needs a concrete risk or coverage reason, not habit. This owner-authorized exception supersedes blanket full-suite defaults for small tweaks.
- Do not delay a finished tweak behind unrelated batching. Coordinate a fast single-owner handoff; combine only when it fits the same ten-minute budget. Never publish concurrently or interrupt an active publisher unsafely.
- Verify the actual live behavior and state clearly when it is live. Do not make optional housekeeping or administrative closeout look like the feature is still unpublished.
- If a real safety, approval, infrastructure or test failure prevents safe completion, report the exact blocker promptly and before the ten-minute limit. Do not silently extend the job, weaken assertions, skip a relevant safety boundary or claim an unfinished deployment succeeded.

## Owner rule: one build, bounded waits, separate housekeeping

Soren, 8 December 2026: stop status-command loops and duplicate builds. Small UI tweaks retain the strict ten-minute request-to-verified-live budget.

- Start each long-running check or deployment once. Keep its session/job ID and await it using bounded tool waits. Read a focused log tail only on new output, an error, completion or a demonstrated stall; do not repeatedly run `tail`, `date`, `git status` or broad searches while it is working. Waiting is not a reason to launch another build, reviewer or suite.
- Freeze the intended source and stamp before the production build. Reuse the exact checked artifact through the project's approved deployment path when source, dependencies/configuration, generated inputs and output bytes match. A changed or tampered artifact must fail closed or require fresh preparation and affected verification. Never reuse a build merely because a directory exists.
- Separate **activation safety** from **housekeeping**. Asset publication/byte verification, current/rollback protection, mixed-client compatibility, relevant migration/permission/payment gates and live/continuity verification remain release blocking. Register the verified activation without deleting assets. Expired-asset inventory and deletion belong to a separately guarded cleanup job/command; preserve leases, grace, shared/legacy/payment pins and current-release fences. Record deferred cleanup explicitly. Do not interrupt a running publisher or bypass its safeguards.
- Report **LIVE and verified** as soon as activation and applicable acceptance checks pass. Do not present optional cleanup or PR paperwork as an unpublished feature. Release the publisher only after its activation record/closeout is safe; do not strand an untracked background job.
- Use one implementer, focused affected tests and one coordinated publisher. No automatic full-suite runs, duplicate validation after unrelated documentation edits or waiting behind unrelated batching. A genuine broader risk can require broader checks; explain the specific reason and report a blocker before ten minutes.

These are workflow rules, not permission to weaken security, provider-money authority, draft preservation, immutable assets, independent reviews where required or explicit approval boundaries.

**Fix.** Apply these defaults while preserving the project's binding requirements:

- **Start small.** One implementer by default. Delegate only when authorized and when
  independent deliverables justify setup, duplicated context and integration. Keep
  required independent security reviews. No recursive delegation by default; the owner
  must explicitly scope any further delegation. Reuse an existing release owner.
- **Choose reasoning deliberately.** Prefer medium for routine coding when selectable.
  Use higher effort for bounded difficult diagnosis, architecture, security or financial
  correctness; return to the ordinary default afterwards. Respect explicit user settings
  and required review-model policies. If the harness cannot switch, say so; a prose rule
  does not change a running model. Do not enable paid speed modes or install skills
  without authorization.
- **Load relevant context.** Read applicable instruction files once per session and follow
  their requirements. Use the notes routing table, `rg` and complete relevant sections
  instead of dumping history, logs or whole repositories. Preserve cross-references and
  required safety tables. Re-read when the source changed, after context loss, or when
  uncertainty requires it. Keep compact indexes and move historical narrative to linked
  archives only when authorized; do not delete unresolved issues or binding rules.
- **Bound tool output.** Batch independent searches and summarize large results. Save full
  logs as artifacts and inspect failure sections. Use thumbnails where detail permits;
  retain readable evidence when image detail matters. Avoid unchanged polling, repeated
  transcript reads and status-only round trips. Prefer event-driven waits and communicate
  meaningful changes without going silent during active work.
- **Hand off facts.** Use a focused brief instead of full-history forks where possible.
  Record task, constraints, base/head, owned files, decisions, checks, pending jobs,
  blockers and the next action. Resume from it instead of rediscovering completed work.
  Do not create or message other chats unless authorized.
- **Verify the changed work.** Use affected checks during development. Record command,
  commit/tree, outcome and relevant inputs/environment. Reuse evidence only while those
  remain valid; include dirty-file state when applicable. Code, dependencies, migrations,
  generated inputs, environment changes, failures or uncertainty can invalidate results.
  Never claim an isolated slice proves the integrated candidate is green.
- **Keep the applicable release gate.** Apply the ten-minute small-tweak rule above;
  larger or materially risky changes retain their required broader gates. One owner
  verifies the combined changed paths and all applicable security, authorization,
  permission-boundary, financial, typecheck, build, bundle-budget and migration checks. Preserve independent review,
  clean-database migration validation, approval boundaries, approved deployment commands
  and live verification wherever required. Candidate changes invalidate affected evidence;
  rerun the required gates. Do not bypass a required check to save tokens.
- **Measure honestly.** Separate elapsed delivery time from model-step timing and tool or
  human waits. Count period increments rather than inherited fork totals; separate cached
  input, fresh input and generated output. Reasoning is part of output, not an extra total.
  Do not convert raw tokens to quota percentages or invent a savings estimate. Check usage
  at substantial phase boundaries, not every tool call. Follow the existing continuation
  policy; this note does not add automatic pauses or authorize reset-credit redemption.

**Why it was hard to find.** Large cached histories look like fresh spending, fork counters
inherit earlier work, and more checking looks like more progress. Judge delivery evidence
and the measured bottleneck before adding another agent, skill or workflow layer.

See [delivery rules](delivery-rules.md), [active release integration](parallel-agent-slices.md),
[multi-model routing](multi-model-orchestration.md) and
[usage-aware continuation](usage-aware-continuation.md). User instructions take precedence.

## Checks, not notes alone

Owner instruction, 8 December 2026: enforce/flag small-fix workflow violations mechanically.

- Controlled build entrypoints should default to source/output-verified reuse. A forced diagnostic rebuild needs a concrete reason; source changes still trigger necessary preparation.
- Whole-project suites require an explicit coverage justification before their bodies start. Preserve genuinely required CI/security/finance/permission coverage; never invent a reason simply to clear the check. Scope justifications to that command instead of exporting a permanent exemption.
- Use supported pre-command hooks where the harness provides them. The installed OpenCode hook refuses new repeated-status, repeated-build and unjustified-full-suite shell requests; it does not interrupt running jobs and loads for new sessions.
- For the current Codex desktop surface, an event-driven local native-session auditor flags literal submitted shell requests, emits desktop alerts and stores only time/chat/project/rule/count metadata privately. It makes no model calls and does no interval polling. Four consecutive status calls in two minutes or six in ten minutes trigger a flag. Shared manager chats are notified; dormant chats inherit the shared instructions on resume.
- Report the boundary honestly: repo entrypoints can prevent duplicate compilation/unjustified suites, but a native-log auditor cannot universally intercept arbitrary/dynamic shell code or unobserved ephemeral harnesses before execution. Reasons are attestations, not security approvals. Existing sandboxes and approval rules remain authoritative.
- In OMS, `npm run check:workflow` tests the checks; `npm run workflow:report` shows monitor health and recent flags. Read reports on alerts/handoff, not as another status loop. Do not disable or route around a refused check; correct the scope or detector with evidence.

The local monitor is a supervised user service, not an unattended agent task or an untracked background process. No raw commands, environment values, credentials or customer content are copied into alerts.
