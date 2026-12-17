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
actual adapter. For D1, read [the transaction limitations](../platform/cloudflare-workers.md#d1-batch-succeeds-when-a-conditional-update-matches-zero-rows)
before assuming the application can branch inside a batch. For PostgreSQL consult
[transaction isolation](https://www.postgresql.org/docs/current/transaction-iso.html). For MySQL verify the storage engine, indexes and
[InnoDB locking reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html). Keep network calls outside a retried transaction.

### D1 reservation fixture

A zero-row UPDATE still succeeded and the following booking committed. In this
SQLite example the reservation insert drives the decrement. The
[trigger](https://www.sqlite.org/lang_createtrigger.html) aborts the statement
on missing or insufficient inventory. Use ordinary inserts without conflict
suppression or replacement. Each statement below belongs in a test migration.

```sql
CREATE TABLE stock (
  tenant TEXT NOT NULL, sku TEXT NOT NULL,
  available INTEGER NOT NULL CHECK(typeof(available) = 'integer' AND available >= 0),
  PRIMARY KEY (tenant, sku)
);
CREATE TABLE reservation (
  tenant TEXT NOT NULL, request_id TEXT NOT NULL, sku TEXT NOT NULL,
  qty INTEGER NOT NULL CHECK(typeof(qty) = 'integer' AND qty > 0),
  PRIMARY KEY (tenant, request_id)
);
CREATE TRIGGER reserve_stock AFTER INSERT ON reservation
BEGIN
  SELECT CASE WHEN NOT EXISTS (
    SELECT 1 FROM stock WHERE tenant = NEW.tenant AND sku = NEW.sku
      AND available >= NEW.qty
  ) THEN RAISE(ABORT, 'stock unavailable') END;
  UPDATE stock SET available = available - NEW.qty
    WHERE tenant = NEW.tenant AND sku = NEW.sku;
END;
```

For an isolated test, seed one unit for tenant A. Insert a reservation of one
with a fresh ID. Expect one reservation and zero remaining. Try another ID, a
missing SKU, tenant B and zero quantity. Each must fail without changing either
table. The successful request ID must reject a second insert.

This fixture was exercised locally on SQLite. Repeat against an isolated D1
binding and the deployed adapter before relying on it. Authorize the actor and
derive scope server-side, enforce quantity bounds, bind all values and protect
both tables from bypass writes. On duplicate or ambiguous completion read the
authoritative operation record under the same scope. Compare the full request
and return the prior result only on an exact match. This example models successful
takes only. Persist other outcomes if the API promises replay for them. Test
concurrent writers, crash recovery, response loss and same-key payload conflicts.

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
