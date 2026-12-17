# API versioning — put `/v1` in the path from the first endpoint

**Project default.** Use this convention for a new HTTP API you control.
Honor established compatibility contracts, standards-defined endpoints and
provider callback paths. A compatible additive change may need no new version.

Version the API from day one, in the URL path (`/api/v1/…`), even when there is only one
consumer and no plan for a v2. The cost is one path segment now; the cost of adding it later
can be a client migration unless you preserve a compatible alias.

## Why path versioning, and why now

An API gets consumers you do not deploy — a separate SPA, a partner integration, a second
app, a webhook receiver. The moment one exists, you cannot change the wire shape on your own
schedule without breaking it. Versioning is what buys back that freedom: v2 can change shape
while v1 keeps serving the old contract, and each consumer moves when it is ready.

Doing it from the first endpoint matters because the alternative is what unversioned APIs
actually produce — a second file called `apiv2.php`, or a pile of `?legacy=true` flags, or a
breaking change shipped on a Friday. Retrofitting can preserve the old route as an alias while clients migrate. Test both paths.

**Path over header in this project.** Media-type negotiation via `Accept: application/vnd.app.v2+json` was harder to read in a log, harder to cache (varying on a header is a footgun),
harder to curl, and harder for a consumer to pin. `/api/v1/thing` is legible everywhere and
routes with a single mount.

## The rules that make it hold

- **`/api/v1/*` is the contract.** Version the wire shape, not the internals. Keep the
  request/response schemas in one place (`v1/schemas/`), so a future v2 changes shape while
  compatible service and data layers can stay shared.
- **A few endpoints stay unversioned on purpose:** `/api/health`, `/api/version`. They carry
  operational metadata. Decide which fields may be public.
- **Standards dictate their own paths.** OIDC discovery uses `/.well-known/openid-configuration`.
  [OAuth authorization server metadata](https://datatracker.ietf.org/doc/html/rfc8414#section-3)
  defaults to `/.well-known/oauth-authorization-server`. For issuer `https://example.com/tenant`,
  [OIDC discovery](https://openid.net/specs/openid-connect-discovery-1_0.html#ProviderConfig)
  uses `/tenant/.well-known/openid-configuration`. RFC 8414 defaults to
  `/.well-known/oauth-authorization-server/tenant`. Test both path conventions.
- **Every response carries the version** (`X-API-Version: v1`), so a confused client is one
  header away from the answer.
- **Retirement is announced, not sprung.** Publish migration steps and a real notice window.
  [Deprecation](https://www.rfc-editor.org/rfc/rfc9745.html) uses a structured date
  such as `@1688169599`. [Sunset](https://www.rfc-editor.org/rfc/rfc8594.html)
  uses an HTTP date for expected unavailability. Sunset cannot precede deprecation.
- **Your own frontend pins to v1 like any other client.** No private back-channel. That is
  what keeps "API-first" honest instead of aspirational.

## Free documentation falls out of it

Use a generator compatible with your validation library and register the routes.
Serve approved documentation at an intentional location such as `/api/v1/docs`.
Document authorization, examples and error semantics, review the generated OpenAPI
diff, and test a generated client against the real contract.

## The trap

The version is not a place to dump breaking changes whenever you feel like it. Bumping to v2
is a commitment to run two surfaces in parallel until every consumer has moved. Keep v1
stable, add to it additively (new optional fields, new endpoints), and only mint v2 when the
shape genuinely cannot evolve in place. A version you break casually is not a version.
