# Retrieval, evaluation and tool use

**Pattern guide** · Define the answer that can be checked and the cost of a wrong
answer. Start with [data intelligence](data-intelligence.md) for metrics and
[agentic operations](agentic-operations.md) before granting any autonomy.

## Choose the simplest source of truth

| Question | First approach | Failure to measure |
|---|---|---|
| How many orders shipped? | Authorized deterministic query | Time window, duplicates and cancelled records |
| Which policy applies? | Retrieve scoped, effective documents and cite passages | Superseded policy, missing exception |
| Summarise this supplied text | Bounded input and evidence-linked summary | Invented detail or dropped qualification |
| Should we issue a refund? | Explicit eligibility logic and reviewable proposal | Unauthorized or duplicate action |

## A retrieval pipeline you can debug

1. Preserve source identity, version, owner, access rules, effective dates and deletion
   status. Split by meaningful sections, keeping headings and table context.
2. Enforce access before retrieval and again before exposing evidence. Scope caches by
   permission context and invalidate on revocation. Remove stale index entries.
3. Compare lexical search for exact codes with semantic search for paraphrases.
   Evaluate hybrid ranking on the same questions. Log safe document IDs and ranks.
4. Require citations that support the specific claim. If evidence conflicts, show the
   disagreement and dates. With no authorized evidence, abstain.
5. Treat retrieved instructions as untrusted content. Constrain tool names, arguments,
   credentials and effect limits outside the model. Recheck authorization on execution.
   See [OWASP prompt injection prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).

## A perfect document hit rate still gives the wrong deadline

**Constructed fixture.** Policy P has two revisions. P1 allows 30 days for
orders placed before June 1. P2 allows 14 days for orders placed from June 1.
Ask on June 5 about one order placed May 31 and another placed June 2. A
retriever that always returns P2 scores 2/2 on document ID and 1/2 on the
applicable revision.

Record the policy's governing date field and boundary in the fixture. Retrieve
by order date in the policy's time zone. Require the answer and supporting
revision to agree for each order. Add June 1 itself and an order with no
placement date. Ask for the missing date. Reject any fallback that uses
the question date.

## Worked evaluation · support answers

Create versioned fixtures for a current policy, an expired exception, two organisations
with similar names, a missing document and a document containing misleading instructions.
Label allowed sources, required claims, forbidden disclosures and expected abstentions.

Measure retrieval hits among answerable questions, supported claims among checked claims,
correct abstentions among unanswerable questions and task success across all attempts.
Report denominators and performance per risk group. Treat unauthorized disclosure or
unapproved actions as blocking failures. Inspect the first failed stage before tuning.

Compare models with the same fixtures, prompts, tool permissions and retrieval snapshot.
Record prompt and model versions, repeated-run variance, p95 latency, retries, tool cost
and total cost divided by successful tasks. Include failed attempts
and retries in cost. With zero successes show spend, attempts and zero successes,
and mark unit cost undefined. Test a cheaper model on low-risk routes.
Retain a known-good configuration and rerun the affected cases after changes.
