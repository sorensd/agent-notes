# Closed sign-in with one-time codes: no passwords, no self-created accounts

**Scope.** Two deployments used closed membership after trying open sign-up. One
used code-only access across console, portal and desktop. The other separated staff
password plus authenticator from customer email codes. The title describes the
code-only profile. Do not combine these credential policies. Choose by audience,
assurance requirement, enrolment and recovery risk.

## The rules

1. **Choose the factor explicitly.** The code-only profile used a six-box email code
   and a fresh code for sensitive actions. Repeating the same factor adds freshness,
   not independence. For privileged staff prefer phishing-resistant authentication
   such as appropriately configured WebAuthn. Require equally protected recovery.
   [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) excludes email
   as an out-of-band authenticator. Do not claim that assurance for email sign-in.
2. **Sign-in never creates an account.** A row for a person exists only because an
   administrator created it: a staff-role grant, a membership add, or the bootstrap admin
   seeded from configuration. An email that has no row gets the *same* response and the
   same screen as one that does, without creating an account or sending it a code. Bounded security counters may still apply.
3. **Membership is granted, not invited.** An authorised admin adds a person by email; the
   row and the active membership exist immediately and the person can sign in. This deployment skipped invitation tokens, pending states and expiry jobs. Verify
   ownership before access. Require acceptance or extra identity proof where policy demands it.
4. **Machine credentials are not human passwords.** Random per-device account passwords a
   service rotates, bearer tokens for agents, enrollment codes: these stay. Scope, expire and revoke them separately.

## Staff and customers are two identity systems, not two roles

The single most expensive design mistake in this area: one auth library instance, one
`user` table, one session cookie, one `/api/auth/*` prefix, with staff and customers told
apart by a role column and route allowlists. A role check alone did not enforce the audience boundary.

**Deployment pattern.** Separate tables (`staff_*` and `customer_*`), separate
sessions with different cookie names and secrets, separate endpoint prefixes
(`/api/ops/auth/*` vs `/api/auth/*`), sign-in pages and plugin sets. In this profile
the staff instance excludes email code sign-in, the customer instance excludes
password sign-in. Two configured instances of one library worked here. A shared
identity provider can also work with explicit issuer, audience and policy checks.

Why it matters:

- **Isolation.** Each protected operation must verify the intended identity domain,
  live session, membership, tenant, target object and action. Test wrong-audience
  tokens and cookies, concurrent portal and staff sessions, and revoked membership.
- **Different controls.** This staff surface used password plus authenticator,
  throttling and a scoped WAF rule. Customers used codes, anti-enumeration and
  a challenge under abuse. A hidden path and `noindex` provide no authorization.
- **Different lifecycles.** Staff are a handful of rows created by administrators; customers
  are many rows created by tenant admins. Separate tables reduce accidental mixing. Enforce the boundary in database
  privileges, views, functions, export jobs and application authorization. Test
  the same email as both audiences and a member revoked after a job was queued.
- **A discreet staff surface.** The staff console lives under a base path that customer
  pages never link to, with `X-Robots-Tag: noindex`, unknown paths under it indistinguishable
  from any other 404, and the path configurable so it can be a long random slug.

Our retrofit affected migrations and fixtures. Decide the audience boundary before schema design.

## Why closed beats open

Open registration creates a row for a new verified identity. Some implementations
create provisional rows even before verification. For a closed service, check for:

- **Rows that grow for no reason.** Provisional identities can accumulate from typos and probes if registration precedes verification.
- **Mail you send for strangers.** An unauthenticated caller makes your sender emit codes to
  arbitrary addresses, on your domain reputation.
- **A second audience in your UI.** Signed-in people with no role need a "you have no
  access" surface that would not otherwise exist.

Return the same status, body and screen for known and unknown addresses. Compare
timing distributions, rate-limit responses and verify failures as well as happy paths.

## What it takes to do it right

- **Test the library contract.** [Better Auth email OTP](https://www.better-auth.com/docs/plugins/email-otp)
  allows automatic registration by default. Enable `disableSignUp` for this profile.
  Verify the installed version across send, verify, sign-in and linked providers.
  Normalize errors and timing. A quick early return for unknown email can leak membership.
- **Bootstrap deliberately.** Pre-create the initial admin through an authorized,
  audited provisioning step. The first-request conditional insert used here needs a
  durable completion marker to prevent restoring removed access. Test double startup.
- **Limit the exposed auth routes.** Inventory enabled plugins and methods. Preserve
  required callbacks, recovery and revocation. Test blocked registration, credential
  update, alternate code checks and reset paths by calling them directly.
- **Key the send cap on the requester, not only the target.** A per-email cap of "N codes
  per window" lets any anonymous caller lock any account, including the only administrator,
  whose address may be public. A cap on (email, client address) alone also misses distributed
  attacks. Combine requester, recipient and service budgets with a recovery path.
  This implementation returned the same 200 while a valid code existed without
  sending another. Test lost delivery and legitimate resend. Bind codes to purpose
  and identity, limit verification attempts across resends, expire promptly and
  consume atomically. Confirm two simultaneous redemptions produce one success.
- **Bound anonymous writes.** Recording "unknown email attempted" in an audit log is useful
  until an attacker writes a million rows into a table you can never prune. Rate-limit the
  record per client, or fold it into the per-client limiter.
- **Audit access changes and authentication events.** Record actor, scope and safe
  permission deltas for grants, memberships and bootstrap. Record sign-in and
  recovery outcomes with bounded retention. Exclude codes, secrets and session IDs.

## The code screen (unchanged from the UX note)

The original interaction used six boxes, submission on the sixth digit, distributed paste, `autocomplete="one-time-code"`,
a visible 30-second resend timer, an off-screen honeypot checked server-side. Adapt for accessibility and autofill per
[design/ux-patterns.md](../design/ux-patterns.md) "One-time codes".

## Where it sits with roles

Provisioning can assign standing in the same operation as account creation. See
[roles-vs-capabilities.md](roles-vs-capabilities.md). A valid login may later be
without active membership. Deny that access and provide a recovery path.
