# Stripe

[Platforms](../README.md) · [Official skills and setup](https://github.com/stripe/ai) · [Review before installing](../README.md#read-before-installing)

## Checkout, webhooks and reconciliation

Review [stripe-best-practices](https://github.com/stripe/ai/blob/main/skills/stripe-best-practices/SKILL.md) for integration guidance. Select account model, API version
and payment flow before using a sample. Review MCP access separately.

Map the order to provider objects, account, currency and test environment. Exercise
an interrupted redirect, delayed event, duplicate delivery and partial refund with
test fixtures. Check both order and fulfilment history after each case.

See [payment state](../../commerce/payments.md), [webhooks](https://docs.stripe.com/webhooks) and [idempotency](https://docs.stripe.com/api/idempotent_requests).
