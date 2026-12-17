<a id="instructionsmd"></a><a id="universal-coding-agent-instructions"></a><a id="44-when-a-task-is-assigned"></a><a id="45-when-information-is-missing"></a><a id="16-ask-only-for-information-that-actually-changes-the-implementation"></a>
# Changing existing code

[Detailed checklist and all 47 original sections](implementation-reference.md) ·
[Platform decisions](implementation-reference.md#17-deployment-platform-comes-first) ·
[UI libraries](implementation-reference.md#7-use-ready-made-frontend-systems)

Identify the caller, the outcome it needs and the smallest test that would catch a mistake.
Trace the current path through configuration, code and tests. Ask only when an unresolved
choice changes behavior, authority or cost. Follow the repository’s own delivery rules.

<a id="1-never-reinvent-the-wheel"></a><a id="2-search-before-coding"></a><a id="3-package-first-implementation"></a><a id="4-custom-code-is-the-last-option"></a><a id="27-do-not-write-code-to-avoid-a-small-dependency-without-reason"></a><a id="28-prefer-boring-proven-technology"></a><a id="29-check-package-health"></a><a id="30-do-not-reimplement-package-source-code"></a><a id="46-default-philosophy"></a><a id="47-final-rule"></a>
<a id="step-1-inspect-the-current-project"></a><a id="step-2-check-the-framework"></a><a id="step-3-search-for-a-maintained-package"></a><a id="31-use-skills-mcp-tools-and-available-agent-tools"></a><a id="32-documentation-first-for-unknown-apis"></a><a id="33-code-generation-should-be-the-final-step"></a>
## Decide what to reuse

1. Search for the same job elsewhere in the project. Check the installed version in the lockfile
   and use the [matching platform documentation](../platform/README.md) to verify unfamiliar APIs.
2. Compare a built-in feature, a maintained dependency and the smallest local implementation.
   Weigh compatibility, license, security history, runtime cost and ongoing maintenance.
   A small formatter may fit locally. Maintaining an XLSX writer is a different commitment.
3. Before adding a worker, queue or backfill, show a real input the existing service cannot handle.
   [We optimized FFmpeg while overlooking a managed alternative](ffmpeg-backfill.md#we-made-the-wrong-system-faster).
   Record the missing capability and keep custom code confined to that gap.

<a id="15-backend-discovery-before-implementation"></a><a id="17-deployment-platform-comes-first"></a><a id="cloudflare-workers"></a><a id="vercel"></a><a id="supabase"></a><a id="firebase"></a><a id="aws"></a><a id="19-database-work"></a><a id="25-api-integrations"></a><a id="26-do-not-create-giant-utility-files"></a><a id="34-modify-existing-architecture-instead-of-duplicating-it"></a><a id="35-keep-implementations-small"></a><a id="43-do-not-abstract-too-early"></a>
## Check the deployment boundary

Trace where the code executes, what persists across requests, and which identity can read or
write it. Check resource limits at the expected volume. Use the existing database client and
migration path. Keep provider-specific conversions in a small adapter near the feature.

<a id="21-pdf-generation-example"></a><a id="22-excel-export-example"></a><a id="23-image-processing-example"></a><a id="24-file-upload-example"></a>
Original choices and checks for [PDF](implementation-reference.md#21-pdf-generation-example),
[Excel](implementation-reference.md#22-excel-export-example),
[image processing](implementation-reference.md#23-image-processing-example) and
[uploads](implementation-reference.md#24-file-upload-example)

- **Exports.** A printable page may need only a print stylesheet. For a server-generated
  invoice, check font availability and page breaks in the actual runtime. Reopen exported
  workbooks and check that leading zeros in identifiers survive.
- **Images and uploads.** Check on-demand transforms before generating every size in advance.
  With signed uploads, constrain the key and lifetime and validate stored content before use.

<a id="18-authentication-must-not-be-invented"></a><a id="41-security"></a><a id="20-validation"></a><a id="42-test-the-integration-not-the-library"></a>
Use maintained authentication, session and cryptography implementations. For sign-in,
[OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html) adds authentication
to OAuth authorization. Check access on the server. Test refusal as well as success at the
actual integration boundary. A typed SDK can still deliver incomplete data.

### Strict TypeScript passed while an import could silently lose lines

**Symptom.** In a December 2026 order import review, a Shopify order with 101 lines
could appear complete after the first 100. The adapter also discarded currency
codes. Production loss was never confirmed.

**Cause.** The query paginated orders, but each order had its own line cursor.
See [Shopify GraphQL pagination](https://shopify.dev/docs/api/usage/pagination-graphql).
An untyped mapper treated missing edges as an empty array. A schema applied to
the converted object could no longer distinguish missing, truncated or foreign
currency data. [noImplicitAny](https://www.typescriptlang.org/tsconfig/noImplicitAny.html) still permits explicit `any` and unchecked JSON.

**Fix.** Parse untrusted input as `unknown` and validate fields before conversion.
For signed webhooks, verify the original payload before narrowing or stripping
fields. Read [Shopify MoneyV2](https://shopify.dev/docs/api/admin-graphql/latest/objects/MoneyV2)
as an exact decimal and currency. Validate scale before conversion. Use the ledger’s
exact units and the provider’s operation-specific rules at the boundary.
[Stripe currency exceptions](https://docs.stripe.com/currencies#special-cases)
include a charge of 5 ISK represented as 500. Reject unexpected precision unless
an explicit rounding rule applies. Preserve shop, presentment and settlement amounts.
Follow every nested cursor,
reject repeated cursors and mixed revisions, and fail closed on incomplete data.
For an import, publish the order and complete line set atomically. If the set
cannot fit one transaction, stage isolated batches and publish only the verified
revision. Retain provider receipts durably even if allocation must wait. Reconcile
by scoped source ID, transaction, currency and amount before booking once.
See [D1 statement limits](../platform/cloudflare-workers.md#d1s-100-bound-parameters-count-every-column-not-the-ones-you-set).

Apply the same rule to browser messages and saved payment evidence. Explicit
absence, such as an order field set to null, differs from a malformed response.
Reject malformed callers before rendering. A bad optional error message should
still allow call cleanup.

**Why it was hard to find.** Small fixtures fit one page and a type assertion
made the shape look checked. Run a syntax-tree check for explicit TypeScript
`any` and Zod `any()` on application code in CI. Pair it with tests for malformed
messages, foreign amounts, a second page, and a late insert failure followed by
a retry. A syntax check alone cannot prove runtime safety.

**Regression fixture.** Return IDs 1–100 with a next cursor, then ID 101. Make the second
write fail. Readers should see the prior complete revision until retry publishes all 101
distinct IDs. Replay the same receipt and assert one booking. Compare IDs as well as counts
so a duplicate of line 100 cannot stand in for line 101. Also append an extra copy
while keeping every expected ID. Compare multiplicities before indexing the rows.

<a id="5-frontend-quality-is-a-hard-requirement"></a><a id="6-before-building-a-frontend-identify-the-page-type"></a><a id="7-use-ready-made-frontend-systems"></a><a id="8-look-for-complete-page-components-before-assembling-them"></a><a id="9-use-icon-libraries"></a><a id="10-use-charting-libraries"></a><a id="11-use-real-data-structures"></a><a id="12-frontend-design-process"></a><a id="13-minimize-css"></a><a id="14-do-not-build-component-systems-inside-applications"></a>
<a id="36-high-quality-frontend-requirement"></a><a id="37-avoid-ai-slop"></a><a id="38-use-references-for-important-ui"></a><a id="39-responsiveness-is-required"></a><a id="40-accessibility"></a>
## For a screen, start with the task

Name the [page type](../design/ui-library-ecosystem.md), primary user and next action.
For an operator comparing orders, preserve row alignment and selection while data loads.
For checkout, keep the amount, next action and recovery path visible. Match the project's
layout, tokens, components, icons and charts. Reuse accessible primitives for focus and
keyboard behavior. Try a narrow viewport, long real labels, empty data and a failed save.
Verify the result through the [actual consumer](../process/delivery-rules.md) and reuse
[still-valid checks](../process/efficient-execution.md).
