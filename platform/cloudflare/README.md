# Cloudflare

[Platforms](../README.md) · [Official skills and setup](https://github.com/cloudflare/skills) · [Review before installing](../README.md#read-before-installing)

## Workers, D1, R2 and edge routing

| Task | Official skill | Field notes |
|---|---|---|
| Select a service | [cloudflare](https://github.com/cloudflare/skills/blob/main/skills/cloudflare/SKILL.md) | [Service boundaries](../../backend/services.md) |
| Review production code | [workers-best-practices](https://github.com/cloudflare/skills/blob/main/skills/workers-best-practices/SKILL.md) | [Worker traps](../cloudflare-workers.md) |
| Evaluate a new CLI project | [cf-cli](https://github.com/cloudflare/skills/blob/main/skills/cf-cli/SKILL.md) | Verify project support before changing tools |
| Maintain a Wrangler project | [wrangler](https://github.com/cloudflare/skills/blob/main/skills/wrangler/SKILL.md) | [Release continuity](../customer-safe-deployments.md) |

For per-object coordination inspect `durable-objects`. Keep the project's CLI unless
a migration is in scope. Compare [environment settings](https://developers.cloudflare.com/workers/wrangler/environments/) with generated deploy
configuration and map each binding to the intended resource without exposing secrets.

- **Slow screen** · Separate document latency, first useful interaction, request fan-out
  and database round trips. Compare cold and warm paths. See [hydration](../fast-data-hydration.md).
- **Stale data** · Trace the writer, cache key, invalidation and consistency requirement.
  Check two tenants and a read immediately after a write.
- **Old tab** · Trigger an earlier client's lazy asset after promotion. Check form state,
  cookies, edge routing and a genuine missing asset in an authorized environment.

- **D1 read spike** · [Find repeated scans and restart one source safely](../cloudflare-workers.md#d1-rows-read-rise-while-query-volume-falls).
- **Full-page 500** · [Count binds in the tag query](../cloudflare-workers.md#full-pages-fail-with-http-500-while-small-searches-work).
  Test 200 IDs, a fixed type, an unrelated type and an untagged row.
- **Disconnect throws** · [Separate ordinary events from hibernation](../cloudflare-workers.md#hibernation-api-do-not-echo-a-received-close-code-1005-back-to-the-socket).
  Exercise a missing status, an explicit code and abrupt transport loss.
