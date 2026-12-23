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

## Snapshot advances but archive uploads stay at zero

**Symptom.** In a live media backup, the first slice stopped at 200 objects and about
1.4 GiB. Several slices finished while the destination still showed zero bytes uploaded.

**Cause.** The scheduler waited for the entire snapshot before it started packing and
uploading. Reducing the slice size only moved the checkpoints closer together.

**Why it was hard to find.** The destination probe passed. The progress bar counted
source bytes, and a large file could hold that counter still until verification finished.
Compare the first completed slice, first sealed pack and first upload attempt in the run log.

**Fix.** A *slice* bounds a pass over the source by object count or bytes. A *pack*
is an immutable encrypted collection of chunks. One slice can produce many packs.
Pipelining overlaps uploads with source reads. Incremental selection determines
which data moves. After the initial backup,
daily runs can reuse verified chunks at the same destination under compatible encryption.

1. Pin the upload strategy when preparing the run so a deployment preserves in-flight
   checkpoints. Stage encrypted chunks until the source file passes length and SHA-256
   checks. Allow staging space for the largest file.
2. Send each full pack as soon as it seals while capture continues. Flush the partial
   pack at the end of each slice. One implementation targeted 16 MiB per pack with
   two uploads in flight and one during replay. Budget for input, encryption and network
   buffers. Pause packing when the queue fills.
3. Persist membership, the object key and the digest of the exact encrypted bytes before
   upload. After a lost acknowledgement, check the same key and verify length and a
   trusted full-object checksum before reusing it. Retry a confirmed missing object
   with the same bytes. Stop on a mismatch or uncertain result.
4. Commit verified receipts, chunk offsets and lengths, usage and the checkpoint
   together before releasing staging. Check every file's coverage, chunk totals and
   pack ranges. Publish the encrypted recovery manifest last. Mark the snapshot stored
   only after verifying all required copies and the manifest.
5. Show source objects and bytes processed separately from verified packs and archived
   bytes. Label the final manifest check so operators can see when recovery is available.

**Evidence.** Simulated destinations confirmed overlapping uploads and staging release
before the next slice. A lost acknowledgement produced one write. Same-size corruption
and an invalid offset each blocked publication. Restore tests reproduced the original
bytes and subsequent runs reused unchanged chunks. The live run kept its original
schedule. Production throughput and a cold [restore drill](#restore-drill) remained
unverified at rollout.

See [Publish and recover](../engineering/system-design/storage.md#publish-and-recover)
for shared chunk retention and verification across providers.

## A live replica also needs to survive deletion

**Evidence.** The Drive review found that the secondary store already served failed primary reads. Permanent deletion removed the primary object and then explicitly removed secondary versions. The recovery catalogue disappeared with the asset. Turning on retention alone could therefore leave the primary gone and the deletion unfinished. No user data loss was established. Local tests exercised version-pinned range fallback, rejection before destructive work when the lock was too short, and recovery after catalogue deletion.

Reuse the existing secondary copy for two jobs. The primary serves normal reads. The secondary serves immediate failover from the exact verified version and retains that version for recovery. This avoids a third always-online copy of unchanged originals. Budget for retired versions, read-back verification and metadata. Keep an independent encrypted cold archive and a separately recoverable database and key set.

- Pin the version returned by the same read that verified the content digest. A writer can hide the current name or upload a new version. Test a same-size replacement and a resumed range read.
- Deny the live application permanent version deletion, retention changes and governance bypass. Separate the recovery service's lock-renewal credentials from cleanup authority. A policy flag alone cannot enforce immutability.
- Count the recovery window from completed permanent deletion. In this design, renew live locks to 120 days when fewer than 100 remain. Before destructive work require enough lock time to cover 90 days plus completion margin. Preserve layout, revisions, hashes, owner and exact versions before removing live metadata. Block the purge on any gap. Finalize the deadline with the catalogue deletion.
- Alert on unexpected retirements. Keep expired versions on hold until the relevant archive coverage and retention conditions have been verified. A shared pack can be removed only when no recovery point or in-flight operation needs it. Confirm the physical version and account for freed bytes only after removal.
- Roll out in stages. Verify scoped keys, backfill existing versions, confirm locks and rehearse a restore before reporting active protection. Record manual checks separately from scheduled results. A successful failover test alone says nothing about deletion resistance.

This pattern is a **multi-cloud 3-2-1-1-0** topology (active-standby HA with an immutable recovery replica plus an independent deep-archive vault): three copies across two storage tiers and independent providers, with at least one immutable copy and zero unverified recovery points (confirmed by checksums and restore drills).
