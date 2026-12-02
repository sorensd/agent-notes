# Munder Difflin OMS pilot: reviewed work, not release authority

## Tracking-search handoff reviewed 2 December 2026

Reviewed exact OMS pilot head `1dd89846693b851023d9dbe5783f2f45488751cf`,
against base `5a80d423db1ac3c45362d5d8458ac9f5aea73e78`. The head contains
four commits: initial tracking search, discoverability copy, independent verification,
and completeness fixes. This is a local pilot handoff, not evidence of deployment.

Implemented scope: existing staff header search and Orders search accept full tracking
identifiers as text; package-item order links and shipment breadcrumbs are searched,
shipment-header numbers get an additive index (migration 0201), and a 51-result sentinel
switches Orders filtering to EXISTS so counts/pagination are not silently capped at 50.
Shape gate is 8–120 characters with a digit. Matching probes exact/as-upper/as-lower/
canonical forms; arbitrary mixed-case stored values are NOT generally case-insensitive.
Existing server permission filters remain in place.

### Independent review result: incomplete edge case

A valid consolidated shipment can have NULL shipment.order_id, a tracking number only
on the shipment header, and package_items linking its packages to order_lines/orders.
The new header branch requires a non-null shipment.order_id, while the package branch
requires the number on the package itself. That combination therefore returns zero
orders. Reproduced with the exact TRACKING_ORDER_SQL extracted from the reviewed
source in local SQLite and a minimal valid relationship fixture. The >50 EXISTS branch
has the same omission. Follow-up must traverse package-item order associations from a
matching shipment header too, and test both staff search surfaces plus the >50 path.
Do not mark the handoff fully complete or release-cleared until this is fixed.

### Verification and limits

Clean detached tree at the exact head, Node 24.19.0:

```sh
npx vitest run test/search.test.ts test/query-plans.test.ts \
  test/off5-tracking-search-verification.test.ts \
  test/client/orders-tracking-search-ui.test.ts
```

Result: 4 files / 68 tests passed, including permission denial, identifier precision,
header-only direct-order links, pagination and indexed helper query plans. These tests
omit the reproduced combined header-only/consolidated case. Client checks here inspect
source contracts; they are not rendered-browser acceptance. Initial sandbox run could
not bind localhost; authorized local runner retry passed. No full regression, typecheck,
production-scale performance test, integration with newer main, migration-number
reservation check, merge or deployment was performed by this review.

### Reusable lessons

- Test combinations of supported storage shapes, not only each independently: nullable
  parent breadcrumbs plus authoritative item links are a common search blind spot.
- Keep long tracking numbers as strings end to end; numeric conversion loses precision.
- A capped ID prefetch must not silently cap list counts or later pages. Test all result
  IDs across pages, preserving the existing sort instead of assuming insertion order.
- Indexed canonical-form probes are not equivalent to arbitrary case-insensitive search.
- Keep multi-agent completion claims separate from independent review and combined
  release evidence. A green focused suite can still miss a valid relationship shape.
