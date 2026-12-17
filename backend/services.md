# Where work belongs

**Pattern guide** · Draw the write boundary first. Who can promise success, which
records must agree immediately, and what can finish later?

| Constraint | First design to try | Cost that may change the decision |
|---|---|---|
| One owner and one transaction | Modules in one deployable application | Coupled release cadence |
| Short work with immediate result | Synchronous request with deadline | Downstream latency consumes the caller's budget |
| Work must survive disconnection | Durable job and status resource | Delayed visibility, retries and operational ownership |
| Two teams need independent releases | Explicit contract with compatibility tests | Network partitions and partial success |
| Many independent readers | Projection rebuilt from authoritative records | Staleness and rebuild time |

Before introducing any queue or worker, apply the original
[dispatcher decision](../engineering/ffmpeg-backfill.md#before-writing-a-dispatcher).
The example below assumes a durable export is required and an existing export facility
has been shown insufficient.

## One successful export points to the wrong bytes

**Constructed fixture.** Worker A owns generation 7 of export 42. Pause A
before upload, expire its lease, then let B publish generation 8. Resume A.
Even if A's final database update affects zero rows, its upload to a shared
`42.csv` can overwrite B's file. A test that counts published rows still passes.

Give each attempt an immutable key. Make the conditional update publish that
key. Put distinct markers in the two files and download through the consumer
after both workers finish. Require generation 8 **and** B's marker. Run orphan
cleanup and repeat the download to catch deletion of the winning file.

## Example · exporting a large report

Authorize the requested filters and define whether rows reflect submission time or
execution time. A job identifier alone grants no access. Bind it to the tenant and
requester. Recheck access when generating and downloading. Expire the result.

1. Persist the job and a stable request identifier. A repeat with the same identifier
   and different filters is a conflict. Return a status location after durable acceptance.
2. If publishing to a queue is a separate write, commit an outbox row with the job.
   A dispatcher retries unpublished rows. A crash after publishing may deliver twice.
3. Claim work with an expiring lease and a generation number. Write intermediate
   output under the attempt ID. Publish only if the claim still owns that generation.
4. Distinguish retryable timeouts from invalid input. Bound attempts and elapsed time,
   add jitter, respect upstream limits and keep failed jobs inspectable for safe replay.
5. Commit publication with one conditional transition matching tenant, job, running
   state, generation, unexpired lease and no cancellation. Require one affected row.
   A separate cancellation read races the final write. For external work, atomically
   enqueue the effect in an outbox with a stable ID. Define the cancellation cutoff,
   deduplicate at the provider or reconcile before retry. Delete orphaned output separately. Alert on
   oldest waiting job and jobs without a terminal result.

**Failure drill** · Pause A after its last read, cancel or reassign, then resume A. Assert zero stale publications. Kill a worker after upload but before completion. Restart two
workers. Confirm only one result becomes visible, stale workers cannot overwrite it
and a revoked user cannot fetch it. Repeat with a failed queue publish.

For effects outside the database, use destination idempotency or reconcile uncertain
outcomes before another attempt. See [payments](../commerce/payments.md),
[concurrency](../databases/transactions.md) and [AWS outbox guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html).
