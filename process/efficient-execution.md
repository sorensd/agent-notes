# More agent activity, slower delivery, exhausted allowance

Provenance: owner-approved policy, 2026-12-01, after a local session audit found more
model calls, larger contexts, more reasoning and substantial agent coordination. These
are execution-cost signals, not a per-chat billing ledger or proof of wasted work.

**Symptom.** Allowance runs out sooner while finished work feels slower. A newly added
skill looks suspicious, but installed skill size and cumulative fork totals mislead.

**Cause.** More model activity can come from useful implementation, coordination,
repeated discovery, context rebuilding and verification. It does not prove proportionally
more completed work. The audit did not establish a general provider-side slowdown.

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
- **Keep the full release gate.** One owner integrates ready slices into one candidate and
  runs all required combined security, authorization, permission-boundary, financial,
  typecheck, test, build, bundle-budget and migration checks. Preserve independent review,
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
