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

## Reconciliation exercise

Use a fictional capture of 10,000 minor units, a refund of 2,500 and fees of 300.
If all three entries settle together with no other adjustments, expected net is 7,200.
Compare gross, refunds and fees separately. Two offsetting errors can hide in the net.

Group by provider account, currency and settlement window. Match by stable IDs.
Distinguish timing differences from missing, duplicate, mismatched and disputed items.
Queue discrepancies with evidence, age and owner. Never silently rewrite a ledger to
force agreement. For concurrent partial refunds, reserve pending refund amounts before
issuing another and check the refundable balance against provider state.

**Acceptance** · Interrupt the browser, replay delivery, reverse event order, delay
settlement and repeat fulfilment after a crash. Verify one intended effect, a recoverable
customer view and a complete audit trail. Include [old-tab continuity](../platform/customer-safe-deployments.md).
