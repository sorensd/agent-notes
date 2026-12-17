# Keep knowledge usable across agents

**Maintenance guide** · Keep durable decisions in the project. Put transferable
lessons in this handbook. Keep private operational evidence in its approved location.

## Choose the record

| Reader's question | Home | Minimum useful content |
|---|---|---|
| How do I run this? | Project README | Prerequisites, local start, fixture, check and expected output |
| Why was this chosen? | Architecture decision record | Context, options, decision, consequences and revisit trigger |
| What do consumers rely on? | Contract and tests | Inputs, errors, compatibility and working consumer example |
| How do we recover? | Runbook | Symptom, safe diagnosis, authority, action, rollback and proof |
| What remains? | Project handoff | Revision, changes, checks, owned jobs, blockers and next action |
| What surprised us? | Field note | Symptom, cause, fix and misleading evidence |

## Example decision record

**Decision** · Generate exports asynchronously because a representative export exceeds
the request deadline. A query-only change reduced database time but file generation
still exceeds the budget. The cost is job state, retry handling and a download surface.
Revisit if size limits change. Verify with an interrupted job and a revoked user.

## Update the handbook

1. Search by symptom and affected boundary. Extend the precise existing note when
   recording verified evidence. Preserve its original assumptions and safety controls.
2. Distinguish a field observation, owner rule, proposed pattern and vendor snapshot.
   Label examples. Record a primary reference and date for changing vendor behaviour.
3. Add the route to [README](../README.md) and [SKILL](../SKILL.md). Keep old paths
   working. Check local links, headings and the smallest realistic task that finds it.
4. When a recommendation changes, explain what evidence changed and which readers
   it affects. Preserve the historical failure. Never silently relax an owner rule.
5. Revisit sources on upgrades, incidents, permission changes and provider deprecations.
   Verify onboarding from a clean checkout periodically.

**Portable handoff** · Include outcome, constraints, base and candidate revision,
changed paths, decisions, check commands and environment, unresolved risks, active
jobs and next safe action. Remove private content. Verify the revision and job owner
before resuming. Follow [contribution rules](../CONTRIBUTING.md).
