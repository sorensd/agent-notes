# Design from the task

First classify the screen using the [original UI use-case table](ui-library-ecosystem.md).
Keep its density, motion budget, required states and warning signs. Use this second
table to choose a concrete failure test.

**Pattern guide** · Choose the interaction by the consequence of a mistake, frequency
of use and information a person needs to decide. A single app can use several rows.

| Someone needs to… | Put first | Pattern | Try to break it |
|---|---|---|---|
| Decide whether a service fits | Outcome, audience, evidence | One credible example leading to a clear next step | Read the first screen without the brand name |
| Compare plans | Total at the same usage level | Aligned feature rows with billing period and exclusions | Change quantity and interval together |
| Find a product | Search, category, availability | Facets with result counts and removable filters | Follow a detail link and return to the same scroll position |
| Choose a variant | Price, stock, selected attributes | Labelled options and updated media | Open a stale link to an unavailable combination |
| Pay once | Amount, currency, recipient | Review, explicit confirmation, pending receipt | Lose the response and reload |
| Clear a queue | Priority, age, owner | Dense table, saved filters, keyboard actions | Select across pages, then lose access to one row |
| Diagnose a change | Baseline, time window, freshness | Trend plus drill-down to contributing records | Remove a day of data and compare time zones |
| Enter a long record | Progress and saved state | Grouped form, durable draft, error summary | Expire the session halfway through |
| Change permissions | Subject, resource and resulting access | Before/after preview with explicit scope | Attempt to remove the final administrator |
| Edit a shared object | Current version and collaborator changes | Conflict view preserving both edits | Save concurrently from two tabs |
| Learn a procedure | Prerequisites and expected result | Runnable steps, anchors, recovery instructions | Start on a clean account with minimal permissions |
| Get an AI suggestion | Evidence, uncertainty and proposed effect | Reviewable draft with sources and separate execution | Supply contradictory evidence or revoke a source |
| Work in the field | Last sync and pending actions | Local draft, clear sync status, conflict resolution | Kill the app offline, then switch account |
| Use a command line | Inputs, side effects and exit status | Stable machine output, diagnostics on stderr | Pipe output, interrupt midway, repeat safely |

## Worked example · one order, three screens

A shopper needs the final total and a safe way to resume. Keep the summary visible near
confirmation. A warehouse picker needs SKU, bin, quantity and a large scan target.
A finance operator needs the provider reference, amount history and exportable exceptions.
They share an order identifier and state model. Giving all three the same dashboard
hides the most important decision for each role.

## Before choosing components

Sketch the first visit, normal return, slow response, empty result, denied access and
partial failure. For each state write the next useful action. Decide what survives
navigation, reload and account switching. Preserve a meaningful reading order at narrow
widths. Use motion only when it communicates a change and offer reduced motion.

Continue with [interaction details](ux-patterns.md), [tokens](design-system.md),
[React layers](ui-library-ecosystem.md), [accessible verification](../frontend/accessibility.md)
or [mobile sync](../mobile/offline.md).
