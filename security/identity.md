# Identity, membership and authorization

**Companion to the existing rules** · Read [closed sign-in](../engineering/closed-sign-in-otp.md)
for every sign-in change and [roles and capabilities](../engineering/roles-vs-capabilities.md)
for permissions. Preserve the staff/customer split, credential policies and closed
membership rules of the selected profile. Use audience-specific factors. Email codes cannot satisfy every assurance requirement. The following checks supplement those decisions.

## Four decisions behind a single button

| Decision | Question | Evidence |
|---|---|---|
| Authentication | Which identity system authenticated this session? | Appropriate issuer, audience, session state and factor |
| Membership | Does that identity still belong here? | Current organisation and active standing |
| Capability | May this member perform this action? | Server-side permission for this action and resource |
| State | Is the operation still valid? | Current version, workflow status and constraints at write time |

For a delegated action record both the real operator and effective subject. Restrict
duration, scope and exit behaviour. Use [cross-host impersonation](../engineering/cross-host-impersonation.md)
when the session crosses origins.

## A valid session picks up the wrong membership

**Constructed fixture.** User 7 can approve in A and only read in B. Open
invoice 41 in A, then switch to B in another tab. Both organisations have an
invoice numbered 41. The old page submits only the number. An implementation
that finds *any* approver membership for user 7 and looks up invoice 41 in the
current organisation can approve B's invoice. Every lookup returns a valid row.

Bind the original organisation and immutable invoice ID to the command. Reject
a stale organisation in this single-active-organisation model. Check permission
for the same actor and organisation as the target at write time. Verify both
invoices remain pending, with zero approval events in the outbox. A fresh
approval in A should still succeed.

## Worked test · approving an invoice

Build fixtures with two organisations, a member of both, a removed approver, a
read-only viewer and a staff operator. Give both organisations an invoice with the
same display number. Check the underlying ID, organisation and status on every path.

- A viewer can read an allowed invoice. Approval fails without a change or queued effect.
- A member switches organisations with a detail page open. A stale action cannot apply
  to the new organisation. Search, export, counts and cached previews respect scope.
- Remove approval rights after page load. Recheck the command and delayed execution
  under the intended authority. Document any separately authorized service action.
- Submit two valid approvals concurrently. One state transition and one durable effect
  survive. An audit record explains who acted, under which authority and when.
- Confirm that staff routes reject customer credentials even for a matching email.
  Test session expiry, recovery and logout across every relevant host.

For projects with a different explicitly approved identity model, document its enrolment,
recovery, revocation and separation guarantees before adapting these tests.
Reference [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).
