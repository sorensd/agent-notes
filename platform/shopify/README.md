# Shopify

[Platforms](../README.md) · [Official skills and setup](https://github.com/Shopify/agent-skills) · [Review before installing](../README.md#read-before-installing)

## Themes, headless commerce and apps

| Surface | Official skill | First question |
|---|---|---|
| API discovery | [shopify-dev](https://github.com/Shopify/agent-skills/blob/main/shopify-dev/SKILL.md) | Which surface and version own this feature? |
| Theme | [shopify-liquid](https://github.com/Shopify/agent-skills/blob/main/shopify-liquid/SKILL.md) | Can a merchant edit the section? |
| Admin | [shopify-admin](https://github.com/Shopify/agent-skills/blob/main/shopify-admin/SKILL.md) | Which access scope is essential? |
| Headless | [shopify-storefront-graphql](https://github.com/Shopify/agent-skills/blob/main/shopify-storefront-graphql/SKILL.md) | Which market and buyer context apply? |
| Discounts | [shopify-functions](https://github.com/Shopify/agent-skills/blob/main/shopify-functions/SKILL.md) | Which extension point enforces the rule? |

For Hydrogen, POS, checkout UI or customer accounts use the catalog's surface-specific
entry. A checkout display and the rule it describes can need different skills.

**Wrong price** · Follow one variant through its market, currency, compare-at value,
display, cart and checkout. Try a direct link, option change and browser back. Distinguish
stale state from a checkout-only discount. Include sold-out and single-variant products.

Use a development store or unpublished theme. Preserve merchant settings and app blocks.
Run theme checks and preview editor changes. Publishing and real orders require separate
authority. See [theme field notes](../shopify.md) and [payments](../../commerce/payments.md).

**An order imported successfully but a line is missing** · Check
[each nested cursor](../../engineering/coding-agent-instructions.md#strict-typescript-passed-while-an-import-could-silently-lose-lines).
Replay page two with 101 lines. Compare quantities, exact decimal amounts and
currencies. Append a duplicate while retaining every ID. A set comparison alone
will still pass. See the [regression](../../testing/strategy.md#a-duplicate-vanishes-in-the-test-helper).
