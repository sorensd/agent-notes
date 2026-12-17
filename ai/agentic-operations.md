<a id="agentic-operations-how-data-intelligence-and-automation-compound-into-10x"></a>
# When can an agent act on an alert?

<a id="the-thesis"></a><a id="worked-example--a-custom-apparel-oms-and-its-observer-bot"></a>
## One order was enough to find missing data

At design time a custom apparel order system had **one production order**. The team
planned a daily assistant called Observer Bot. It could check for a missing vendor
immediately. That same database could not support a claim about vendor reliability.
The team deferred prediction and designed the records first. The following is a
design example. There was no measured productivity gain.

<a id="the-three-layers-and-why-order-matters"></a><a id="the-non-negotiables-why-these-initiatives-fail-without-them"></a>
## Store the evidence needed for the decision

An order may be late because artwork approval stalled or because the supplier missed
a deadline. A final delivery timestamp alone cannot separate these causes. Record the
promised and actual times at each handoff, the quantities affected and who was waiting
on whom. Retain the original promise when someone revises it.

| Decision | Minimum useful evidence | Withhold the recommendation when |
|---|---|---|
| Assign a vendor | Unassigned units, ship deadline, current revision | Assignment or cancellation status is stale |
| Investigate a vendor | Defects, missing units, promised vs actual dates, comparable past work | The baseline is thin or the job mix changed |
| Review margin | Price rule at sale, waived fees, absorbed rush costs, unit cost, freight, tariff and rework | Missing costs would be counted as zero |
| Plan a reorder or ETA | Seasonal history for the team or measured transit on the same lane | A new season, service or route breaks the comparison |

Link each result to its rows, time window and denominator within the viewer's access.
Show missing evidence explicitly. A scenario moving 30% of production to another
region also needs capacity, cost and lead-time assumptions. Label it a simulation.
For calculations and forecast evaluation see [data intelligence](data-intelligence.md).

<a id="the-agency-spectrum--earn-each-step"></a><a id="how-to-start-the-industry-agnostic-playbook"></a>
## Test the gap between showing and acting

**Constructed regression case.** A briefing flags 12 unassigned units on revision 7
with four days to ship. Before anyone clicks, a colleague assigns eight on revision 8.
An assistant acting on the displayed quantity could allocate 20 units against 12.

1. **Observe and explain.** Show the 12 units, deadline and source revision. A missing
   vendor price is a separate finding. It must never imply a free supplier.
2. **Recommend.** Show the candidate vendor, evidence and uncertainty. Compare past
   recommendations with the existing decision rule on held-out outcomes before relying
   on a ranking. A high acceptance rate alone cannot establish that a supplier delivered.
3. **Assist.** Bind approval to the exact proposed change. Recheck permission and
   condition the write on revision 7 inside the transaction. On conflict, write nothing,
   show the four remaining units and request a fresh decision. A stale approval cannot
   authorize a changed order, external message or spend.
4. **Automate a bounded action.** Start with a reversible internal reminder if policy
   permits. Scope its unique key to account, order, rule and alert episode. Deliver the
   same event twice and assert one reminder. Resolve the alert on assignment. A later
   unassignment should open a new episode. Keep an audit history and a disable switch.

<a id="where-the-multiplier-actually-comes-from"></a>
## Measure the outcome

Group the daily changes into decisions due now, trends to watch and opportunities.
Rank within each group by urgency and exposed value. Show what changed since the
operator's last visit. Track accepted, dismissed and unseen suggestions separately
from outcomes. Sample missed cases too. Compare time saved against review and repair
time, publish misses alongside wins and keep threshold changes versioned and reversible.
