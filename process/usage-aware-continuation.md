# Keep authorized work moving across usage resets

Use this for long jobs that may outlive a session. The safety property is
that a second worker can recover unfinished work without repeating an external
side effect. A reset timer alone cannot establish that property.

## A completed phase is a checkpoint, not a reason to become idle

**Symptom.** A build has permission, credentials, a clear next step and remaining usage,
but stops after one phase and waits for the next scheduled wake or another human prompt.

**Cause.** The agent treats "work in phases" as "end the turn after each phase". An hourly
follow-up disguises unnecessary idle time as automatic continuation.

**Fix.** Record the last verified step and the next authorized action. Continue
while scope, permissions, allowance and the execution environment permit.
A checkpoint adds no authority to schedule jobs, spend money, publish or change
production.

**Test the boundary.** Suspend a test worker just after a simulated upload succeeds
but before it saves the response. Resume twice from the same checkpoint. Check the
destination by operation key, reconcile the first result and assert one upload.
If the destination cannot establish the outcome, report uncertainty before retrying.
A passing phase test would miss this gap.

## Low allowance: checkpoint and schedule the next eligible resume

1. Use the product's account-usage tool when available. Report remaining allowance,
   window and reset timestamp; percentages are not an exact token count. Missing data
   means unknown, not zero or unlimited.
2. Allow time to save progress and hand off safely. Use the actual provider
   limits and the team's reserve policy where available.
3. Save branch, commits, dirty-file ownership, tests, exact next steps, pending jobs,
   approval boundaries and blockers in the project. Never save plaintext secrets.
4. If scheduling is authorized, update an existing job to avoid duplicates. Set
   the next eligible wake just after the relevant reset, using the owner's timezone.
   Check live allowance again on wake; do not assume a reset restored every limit.
5. Resume directly from the checkpoint. Do not restart finished work, duplicate uploads,
   re-run expensive tests without cause, or ask again for already recorded approvals.
6. Once allowance is adequate, continue actively across phases; a fallback heartbeat
   is not a reason to wait between them. Notify only meaningful progress, failures or
   needed user action; unchanged polling should stay quiet.

Use supported scheduling mechanisms, not a long blocking sleep or a workaround cron.
If the product cannot inspect usage or schedule a wake, say so rather than promising
automatic resumption. Explain any local app/network/awake prerequisites when relevant.
Never redeem reset credits, buy credits or enable paid services without explicit approval.

See [delivery rules](delivery-rules.md) for verification and authorization boundaries.


**Historical example.** One team used a five-hour allowance window with a
checkpoint near 5% and a post-reset restart threshold of 15%. A weekly 10%
reserve had left usable time idle. Those numbers described that account's
preferences on 15 November 2026. They are neither defaults nor provider limits.
