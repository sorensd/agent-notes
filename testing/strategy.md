# Choose tests by the failure they can reveal

**Pattern guide** · Keep all required project checks. Use the smallest realistic
boundary during development and run the required integrated gates on the candidate.

| Claim | Best first evidence | What a passing result still leaves open |
|---|---|---|
| Rounding preserves totals | Unit cases at boundaries and generated invariants | Provider currency conventions |
| Two writers cannot oversell | Coordinated transactions on the target engine | Regional replication and failover |
| Consumers survive an API change | Old client fixtures against new responses | Runtime routing and caching |
| Only members can export | Direct service and download tests with distinct roles | Stale links or async privilege changes |
| A user can finish checkout | Browser journey with a provider sandbox | Live settlement and genuine customer challenges |
| Navigation stays usable | Keyboard, narrow viewport and visual comparisons | Real assistive technology and hardware |
| A release preserves data | Clean migration and populated predecessor upgrade | Production volume and lock duration |
| Peak usage is sustainable | Controlled load and recovery test | Unmodelled traffic and provider limits |

## The test that passed before the failure

The [permission upgrade incident](../platform/cloudflare-workers.md#a-release-test-must-start-from-the-previous-releases-data-2026-09)
passed fresh-install tests. Existing roles already had grants, so the seeder skipped
them. Reproduce that exact prior state. Apply the upgrade twice and verify intended
new grants, deliberately restricted roles and absence of duplicates. Revoke the last grant, rerun initialization and assert it stays denied. Keep the clean
install test alongside it. The two tests answer different questions.

## A duplicate vanishes in the test helper

**Constructed fixture.** Import lines A and B, each with quantity 1. Inject a
retry that appends B again. A helper indexed by line ID silently overwrites the
first B. Compare repeated identities before converting results to a lookup.

```python
from collections import Counter

expected = [("A", 1), ("B", 1)]
actual = expected + [("B", 1)]
assert dict(actual) == dict(expected)  # the misleading green check
assert Counter(actual) != Counter(expected)
```

In the production test require equal counters of persisted line IDs and quantities.
Include two distinct lines for the same product so a fix that deduplicates by
product ID also fails. Check ordering separately when it is part of the contract.

## Make a regression test credible

Reproduce the symptom with the same actor, data shape, environment and sequence.
Verify it fails for the intended reason on the affected version when safe. Change one
variable. Assert the external result and absence of unintended effects. Use deterministic
clocks, scoped fixtures and an explicit readiness condition in place of a sleep.
When a failure disappears on retry, retain the first trace and investigate isolation.

## Visual and load checks

For visual comparison fix fonts, viewport, sample data, time and motion. Include empty,
long, loading and error states. Inspect differences before accepting a new baseline.
Pair screenshots with [interaction checks](../frontend/accessibility.md).

For load, use an authorized isolated target. Model arrival rate, concurrency, payload
distribution and hot keys. Record a baseline, ramp, sustain, then watch recovery.
Measure throughput, errors, tail latency and saturation together. Define a stop limit
before running. Compare speed at matched useful throughput and success rates. When testing
deliberate overload rejection, measure bounded refusals, completed work, tail
latency and time to recover separately.

Record revision, environment, command, fixtures, result and untested assumptions.
Use [efficient execution](../process/efficient-execution.md) and [release evidence](../infrastructure/releases.md).
