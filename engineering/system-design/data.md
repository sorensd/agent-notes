# A small result scans a large history

**Evidence.** [SQLite’s query planner](https://www.sqlite.org/queryplanner.html) shows how a covering index avoids table lookups. [ClickHouse](https://clickhouse.com/blog/common-getting-started-issues-with-clickhouse) describes incremental views processing newly inserted blocks. Each makes reads cheaper by spending space or write work.

## Reduce reads in order

1. Inspect a representative query plan and rows read per result. For a recent-message page, constrain scope and conversation, order by a unique sequence and continue from the last sequence. Index matching predicates and order. Cover compact fields only. Compare index size and write latency before adding payload columns. Test first page, deep cursor and empty result.
2. For frequent misses across immutable files, [RocksDB Bloom filters](https://github.com/facebook/rocksdb/wiki/RocksDB-Bloom-Filter) skip a file on a definite negative. A positive still requires lookup. Measure false positives and memory. Stale or incomplete filters cannot safely exclude new data. Bypass during rebuild and never use a filter to authorize, bill or delete.
3. For approximate unique visitors, [Redis HyperLogLog](https://redis.io/docs/latest/data-types/probabilistic/hyperloglogs/) uses up to 12 KB per sketch and reports about 0.81% standard error. Merge compatible sketches to count unions. Adding daily counts double-counts returning visitors. Bound key cardinality and compare sampled exact counts. Use exact records for quotas, grants and financial totals.
4. For long-range analytics, [Parquet columnar storage](https://parquet.apache.org/docs/overview/) groups typed values for efficient encoding. Project just the needed fields. Partition by common filters like date, avoid one file per user and compact small files. Compare bytes scanned, open requests and late corrections against a row store. Keep point updates in the operational store where appropriate.

## Materialized views and incremental computation

A materialized view stores a derived answer. Incremental computation updates only affected results. For a daily order summary, keep the source revision, day, currency, count and exact minor-unit totals. When a corrected order changes day, subtract its previous contribution from the old bucket and add the new one to the new bucket. Never combine currencies without an explicit conversion policy.

Apply a change once using a unique event or source revision and transactionally advance the projection cursor. Preserve the old contribution or recompute the affected bucket when subtraction is impossible. ClickHouse insert-triggered views need explicit handling of historical changes, deletes and joined dimension changes. Test duplicates, gaps, reordered corrections, refunds and replay. Compare against a full recomputation at the same watermark. Show lag and route authoritative decisions to current data.

## Writes and overload

[Kafka producer batching](https://kafka.apache.org/43/configuration/producer-configs/) trades bounded wait for fewer sends. Flush by bytes, count or maximum age, whichever comes first. A durable draft or log protects acknowledged work. Coalesce superseded UI state, preserve distinct messages, financial events and explicit saves. Test crash before flush, partial success and retry with the same IDs.

[AWS queue backlog guidance](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/) motivates backpressure before saturation. At 120 arrivals/s and 100 completions/s, backlog grows by 1,200 per minute. At 80 arrivals/s afterwards, that minute takes another minute to drain. Use oldest age as well as depth. Cap per-tenant concurrency, isolate interactive work from OCR and bulk exports, expire obsolete previews and quarantine repeatedly failing jobs. Back off retries and cap attempts. Preserve admitted durable work.

Test slower consumers, an unavailable dependency and a tenant burst. Measure useful completions per second, retry amplification, oldest age, p95 interactive latency and storage growth. Release only when the queue recovers under realistic load without losing acknowledged events. Compare [cache collapse](cache.md) when identical reads dominate.
