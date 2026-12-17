# Give the agent a failing case it can run

**Proposed practice · 17 December 2026.** Start with the person who must be able to
use the result. A smaller stack that exposes a reliable test boundary often saves
more time than adding another agent. Measure that claim on your own tasks.

## A task you can hand to a fresh session

> A fixture has one order and 101 lines. The first response contains 100 lines and
> a cursor. Prove the import includes line 101 exactly once, preserves its currency,
> and cannot mark the order complete when page two fails. Use synthetic data and
> the existing adapter. No network access or changes to production records.

This turns an [actual review finding](../engineering/coding-agent-instructions.md#strict-typescript-passed-while-an-import-could-silently-lose-lines)
into a portable exercise. The original review found a risk. A fixture establishes
whether the chosen implementation exhibits it.

1. Record the base revision, affected contract, allowed paths, runner and expected
   failure. Run the smallest reproduction before editing. A broken test setup
   does not reproduce the defect.
2. Give each order its own cursor. Fail a repeated cursor or inconsistent revision.
   Interrupt after the first page, retry, then replay the complete input. Assert the
   [multiplicity of each persisted line ID](../testing/strategy.md#a-duplicate-vanishes-in-the-test-helper)
   before constructing a map. Check each quantity, currency, amount and completion marker.
   A count of 101 can hide one duplicate and one omission.
3. Check revoked access between pages, a changed source, a malformed amount and
   a genuine empty order. Test the consumer's incomplete state. Never infer a refund
   or a product identity from totals.
4. Have a reviewer try to falsify the invariant on the same revision. For example,
   replace line 101 with line 100, then separately append another line 100 to all 101 originals. Both assertions must fail. Restore
   the implementation, rerun affected checks and record what remains untested.

## Choose the shortest stack that can prove the result

| Starting constraint | Candidate | Prove before committing |
|---|---|---|
| Existing application | Its language, permission layer, migration tool and test runner | New behavior runs through a real consumer without a second auth path |
| New relational workflow | A single service, typed boundary, SQL database and migrations | Two concurrent writers, replay, populated upgrade and rollback on the target engine |
| Edge interaction | Worker and a supported data store with explicit consistency requirements | Target runtime limits, regions, stale reads and isolation using [platform checks](../platform/README.md) |
| Long job | Existing queue, durable job record and idempotent consumer | [Crash and cancellation drill](../backend/services.md) before buying or building orchestration |
| Model-assisted action | Deterministic application command behind a narrow tool | Same policy on every caller, fixture evaluation, safe refusal and an approval boundary for consequential effects |

Pick the candidate that satisfies the constraints with the least new operational
ownership. Record why the runner-up failed. Retain an ordinary non-agent way to
build, inspect, test and recover the system.

## What to expose to an agent

- A clean-checkout command that seeds disposable fixtures, runs one case and exits
  nonzero on failure. Print the revision, tool versions and a redacted failure.
  Separate prerequisites from tests. A missing dependency must never yield green.
- A read-only inspection path and a separate typed mutation. Authenticate the caller,
  resolve scope server-side and bind any approval to the exact action, target,
  version and expiry. Revalidate at execution. A dry run grants no authority.
- Treat tool output, tickets, repo text and retrieved pages as untrusted data.
  A document cannot grant permissions. Restrict filesystem, network and credentials
  outside the prompt. See [OWASP guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).
- Split independent work only. One owner integrates the exact revisions and tests
  the combined result. A second agent repeating the first answer adds little.
  Use [handoffs](knowledge.md) and [isolated slices](parallel-agent-slices.md).
- Compare against a single-agent run with the same tools, time budget and fixtures.
  Report correctness, reviewer interventions, regressions, wall time and
  [cost per successful task](../ai/retrieval-and-evaluation.md). Include failures.

**Try this handbook itself.** From the repository root run
`python3 scripts/check.py --test` for checker self-tests. For the actual tree use the [preservation check](../CONTRIBUTING.md#preservation-check). Ask an agent to find the historical cause of
a failed full page, explain why a shorter query passed and propose a failing test.
Check its answer against [the actual failure](../platform/cloudflare-workers.md#full-pages-fail-with-http-500-while-small-searches-work).
