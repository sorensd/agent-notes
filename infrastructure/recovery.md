# From an alert to a verified restore

**Pattern guide** · Start with one user-visible operation. Agree how much recent data
may be lost (RPO) and how long recovery may take (RTO). Measure both in a rehearsal.

## Observe a journey

For report generation, measure accepted jobs, completed downloads, time to completion,
oldest queued job and failure categories. A fast submission response can hide a stopped
worker. Track traffic, errors, latency and saturation at each dependency.
See [Google SRE monitoring](https://sre.google/sre-book/monitoring-distributed-systems/).

Use bounded metric dimensions such as route template, release and outcome. Keep
request identifiers in access-controlled traces or logs. Propagate correlation across
jobs. Exclude tokens, full payloads and personal data. Alert on sustained impact and
rapid deterioration. Link each alert to a first diagnostic and an authorized action.

## During an incident

1. Name a coordinator, operator and recorder. Establish affected users, start time,
   last known good operation and irreversible effects. Preserve redacted evidence.
2. Contain damage using an approved action. Pause unsafe writes or repeated effects
   where required. Record the action, owner, timestamp and expected signal.
3. Check one hypothesis at a time against comparable requests. Separate errors
   introduced by mitigation from the initial symptom.
4. Verify recovery at the user boundary, inspect backlog and reconcile uncertain
   external outcomes. Observe long enough to cover the delayed failure mechanism.
5. Record the timeline, contributing factors, missing detection, corrective action,
   owner and a repeatable test.

<a id="the-restored-database-and-bucket-disagree-by-one-version"></a>
## Restore drill

Inventory database, objects, encryption keys, configuration, identity dependencies
and external records. Decide retention and separation from production access.
Identify an authorized recovery point. Restore into an isolated target with outbound
payments, email, callbacks and job dispatch disabled.

- Verify the backup chain and required keys. For PostgreSQL [point-in-time recovery](https://www.postgresql.org/docs/current/continuous-archiving.html),
  rehearse restoring a base backup and replaying a continuous WAL sequence from
  its required starting point through the target on the correct timeline. Test
  missing segments and restore configuration separately. A logical dump alone
  cannot supply that physical recovery chain.
- Check schema, counts by tenant, representative relationships, object references,
  balances and the newest known transaction. Confirm ordinary access and denial.
- Compare restored data with external events after the recovery point. A payment
  executed during the lost interval may still exist at the provider.
- Measure elapsed time including provisioning and verification. Record the gap
  between the incident and the verified recovery point. A quiet period can separate the latest business write from the replay watermark. Compare with both objectives.
- Production cutover needs its own authorization, writer fencing, rollback plan and
  reconciliation. Dispose of drill data under the retention policy.

**Example** · A failure at 10:00 with verified log coverage through 09:48 exposes up to
12 minutes in this scenario. Service restored at 10:42 takes 42 minutes. With targets
of 5 and 60 minutes respectively, the time target passes and the data target fails.
