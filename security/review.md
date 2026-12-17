# Security review of a change

**Pattern guide** · For each changed path, trace one sensitive value and one privileged
action. Include preview environments, build jobs, support tools and asynchronous work.

| Boundary | Review question | Evidence to collect |
|---|---|---|
| Browser → service | Who chooses tenant, object and allowed fields? | Deny protected reads, writes, jobs and provider actions. Verify any permitted security counters and redacted denial audits separately |
| Upload → processor | What limits type, size, expansion and execution? | Isolated rejected fixture, private storage and expiring access |
| Service → provider | Where can data leave and what credentials travel? | Restricted destination, scoped identity and timeout handling |
| Dependency → build | What runs during installation and who controls updates? | Reviewed lockfile diff, provenance and isolated build privileges |
| Logs → support | Can a trace reveal secrets or another tenant? | Redacted sample under the support role |
| Model → tool | Who authorizes the final effect? | Independent policy check and bounded arguments |

## Review sequence

1. Write the protected property in business language. Example — only the owning
   organisation can download a report while access remains active.
2. Map alternate paths. Include generated URLs, exports, search, retries, caches,
   jobs and deleted records. Mark where access is checked and where copies persist.
3. Use synthetic fixtures in an authorized environment. Capture expected allow and
   deny results including changes to storage, audit records and downstream effects.
4. Assign unresolved risks an owner, severity, containment, verification step and
   deadline. Preserve required independent review and release gates.

## The success log is clean but the retry trace leaks

**Constructed fixture.** Give a fake dependency client the harmless marker
`TEST_ONLY_41` as a credential. Make it throw an error whose nested request
metadata contains that marker. The normal request logger removes credentials,
but exporting the whole exception can copy the request into a trace.

Allowlist safe error fields at the reporting boundary. Capture the final
serialized log, trace and failed-job record in memory after retry exhaustion.
Require the marker to be absent from all three. Also require the correlation ID
and safe error class in the trace so disabling reporting cannot pass this test.

## When a secret appears in output

Limit further exposure. Identify the credential owner, privileges, consumers and
exposure window without copying the secret. Follow the incident process to revoke
or rotate, update consumers, verify old access is unusable and inspect authorized
audit records. Preserve evidence safely. Removing the visible string alone leaves
the credential usable. Practise rotation with disposable credentials.

See [OWASP secrets management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html), [identity](identity.md) and
[incident response](../infrastructure/recovery.md).
