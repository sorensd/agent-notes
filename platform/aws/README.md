# AWS

[Platforms](../README.md) · [Official skills and setup](https://github.com/aws/agent-toolkit-for-aws/blob/main/skills/README.md) · [Review before installing](../README.md#read-before-installing)

## Accounts, infrastructure and services

Start with the core identity, observability or database sections. Consult specialized
skills for the actual service. Verify account, role, region and resource owner.

For a queue consumer compare visibility timeout, processing deadline and replay path.
Test partial batch failure and prove successful items cannot produce duplicate effects.
For infrastructure inspect the change plan for replacements, public access and retention.

Estimate idle cost, requests, storage, transfers and logs separately. Assign a cleanup
owner before provisioning. See [jobs](../../backend/services.md) and [recovery](../../infrastructure/recovery.md).
