# More agent activity, slower delivery, exhausted allowance

Provenance: owner-approved policy, 2026-12-01, after a local session audit found more
model calls, larger contexts, more reasoning and substantial agent coordination. These
are execution-cost signals, not a per-chat billing ledger or proof of wasted work.

**Symptom.** Allowance runs out sooner while finished work feels slower. A newly added
skill looks suspicious, but installed skill size and cumulative fork totals mislead.

**Cause.** More model activity can come from useful implementation, coordination,
repeated discovery, context rebuilding and verification. It does not prove proportionally
more completed work. The audit did not establish a general provider-side slowdown.

## Reuse the evidence that still applies

A cached build directory can still exist after an input changes. Keep a manifest
of the source tree, dependencies, configuration, generated inputs and output
digests. Change one input and verify the gate rejects reuse. Restore the inputs,
then change an output byte and expect the same refusal. An unchanged artifact
can still need a new test when the execution environment changes.

Run each long job once. Retain its ID and use bounded waits. Inspect focused
logs after meaningful output, failure, completion or a demonstrated stall.
Coordinate a single release owner. Verify the active version, rollback assets
and customer journey before reporting a release. Put eligible asset deletion
in a separate guarded job. A cleanup failure after activation calls for checking
the live state before considering another deployment.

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
- **Keep the applicable release gate.** Scope checks to the risk and the project’s
  required coverage. One owner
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

## Large test logs hide the few failures that matter

**Evidence.** Six browser runs produced 270 observations in 236,995 bytes of
JSON Lines. A local validator checked route identities, duplicate keys and
the ten width and theme combinations for each observed workflow. Its six
summary lines occupied 494 bytes. The original records stayed on disk.
On the next bilingual run all 50 observations arrived, yet the validator
returned failure and identified ten failed zoom checks on one workflow.
Counting records alone would have missed them.

Pass the expected workflow list into the check too. A count based only on
observed workflows cannot detect a completely absent workflow. Keep the
exit code, counts by outcome, failing case identifiers and a pointer to the
raw evidence in the handoff. Read one representative failure per cause,
then verify every affected case. Keep missing, untested and out-of-scope
checks separate from passes.

Measure speed and cost separately. One focused run took 135 seconds.
The runner reported 105 seconds for imports and 14 seconds for tests.
That made import profiling a better next step than dropping assertions.
Compare equivalent accepted changes with the same coverage and review
requirements. Include all workers and retries when measuring elapsed time
and billed input, cached input and output. The byte counts above measure
report size only. This run had no per-task billing ledger.

## Checks, not notes alone

Enforce critical checks at a controlled build or deployment entry point.
A supported pre-command hook can refuse a request. A log reader can only
report an observed event. Test each independently with a harmless fixture and
check that a refused request never starts the job. Preserve sandbox, review
and approval requirements in every path.

## Local policy example

The following rules apply only where explicitly adopted. A short delivery
target gives no authority to skip a required suite or ship unverified code.

<a id="owner-rule-small-tweaks-ship-within-ten-minutes"></a>
### Small-change delivery budget

One team set a ten-minute target from request to live verification on 7 December
2026. Its scoped exception allowed focused checks in place of routine full-suite
reruns for small changes. It required a single implementer and publisher, no
unrelated batching, all affected checks including draft, financial and permission
boundaries, and a concrete blocker report before the deadline if needed.

<a id="owner-rule-one-build-bounded-waits-separate-housekeeping"></a>
### Build reuse and cleanup

On 8 December the team separated activation from cleanup, retaining release
locks, asset leases, grace periods, current and rollback fences and payment
dependencies. An activation recorded zero deletions. Deferred cleanup had
its own tracked job. See the [checkout test](../platform/customer-safe-deployments.md).

The local build entry point required a reason for forced rebuilds and broad
test runs. Reasons applied to one command and conveyed no security clearance.
An OpenCode hook checked future shell requests in new sessions. A separately
supervised, event-driven Codex monitor flagged four consecutive status requests
in two minutes or six in ten. Alerts stored private time, session, project,
rule and count metadata without raw commands, credentials or customer content.
This setup could miss dynamic commands and ephemeral sessions. Neither tool
was a built-in guarantee of the client. The team checked monitor health on
alerts and handoffs, never by repeatedly querying it.

**Owner requirement where this policy applies (8 December 2026).** Verify small
UI changes live within ten minutes or report the concrete blocker before the
deadline. Start long commands once. Await the tracked job with bounded waits.
Inspect logs on meaningful output, error, completion or demonstrated stall.
Never duplicate a build or suite while waiting. Reuse only a verified match
of source, dependencies, configuration and output through the approved deploy
path. Keep activation safeguards blocking. Verify live before separately guarded
housekeeping. Never interrupt a publisher to refresh a hook.

In the original environment, `npm run build` checks reuse. A forced diagnostic
requires command-scoped `RS_REBUILD_REASON` and a full suite requires
`RS_FULL_SUITE_REASON` with the missing coverage. Never invent or persist a reason.
Use `npm run workflow:report` on alert or handoff. The native monitor audits
observed requests after the fact. Respect refusals and approval boundaries even
when a command falls outside its coverage.
