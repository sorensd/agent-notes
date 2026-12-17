# Platforms and official skills

[Handbook](../README.md) · [Project starter](../project-starter.md) · [Skill review](../process/skills-and-tooling.md)

Publisher links checked 17 December 2026. Each guide pairs a skill selection with a
verification path. Catalog contents can change.

| Platform guide | Use for | Official source |
|---|---|---|
| [Cloudflare](cloudflare/README.md) | Workers, D1, R2 and edge routing | [cloudflare/skills](https://github.com/cloudflare/skills) |
| [Shopify](shopify/README.md) | Themes, headless commerce and apps | [Shopify/agent-skills](https://github.com/Shopify/agent-skills) |
| [Vercel](vercel/README.md) | React and preview deployments | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) |
| [AWS](aws/README.md) | Accounts, infrastructure and services | [aws/agent-toolkit-for-aws](https://github.com/aws/agent-toolkit-for-aws/blob/main/skills/README.md) |
| [Supabase](supabase/README.md) | PostgreSQL, policies and migrations | [supabase/agent-skills](https://github.com/supabase/agent-skills) |
| [Stripe](stripe/README.md) | Checkout, webhooks and reconciliation | [stripe/ai](https://github.com/stripe/ai) |
| [Expo](expo/README.md) | React Native builds and upgrades | [expo/skills](https://github.com/expo/skills) |
| [Firebase](firebase/README.md) | Client data, access rules and emulators | [firebase/agent-skills](https://github.com/firebase/agent-skills) |

## One check before trusting the sample

A skill can produce plausible code against the wrong account. Record the skill
revision, runtime or API version, target scope, a failure fixture and the evidence
that would disprove its advice. The catalog links above float with publisher changes.

| Surface | Test a boundary the happy path misses |
|---|---|
| [Wrangler environments](https://developers.cloudflare.com/workers/wrangler/environments/) | Inspect resolved bindings per environment. A top-level binding need not appear in the selected environment. |
| [Shopify theme sync](https://shopify.dev/docs/storefronts/themes/tools/github) | Confirm an editor change returns to the intended branch on a disposable preview. |
| [Vercel environments](https://vercel.com/docs/deployments/environments) | Confirm the preview's database and callback targets independently of its URL. |
| [Lambda with SQS](https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html) | Check `ReportBatchItemFailures`, then compare returning one failure with throwing the whole batch. Make every effect safe to repeat. |
| [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) | Query as an unrelated tenant through the actual view and function. Check owner privileges. |
| [Stripe delivery](https://docs.stripe.com/webhooks) | Deliver two valid events for the same transition and count fulfilments. |
| [Expo updates](https://docs.expo.dev/eas-update/runtime-versions/) | Verify a native dependency change ships in a compatible new build. |
| [Firestore rules](https://firebase.google.com/docs/firestore/security/get-started) | Test client denial and server IAM separately. Server client libraries bypass Firestore Security Rules. |

## Read before installing

1. Check the publisher, supported versions and exact skill folder. A similar registry
   name can belong to a different author.
2. Open `SKILL.md` and its linked references. Use a commit permalink and record the
   revision for repeatable review. Reading instructions needs no local installation.
3. Inspect scripts, hooks, destinations, permissions and bundled tools. A plugin may
   enable additional functionality. An MCP connection needs its own access review.
4. Follow [skill review](../process/skills-and-tooling.md). Install only with authorization
   using the publisher's current directions for your client. Verify the resolved name
   and source. Review changes before updating.

When no official skill fits, use vendor documentation and label community alternatives.
