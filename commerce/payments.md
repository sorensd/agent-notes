# Payment state, retries and reconciliation

**Pattern guide** · Preserve all project finance rules. Check the provider's current
contract for the integration, account model and API version. Use sandbox fixtures.
[Stripe webhooks](https://docs.stripe.com/webhooks) and [idempotent requests](https://docs.stripe.com/api/idempotent_requests) illustrate the distinctions.

## Keep three histories

| History | Authoritative question | Example |
|---|---|---|
| Order | What did the buyer agree to? | Price snapshot, items, discount, tax, shipping, currency |
| Payment attempts | What does the provider confirm? | Authorization, capture, failure, refund, dispute |
| Fulfilment | What has the merchant delivered? | Shipment, entitlement, cancellation, return |

Display a pending state when confirmation is missing. A success redirect is evidence
of navigation. Fulfil only after the required trusted payment state and business checks.
An authorized amount and a captured amount may differ.

## Lost response after submission

1. Resolve amount and currency on the server. Persist an operation key and immutable
   request details before sending. Use exact units appropriate to the provider and currency.
2. If the response is lost, retain the same logical attempt. Use the provider's supported
   lookup or retry within its documented idempotency scope and retention window.
   Escalate ambiguous outcomes before creating a second charge.
3. Verify webhook authenticity with the official library and required original payload.
   Check account, environment, object association, currency and expected amount.
4. Durably accept the event before acknowledging it. Deduplicate delivery IDs and
   independently guard the business effect. Two events can describe one transition.
5. Apply valid transitions under concurrency control. Resolve reordered events from
   authoritative state. Dispatch fulfilment via a durable [job](../backend/services.md)
   with a stable effect key. Make retries and manual intervention auditable.

**Stripe API v1 example** · Verify the signature against raw request bytes using
the endpoint secret. Persist a unique event ID scoped by environment and account.
A duplicate event can receive success once durable acceptance is confirmed.
Retry the same operation with the same parameters and key only while the
[idempotency contract](https://docs.stripe.com/api/idempotent_requests) applies.
Keys can be pruned after 24 hours. A later replay can create a new operation.
An unresolved provider error needs investigation even if the same error repeats.

## Reconciliation exercise

Use a fictional capture of 10,000 minor units, a refund of 2,500 and fees of 300.
If all three entries settle together with no other adjustments, expected net is 7,200.
Compare gross, refunds and fees separately. Two offsetting errors can hide in the net.

Group by provider account, currency and settlement window. Match by stable IDs.
Distinguish timing differences from missing, duplicate, mismatched and disputed items.
Queue discrepancies with evidence, age and owner. Never silently rewrite a ledger to
force agreement. For concurrent partial refunds, reserve pending refund amounts before
issuing another and check the refundable balance against provider state.

## Historical Shopify import

- Record the store, API version, granted scopes, date window and time zone.
  The [Admin Order object](https://shopify.dev/docs/api/admin-graphql/latest/objects/Order)
  defaults to 60 days. Older orders require approved `read_all_orders` alongside
  [ordinary order access](https://shopify.dev/docs/api/usage/access-scopes).
  Verify effective access against an expected older record before reporting coverage.
- [Page](https://shopify.dev/docs/api/usage/pagination-graphql) the order connection
  and each nested line-item connection independently. Treat query errors, a stalled
  cursor or a truncated transaction list as incomplete. Recheck edited orders.
- Persist separate unique keys for each source, store, object kind and external ID.
  Match order, line and transaction independently. Compare transaction kind, status,
  parent, currency and amount. An authorization and its capture are one flow.
  Never create a charge during a backfill. Quarantine conflicting matches. Leave
  uncertain products for review even when the payment is confirmed.
- Keep [shop and presentment money](https://shopify.dev/docs/api/admin-graphql/latest/objects/moneybag)
  separate. Reconcile [settlement currency and rate](https://shopify.dev/docs/api/admin-graphql/latest/objects/OrderTransaction)
  against processor records, including fees, rounding, reversals and their source.
  For Stripe inspect the [balance transaction](https://docs.stripe.com/api/balance_transactions/object).
  Never sum USD, CAD and MXN into one unlabeled total or invent a missing rate.
- Rehearse an order with 101 lines at page size 100, a second store using the same
  local order number, a late partial refund and a payment already recorded by a
  webhook. Run twice and interrupt after the first page. Compare actual IDs and
  per-currency totals. Recovery must add only missing effects and preserve review items.

**Acceptance** · Interrupt the browser, replay delivery, reverse event order, delay
settlement and repeat fulfilment after a crash. Verify one intended effect, a recoverable
customer view and a complete audit trail. Include [old-tab continuity](../platform/customer-safe-deployments.md).
