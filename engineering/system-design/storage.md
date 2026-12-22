# Small edits keep producing full objects

**Evidence.** The [archive and delta investigation](../../platform/cloudflare-workers.md#delta-storage-for-small-edits-in-large-files) found unchanged Office content hidden by compression. A one-byte change on a generated file yielded a 685-byte revision with verified recovery. That result excludes metadata. Compare actual files before selecting an encoding.

## Choose the cheapest recoverable representation

| Workload | Mechanism in use | Cost or failure to test |
|---|---|---|
| Exact duplicate uploads | [GitLab fork pools](https://docs.gitlab.com/administration/repository_storage_paths/) share Git objects. With content-addressable storage, an authorized logical reference points to immutable content identified by its digest. | Separate tenant and encryption domains. Never expose existence through a public hash lookup or skip proof of upload. Concurrent inserts need one atomic winner. |
| A few changed bytes | [Git repack](https://git-scm.com/docs/git-repack.html) stores compressed deltas. Encode copies from a known base and literal inserts, then compress if profitable. | Bound depth and expansion. Compare patch plus index and base reads against a compressed full object. |
| Insertion shifts every fixed block | [FastCDC](https://www.usenix.org/conference/atc16/technical-sessions/presentation/xia) uses cheap content-dependent boundaries with size controls. [restic](https://github.com/restic/restic/blob/master/doc/design.rst) reuses blobs across snapshots. | Smaller chunks increase index and request cost. A boundary fingerprint only selects cuts. Verify content separately. |
| Many versions of a tree | [Clojure structural sharing](https://clojure.org/reference/data_structures) reuses immutable branches. Copy the changed leaf and its path up to a new root. | Old roots pin reachable data. Measure retained nodes after expiry and avoid mutable shared leaves. |
| Snapshot of a writable dataset | [Btrfs copy-on-write](https://docs.kernel.org/6.2/filesystems/btrfs.html) shares extents until changes allocate new ones. | A small random write may rewrite a large extent. A snapshot on the same disk shares its failure domain. |
| Many similar short records | [Zstandard dictionaries](https://facebook.github.io/zstd/) supply recurring sequences missing from one record. Train on representative permitted examples and test on held-out data. | Store dictionary ID and decoder version. Retain the dictionary across restores. Keep secrets and tenant data out of shared dictionaries. |
| Hundreds of tiny revisions | [restic packs](https://github.com/restic/restic/blob/master/doc/design.rst) group blobs. Index immutable pack, offset, length and digest for range reads. | Count range requests, unused bytes, repack traffic and deletion deadlines. Group by retention and access class. |

### One edit, three possible outcomes

For an insertion near the start of a byte stream, a delta can copy the prefix, insert the word and copy the suffix. Fixed offsets may miss every later match. Content-defined chunking can resynchronize after the insertion and reuse later chunks. A rewritten compressed stream can defeat both. Compare candidates by final bytes including headers. Escalate to chunking only where similarity and file size justify the scan.

For ZIP-based documents, compare members before considering a reversible transform. Preserve entry order, headers, timestamps, compression details, opaque members and trailing bytes. Re-serializing XML or regenerating a PDF can change bytes even when rendering matches. Store exact original streams or a reversible residual. Fall back to a full version on mismatch, unsupported input, excessive expansion or timeout. Keep editable state and export identity separate.

### Publish and recover

1. Hash the accepted bytes while streaming. Record length and SHA-256 independently for each representation. Check ownership before resolving any reference. Authenticate manifests through the trusted application store.
2. Build a bounded candidate against an immutable standalone base. Include codec version, base ID, output length, digest and ordered ranges. Reject cycles, out-of-bounds copies, unbounded decompression and excessive dependency counts. Reconstruct and verify before promoting.
3. Publish using a conditional head update against the expected revision. A concurrent save must reconcile or conflict. Group keystrokes into a recoverable draft and commit meaningful revisions. Preserve explicit checkpoints and crash recovery. A retry reuses its operation ID.
4. For a two-provider archive such as Telnyx and B2, record independent verification of the exact generation on each. Verify bytes by readback or a supported trusted full-object checksum. Multipart ETags are insufficient. Keep staging until both receipts and durable references commit. Test each provider alone.
5. During compaction, publish a verified replacement index before retiring old packs. Trace live heads, retained history, holds, dictionaries, pending uploads and in-flight reads. Recheck generations after a grace interval. Stop cleanup on uncertain reachability. Test deletion with a shared base still referenced.

See [backup slicing and pipelined uploads](../../infrastructure/recovery.md#snapshot-advances-but-archive-uploads-stay-at-zero) for sending sealed packs while capture continues and recovering after a lost acknowledgement.

## Repair and placement

[Apache Cassandra](https://cassandra.apache.org/doc/4.1/cassandra/architecture/dynamo.html) uses **Merkle trees** to compare replica ranges. Hash ordered leaves with stable boundaries and compare roots at the same snapshot. Descend only into mismatches. Periodically read actual bytes to detect corruption hidden behind stale metadata. Use a simple manifest comparison for small sets.

[Backblaze B2](https://help.backblaze.com/hc/en-us/articles/218485257-B2-Resiliency-Durability-and-Availability) describes **erasure coding** with 17 data and three parity shards. Ideal payload overhead is 3/17. Repair traffic, placement and correlated failures matter. Provider-internal parity cannot recover an account-wide deletion. Preserve independent redundancy requirements.

[S3 Intelligent-Tiering](https://aws.amazon.com/s3/storage-classes/intelligent-tiering/) illustrates access-based **tiered storage**. Estimate idle months needed to recover migration, retrieval and monitoring costs. Check minimum billable sizes and restore times per actual provider. A cold base makes every dependent revision cold. Keep frequently referenced bases accessible.

## Acceptance workload

Replay exact duplicates, insertions at start and end, random rewrites, already compressed media, incompressible bytes, interrupted publication and a missing base. Restore random historical versions after compaction from each replica. Compare byte length and digest with the saved fixture. Track stored bytes including manifests, peak memory, PUT/GET counts, first byte and full restore p95. Require zero incorrect restores. Roll back by keeping old readers and manifests until the new format passes recovery drills.
