# Did this decision prevent a repeat?

A release once passed from an empty database. An upgrade left existing roles without
the new permission. Replaying a proposed repair restored an intentionally revoked
grant. Those are [two distinct failures](../platform/cloudflare-workers.md#a-release-test-must-start-from-the-previous-releases-data-2026-09).
Keep the upgrade fixture **and** the last-holder revocation test.

## When finishing a task

1. If a surprising failure was reproduced, record what passed while it was broken.
   Keep the smallest failing input, the decision, the passing check and its limits.
2. If a prior decision changed the implementation before release, rerun the same
   check on the rejected candidate and the fix in isolation. Count a prevention
   only if the old behavior fails, the fix passes and the decision informed the change.
   Never reintroduce a bug into production to collect evidence.
3. Link the affected revision and command privately in the authorized handoff.
   Use a stable local case slug across retries. Skip routine successes, retrieval
   alone, speculative savings and unverified near misses.
4. Preserve the old evidence when correcting a note. Date the correction, name
   the changed assumption and add the counterexample beside the old observation.
   Apply the [contribution criteria](../CONTRIBUTING.md) before publication.

## Evidence to retain

Only verified experience from real work qualifies for the handbook. The table
also covers private handoff material. Policies, proposals, vendor references
and synthetic inputs can explain a real case but never qualify on their own.

| Basis | What belongs with it |
|---|---|
| Production observation | Date, environment, measured sample and control. Separate symptom from inferred cause. |
| Local replay or fixture | Input, version, assertion and what the hosted service still needs to prove. |
| Review risk | Reachable path, missing test and whether any real loss was confirmed. |
| Owner rule | Scope, adoption date and who can grant exceptions. |
| Vendor behavior | Primary link, effective version or flag, verification date and recheck trigger. |
| Proposed or superseded decision | Tradeoff, disqualifying condition and the current replacement. |

## Local draft and counts

Run `node scripts/lessons.mjs` from the skill directory with one sanitized JSON
object per stdin line. The command prints Markdown and stores nothing. Use
`observed` with a known decision ID or `new`. A `prevented` record requires an
indexed decision. The example below is synthetic. Keep it out of real counts.

```json
{"case":"demo-upgrade","outcome":"prevented","id":"grant-replay","symptom":"Export returned after restart","misleading":"Fresh install granted the expected role","decision":"Persist approved grants and migration completion in one transaction","before":"Removing the last grant and restarting restored export","after":"Two restarts kept export denied and the approved upgrade still passed","limits":"SQLite replay only"}
```

With an authorized private case file, run
`node scripts/lessons.mjs --summary < cases.jsonl`. Counts deduplicate by
decision and case. They reflect submitted reports. A reviewer must verify
the evidence and reconcile corrections before counting. The tool checks shape
and rejects some sensitive patterns. Supply only sanitized facts, never logs,
identifiers, secrets or customer content. No background collection.

## Check retrieval separately

`node bench/decisions.mjs` compares top-two title matches with the offline
decision lookup on nine synthetic variants and three irrelevant prompts.
It reports UTF-8 bytes for serialized decision arrays, excluding source reads,
external excerpts and prompt overhead. These cases are visible during development.

For a blind check, freeze the code first. Have another reviewer label new,
sanitized incidents before showing them to the implementer. Pipe a JSON array
of `[task, expectedId]` pairs to `node bench/decisions.mjs --stdin`. Use `null`
for unrelated work. Keep misses and false positives. To measure engineering
impact, run fresh sessions with and without lookup on the same revision, model,
time budget and hidden regression tests. Record added tokens, latency, failed
checks and unsafe changes. A retrieved note alone earns no prevention credit.
