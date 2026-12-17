# Supabase

[Platforms](../README.md) · [Official skills and setup](https://github.com/supabase/agent-skills) · [Review before installing](../README.md#read-before-installing)

## PostgreSQL, policies and migrations

Inspect `supabase` for integration work and `supabase-postgres-best-practices` for
query and schema decisions. Separate ordinary client calls from privileged server work.

Test select, insert, update and deletion as anonymous, member, removed member and
unrelated tenant. Try changing ownership on update. Include functions and storage
exposing the same data. A privileged query tells little about ordinary access.

Rebuild from migrations and upgrade populated fixtures. Compare policy behaviour
and query plans under the intended role. See [SQL](../../databases/transactions.md).
