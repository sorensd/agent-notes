# System design from real workloads

**Evidence.** A [video backfill](../ffmpeg-backfill.md) looked fast on one clip, while real jobs took close to an hour. A [revision test](../../platform/cloudflare-workers.md#delta-storage-for-small-edits-in-large-files) recovered a nearly 25 MiB fixture from its original and a 685-byte change. Both results depend on what was timed or counted.

Use this as a research library. Linked production reports describe those systems. The experiments and targets below are proposals for applying the ideas elsewhere. They do not establish local performance or authorize any migration.

## Pick the symptom

| Observation | First experiment |
|---|---|
| An edit writes a whole file, backups grow linearly, or tiny objects dominate requests | [Storage and versions](storage.md) covers identity, deltas, chunking, sharing, packing, repair, redundancy and tiers. |
| A camera upload generates several permanent copies | [Media](media.md) separates exact originals from RAW, JPEG, video and audio derivatives. |
| A hot conversation amplifies reads, playback stalls, or an assistant repeats work | [Messages, calls and assistants](realtime.md) covers replay, collaboration, live media, recording access and model budgets. |
| Expiry overwhelms an origin | [Cloudflare caching](cache.md) covers collapse, freshness, coordination and probabilistic refresh. |
| A dashboard scans history or workers fall behind | [Queries and queues](data.md) covers filters, sketches, incremental views, columnar data, batching and backpressure. |

## Before building

1. Name one user operation and its invariant. Examples include exact export bytes, a durable message, current authorization or an exact inventory count. Identify the existing platform primitive and measure it first.
2. Count what this operation multiplies. Include versions, replicas, abandoned multipart uploads, derivatives, indexes, object calls, queue attempts, fan-out and repeated model input. Rank by monthly cost and peak resource use. Start with the biggest avoidable term.
3. Compare one change against the same workload and correctness checks. Prefer deleting unnecessary work to adding services. Keep the simple version when savings disappear after restore, failures or operational overhead.
4. Report the decision, including a justified skip. Record workload, baseline, candidate, failure test, rollback and which numbers remain unknown. Reuse existing instrumentation. A small local change rarely needs new infrastructure.

## Double-digit milliseconds

For a warm, interactive read or acknowledgement in a nearby region, try **p95 under 100 ms** end to end. Faster is welcome. Document the start and finish, region, device, sample count, concurrency and cache state. A local paint, durable commit, first response byte and completed transfer answer different questions.

An illustrative 95 ms budget for a small read allows 40 ms network, 10 ms authentication, 20 ms indexed read, 10 ms serialization and 15 ms render. Trace each request with monotonic durations and compute percentiles over complete requests. Adding component p95s does not predict end-to-end p95. If RTT alone exceeds the budget, show local feedback, reduce round trips and measure remote completion honestly.

Replay a representative mix of hot, cold and missing keys, bursts on one key, large files and slow devices. Include timeouts, errors and retries. Run through at least one expiry or compaction cycle. Report p50/p95/p99, error rate, peak memory and cost per successful operation by cohort. Measure cold restore, call setup, first token, OCR and export completion separately. Avoid targets based on one success or a timer around a queued job.

## Count physical cost

For each provider, multiply billable GB-months by its price, then add requests by class, retrieval, egress, CPU, queue, database and temporary storage charges. Sum across providers using current invoices, consistent units and retention. Track physical bytes per logical byte, bytes written per byte changed and bytes read per byte returned. Report absolute bytes for zero-change saves.

Example in decimal units, before metadata and checkpoints. One 100 MB original and 1,000 full revisions occupy 100.1 GB per copy. With independent 1 KB patches the total is 101 MB. Two replicas take 202 MB. If every read fetches 100 MB, a small storage bill can still hide a large transfer bill. Compare monthly bytes saved times price with extra monthly reads and compute. Include recovery drills and retained old generations during rollout.

## Extend the library

Find a production account through [Awesome Scalability](https://github.com/binhnguyennus/awesome-scalability), [AWS Builders’ Library](https://aws.amazon.com/builders-library/) or [USENIX FAST](https://www.usenix.org/conference/fast25/technical-sessions). Search for a symptom such as “write amplification compaction production”. Check the original report, version, denominator, failure modes and measured outcome. Keep local evidence separate from vendor claims. Add a route and offline test when introducing a new workload.
