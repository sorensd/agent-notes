# What the failures have in common

**Reading guide** · Each observation links to the original investigation. The last
column suggests a test for another system. The original rules still apply in full.

| Observation from the field | General principle | A test to take elsewhere |
|---|---|---|
| [A faster encoder still left an unnecessary media service](../engineering/ffmpeg-backfill.md#we-made-the-wrong-system-faster) | Check whether the whole subsystem needs to exist before tuning a component | Compare on-demand and precomputed output for the same private file, including cold start, transfer, storage and retry cost |
| [A fast shell concealed a five-second checkout](../platform/fast-data-hydration.md#a-fast-shell-can-still-hide-a-five-second-checkout) | Time the user's next successful action | Start with a cold session and measure until the correct choices are usable |
| [A full page failed while a small search worked](../platform/cloudflare-workers.md#full-pages-fail-with-http-500-while-small-searches-work) | Count the complete generated request, including secondary work | Fill the largest page, include related records at both ends and inspect the generated parameters |
| [Autofill marked untouched forms dirty](../design/ux-patterns.md#unsaved-changes-tracking-and-the-autofill-problem) | An input event alone cannot establish intent | Load saved values, autofill, edit one focused field and save. Check the dirty indicator after each step |
| [Several files shared one thumbnail identity](../platform/fast-data-hydration.md#several-artwork-files-in-one-revision-must-not-share-one-thumbnail-key) | A cache key must distinguish every output that can differ | Request two sibling files in both orders, warm and cold, and compare returned bytes |
| [A later deployment undid a measured improvement](../platform/fast-data-hydration.md#a-second-deployment-can-silently-undo-a-verified-speed-fix) | Evidence belongs to the exact revision tested | Verify the deployed build stamp and repeat the same journey after promotion |
| [An open checkout survived a deployment without a migration](../platform/customer-safe-deployments.md) | Preserve the limits of a successful test | Test populated upgrades and interrupted provider callbacks independently of tab continuity |

## Example · a report is “too slow”

The next question is when the delay starts and ends. A status endpoint can return
quickly while the job waits ten minutes. Record submission, durable acceptance,
first worker claim, last byte written and first successful download for the same job.
Change one variable at a time. If waiting dominates, optimizing the serializer cannot
recover that time. If nobody needs the generated file, revisit the requirement first.

Read the [coding rules](../engineering/coding-agent-instructions.md),
[delivery rules](../process/delivery-rules.md) and [execution rules](../process/efficient-execution.md)
for how to act on the evidence.
