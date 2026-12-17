# Cross-host impersonation without a shared cookie

The problem: a staff console (`oms.example.com`) and a customer/vendor portal
(`vendor.example.com`) use distinct origins and host-only session cookies. Browser storage
and same-origin reads are separated, but sibling hosts can be same-site. Parent-domain
cookies and cross-origin requests still matter. Keep the console isolated when
an administrator needs to preview the portal as a specific user.

## What not to do

- **Don't enable cross-subdomain cookies** just for this. It permanently couples the two
  hosts you separated on purpose.
- **Don't put the session (or a session-minting token) in a URL.** A token in a URL is a
  copyable bearer credential: paste `vendor.example.com/impersonate#token=…` into any
  browser, even incognito, and you are signed in as that user. Fragments keep it off the
  server and out of Referer, but not out of history, the clipboard, or a shoulder.
- **Do not grant global administration to enable preview.** Check provider support
  first. [Better Auth's admin plugin](https://www.better-auth.com/docs/plugins/admin)
  distinguishes impersonation permissions. Verify scope, tenant, audit and revocation
  on your installed version. An in-app impersonation endpoint does not automatically
  implement a cross-origin handoff.

## The pattern that works

Prefer a supported delegation flow. The field implementation used a short-lived
grant passed by form POST. Review it as a security protocol before reuse.

1. **Open an inert console interstitial.** A real link to a console page with a
   non-secret vendor ID avoided scripted popup failures. Use `rel="noopener"`.
   GET must never mint a grant or submit one automatically. Confirm the target
   and purpose in the console. Protect the action against CSRF and framing.
2. **Mint once on deliberate POST.** Check the live administrator, dedicated
   `users.impersonate` permission, target eligibility and tenant. Require appropriate
   step-up. Bind the grant to issuer, session, tenant, target, exact portal audience
   and intended browser transaction. Use supported protocol state or proof of
   possession for this binding. A bearer alone allows an unauthorized first use.
   The original two-minute grant stored only a SHA-256 digest of a high-entropy
   random token. Keep secrets out of URLs, traces and form-body recording. Use
   TLS, `Cache-Control: no-store` and a restricted form destination.
3. **Redeem on the portal.** The old two-window `postMessage` exchange gave way
   to a same-tab form POST from console to portal. Check the exact trusted origin,
   protected transaction state and destination. Reauthorize the issuer, session
   and target at redemption. Atomically consume the matching digest with all
   bindings, expiry and unused state checked in the write. Require exactly one
   success. Fail closed on uncertainty. Use the library's supported session and
   cookie APIs. Preserve both actor and subject, restrict permitted operations,
   recheck revocation, and bound duration. Do not overwrite a portal session
   silently. Host-only cookies still affect sibling tabs in the same cookie jar.
4. **Show it and get out.** Keep a persistent “Previewing as X — Exit” banner.
   Revoke server-side on exit before closing the tab. Audit issuance, redemption,
   actions and exit with actor, target and outcome. Closing a tab alone is no
   revocation. Test expired and revoked grants, simultaneous redemption, a
   different browser, cross-tenant attempts and a second existing portal tab.

## Why each piece earns its place

- **Hash-only storage + single-use + short TTL** reduce exposure and replay risk.
  They cannot prevent theft of the original bearer before redemption.
- **Form POST** reduces accidental URL disclosure. Scripts and request logging
  can still capture a credential. Review [session controls](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
  and [cookie scope](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie).
- **Library primitives, not hand-rolled cookies** keep you clear of inventing auth crypto —
  the one thing never worth writing yourself.
- **Your permission + audit, not the library's admin role** keeps the authority where the
  rest of your authorization already lives.

Reassess each boundary separately. Native app browser handoff and delegated
support access have different callers, redirect controls and consent requirements.
