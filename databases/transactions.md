# SQL correctness under load

**Pattern guide** · Start with the invariant. Choose the engine and transaction
mechanism after you know what two concurrent writers must never do.

## Check the database assumptions that already failed

A [nullable tenant key](../platform/cloudflare-workers.md#sqlite-unique-indexes-do-not-see-nulls-as-equal-d1)
allowed duplicate global grants when two isolates initialized together. Test two
concurrent initializations, both with a tenant and with a global scope. Verify
uniqueness on the actual engine. For large lists also check
[secondary queries](../platform/cloudflare-workers.md#full-pages-fail-with-http-500-while-small-searches-work)
at the maximum page size.

## Last item in stock

Two customers see one unit. A read followed by a later unconditional write can
accept both. One possible relational design uses a conditional mutation.

```sql
UPDATE inventory
SET available = available - :qty
WHERE tenant_id = :tenant AND sku = :sku AND available >= :qty;
```

This is illustrative SQL with named parameters. Require a positive bounded integer,
authorized tenant and a unique inventory row per tenant and SKU. Add a nonnegative
constraint where supported. Record the reservation and its unique request identifier
in the same atomic unit. If the mutation affects anything other than one row, abort
that unit. Bind the identifier to the request contents and return the prior result on
a matching replay. A fresh request ID on every retry defeats this design.

**Engine check** · Confirm transaction semantics and affected-row handling with the
actual adapter. For D1, read [the transaction limitations](../platform/cloudflare-workers.md)
before assuming the application can branch inside a batch. For PostgreSQL consult
[transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html). For MySQL verify the storage engine, indexes and
[InnoDB locking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html). Keep network calls outside a retried transaction.

## Choosing a concurrency strategy

| Problem | Candidate | What to test |
|---|---|---|
| A single counter | Conditional update | Two writers compete for the last unit |
| A long editing session | Expected version on save | Preserve unsaved changes on conflict |
| Several rows with shared limits | Lock an agreed parent or use suitable serializable execution | Concurrent inserts into a previously empty set |
| Duplicate delivery | Unique operation key plus durable result | Same key with a different payload |
| Deadlock or serialization failure | Bounded retry of the entire safe transaction | No repeated external effect |

## Query performance

Take a real query shape with representative parameter distributions. For a tenant's
latest orders ordered by creation time and ID, evaluate a composite index beginning
with the tenant and matching the sort. Compare plans on small and large tenants.
Measure rows scanned, sorts, lock waits and write cost. A faster read can make every
insert more expensive. Use safe isolated data for plans that execute mutations.

For pagination include a unique tie-breaker in both ordering and cursor comparisons.
Test inserts between pages, equal timestamps and deleted cursor rows. For point-in-time
exports define a snapshot boundary. See [service design](../backend/services.md).

## Schema changes with old clients

Expand with compatible fields, deploy compatible readers and writers, then backfill
in resumable batches. Check mismatches and lag before switching reads. Observe old
client traffic before retiring the old path. Test a clean install, populated upgrade,
interrupted backfill and application rollback against the expanded schema.
Pair this with [recovery evidence](../infrastructure/recovery.md).
