# A release you can identify and reverse

**Supplement** · Follow [delivery rules](../process/delivery-rules.md) and
[efficient execution](../process/efficient-execution.md). Keep the approved publisher,
all activation checks and the separate guarded cleanup path.

## Choose the operational boundary

| Target | Who owns what | Rehearse before promotion |
|---|---|---|
| Static host | Team owns artifact, headers, routes and cache behaviour | Deep link, missing file, stale HTML and old assets |
| Managed runtime | Team owns application, bindings and dependency limits | Cold start, timeout, missing binding, old client |
| Linux VPS | Team owns patches, service identity, proxy, disk and backups | Restart, certificate renewal, disk pressure and restoration |
| Container service | Team owns image, configuration, probes and shutdown | Replace an instance with requests in flight |
| Mobile distribution | Multiple installed versions can coexist | Older binary with current API, interrupted update |

## Example · Linux service behind a reverse proxy

Keep the application on the intended private listener. Configure the public hostname,
TLS and forwarded headers at the trusted proxy. Ignore untrusted forwarding input.
Run under a dedicated service identity with narrowly writable paths. Keep persistent
data outside each release directory. Record supervised startup, log retention, disk
alerts, patch owner and certificate renewal checks.

Probe the process directly, then the public route. If local requests work and public
requests fail, compare host routing, forwarded scheme, body limits, timeouts and logs
using one request identifier. Include a graceful restart and an interrupted upload.

## Why the exact tree matters

A [second release](../platform/fast-data-hydration.md#a-second-deployment-can-silently-undo-a-verified-speed-fix)
took checkout from about 0.6 seconds back to 6.5 seconds. Both fixes were in Git.
The publisher used a stale branch. Keep the original ancestry guard and verify the
integrated runtime. Exercise the guard with current, stale and integrated fixtures.

## A healthy release cannot read its own rollback data

**Constructed fixture.** Version 1 accepts job states `queued` and `done`.
Version 2 adds `paused`. Deploy v2 in isolation, pause one job and roll back
only the application. A v1 health check passes while its strict reader rejects
the entire queue on the first unknown state.

Deploy a compatible reader before enabling the new writer. Keep paused jobs
out of the runnable set, including on older workers. With one queued and one
paused job, start the intended rollback artifact against the upgraded data.
Require it to process only the queued job and preserve the paused row. Block
writer activation if any supported rollback target fails.

## CI and artifacts

1. Separate untrusted change checks from credentialed publishing. Review workflow
   changes and third-party actions. Limit tokens to the job that needs them.
   In [GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)
   pin reviewed actions to full commit SHAs and keep untrusted event text out of shell source.
2. Build from recorded source, dependencies and configuration. For containers separate
   build tools from runtime files, exclude private inputs and inspect the final image.
   Use [multi-stage builds](https://docs.docker.com/build/building/best-practices/)
   and [secret mounts](https://docs.docker.com/build/building/secrets/) for required
   build credentials. Check generated layers, caches and logs for accidental copies.
3. Record the source revision, configuration identity, artifact digest, migration
   state, check results, approver where required and previous known-good artifact.
4. Promote verified bytes through the project's release path. Check the running
   revision, user journey, denied path, previous client and dependency health.
5. Define stop conditions and who decides. If errors rise, distinguish code rollback,
   traffic shift, data repair and external compensation. Practise each required action.

For mixed client versions see [customer continuity](../platform/customer-safe-deployments.md).
For data loss see [recovery](recovery.md).
