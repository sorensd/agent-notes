# UX patterns that earned their place

Interaction patterns from building an operations product. Each one exists because the
obvious alternative was tried and was worse.

Companion to [design-system.md](design-system.md), which covers the visual layer. This one
is about behaviour.

---

## Inherit proven interaction, replace the visuals

When replacing an old system, the interaction design is usually the part that took months
of real use to get right. **The look is what is dated; the flow is what is earned.**

Separate the two explicitly and say which you are keeping. On this project the old sign-in
screen's *behaviour* — two channels, self-submitting code, resend timer, honeypot, live
formatting, two languages — was carried over untouched, while the *appearance* was rebuilt
from scratch.

Getting this backwards is the common failure: teams keep the old look out of caution and
redesign the flow out of boredom, which is precisely inverted.

## One-time codes

The details that make the difference between "fine" and "invisible":

- **Six visible positions** worked in this deployment. A single labelled text field
  with `inputmode="numeric"` for digits and `autocomplete="one-time-code"` can also
  present six slots. Preserve leading zeros. Test full-code paste, correction,
  keyboard, screen readers and password managers. Allow explicit submission.
  Announce any automatic submission before entry and prevent double submission.
- **Autofill.** Where supported, [WebOTP](https://developer.mozilla.org/en-US/docs/Web/API/WebOTP_API)
  uses an origin-bound SMS ending in `@host #code` for a top-level site. Check
  secure context, user consent and iframe requirements. Keep manual entry available.
- **Resend.** The visible 30-second timer was a UX choice. Enforce send and
  verification limits server-side. See [closed sign-in](../engineering/closed-sign-in-otp.md).
- **Honeypot.** The original off-screen field used `tabIndex={-1}` and
  `autocomplete="new-password"`, with a server-side check because bots can post
  directly. Password managers can populate it and bots can omit it. Avoid misleading
  autofill hints, keep it out of the accessibility tree and treat it only as an
  abuse signal. Never log a potentially autofilled value.

If you remove a channel, **remove the endpoint, not the tab.** A hidden method still
may accept requests and incur costs. Test the disabled endpoint directly.

## Single-use links in email are not private

The one that catches everybody, in two forms: a magic sign-in link that is already spent
when the person clicks it, and an unsubscribe link that unsubscribes people who never
clicked.

**Cause.** Email clients, gateways and crawlers may visit links before a person
does. The incident implicated previews and security scans. Do not assume every
Gmail or Outlook Safe Links configuration fetches every URL.

**Keep GET inert.** Show a landing page. Use a protected exchange with a short-lived,
purpose-bound, single-use credential and appropriate user confirmation. Require
explicit intent for destructive actions. For mailbox-provider one-click unsubscribe,
implement the separate [RFC 8058 POST protocol](https://www.rfc-editor.org/rfc/rfc8058.html).

**Limit token exposure.** A fragment such as `/invite#token=…` stays out of the
initial HTTP request. The original page read it then used `history.replaceState`.
Page scripts, extensions, the email system and anyone copying the link may still
see it. Keep third-party scripts off the exchange page. Never log tokens or
automatically redeem on load. Prefer a supported protocol with transaction binding.

**A bot challenge is not consent.** The original sign-in tried an invisible
challenge to avoid a second click. A full browser can execute scripts and a stolen
unused token can grant access. Test preview GETs, scripted visits, expiry, replay,
login CSRF and two simultaneous POSTs. See [OWASP token guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Bot challenges

- **Render lazily.** A challenge widget held on an idle tab is a challenge that can expire,
  or encounter shared browser state. Render it once the person has actually entered something.
- **Treat every token as spent** after use, success or failure, and reset the widget.
- **Refresh well inside the token's lifetime**, and re-check on `visibilitychange` —
  backgrounded tabs do not reliably run timers.
- **Verify the intended site.** Separate widgets per hostname can simplify isolation
  and diagnostics. [Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
  is mandatory. Check expected hostname and action, handle timeout or duplicate
  results and test after tab suspension. Do not infer a cross-tab collision from a 403.

## Nothing is written until Save

This rule covers the published business record. Drafts have a separate lifecycle.

The pattern that caused the most rework to get right, and the most obvious in hindsight.

**Bad:** "New product" immediately inserts a placeholder row and opens it for editing.
Abandoned forms leave junk records forever, and an id is burned before anyone decided the
thing should exist.

**Good:** "New product" opens a form at `/products/new`. The published record and its id are both
produced by the save, which then lands on the created record.

The obvious objection — *what if they lose their work?* — is answered separately, and
better:

- **IndexedDB** can cache an authorized draft offline. [Storage can be evicted](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
  Handle failures and scope local data by user and tenant. Clear it on account changes.
- **A server draft** can sync after a debounce across laptop and tablet. Keep drafts
  separate from published records, enforce access and retention, and audit according
  to sensitivity without logging draft contents. Client-supplied last-write-wins
  revisions lose edits. Use a server version and atomic conditional write, e.g.
  [If-Match with a strong ETag](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/If-Match).
  On conflict keep the losing edit and offer reload, merge or an authorized overwrite.
- Distinguish pending, locally saved, server-synced and failed states. Acknowledge only
  the matching revision. A stale response must never clear more recent edits.

## Unsaved-changes tracking, and the autofill problem

The “unsaved changes” bar appeared as soon as a password manager touched a form.
A delay after hydration, a focus check and excluding the bar's own controls helped
that case. Delays can swallow a fast edit and focus can move before a change fires.
[Assigning a value in script does not itself fire native input](https://developer.mozilla.org/en-US/docs/Web/API/Element/input_event).
Browser autofill and framework events vary.

1. Record a hydrated baseline and a distinct editable draft. Tag application writes
   explicitly. Keep early edits when late data arrives or disable editing until ready.
2. Compare meaningful normalized fields against the baseline. Define per-field
   autofill behavior. Exclude save controls from the comparison. Reconcile actual
   values before submitting, including browser-provided values.
3. Test early typing, paste, assistive input, autofill, edit then revert, delayed
   responses, save failure and conflicting tabs. Save must never re-dirty the form.

## Confirmations

A [native confirmation](https://developer.mozilla.org/en-US/docs/Web/API/Window/confirm)
accepts translated, record-specific text. The browser controls the buttons and
presentation and can suppress the dialog. Use the shared accessible dialog for
specific action labels and consequences. Verify keyboard cancellation and focus return.

A good confirmation:

- separates **what this is** from **what else it affects**
- names the specific record
- for genuinely destructive actions, asks you to **type the record's name** — not security,
  since they already have permission, but a moment to notice which record is selected
- keeps the dialog open on failure and shows the reason, rather than closing and leaving a
  toast

## Overlays and stacking contexts

A modal appeared behind page content. A sticky sidebar or opacity below one can
create a stacking context without changing a fixed child's containing block.
[Transforms and some other properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Containing_block)
can also change that block. Inspect both. Increasing a child's `z-index` cannot
escape its ancestor's stacking context. Fix the relevant ancestor, use a portal
to an appropriate overlay root, or use a modal dialog in the browser top layer.
Test keyboard focus, clipping, scrolling and return focus.

## Routes, not tab state

Every screen should be a real route. Refresh, back/forward, deep links and bookmarks all
work, and the URL always says where you are.

The same applies to tabs within a screen: put the active tab in the query string. It costs
one line and means a link can point at the Staff tab rather than at the page containing it.

Test `/products/new` against `/products/:id`. Declare the static route first in
first-match routers. [React Router v6 ranks specific matches](https://reactrouter.com/6.30.1/start/overview#ranked-route-matching).

## Tables for operations

- **Coloured pills** for status, assignment and dates. Down a long table, a late order and
  a delivered one should be easy to scan. Keep an explicit label independent of colour.
- **Bulk actions** on selection. Assigning thirty rows one at a time is not a workflow.
- **Filters that answer real questions** — "needs a vendor", "in production" — not just a
  field-by-field filter builder.
- **Collapsible parent/child navigation**, so clicking a section opens its children rather
  than navigating away from them.
- Counts and money **right-aligned and tabular**, so columns of digits line up.

## Loading and failure

**Never replace the whole page with a spinner or an error.** Render the chrome — title,
filters, range picker — unconditionally, and degrade the panels. A slow query should look
slow, not look like an outage.

Use skeletons shaped like the real layout so nothing jumps when data lands.

Surface a failed region's error *in that region*, with what still works stated plainly.

## Honest empty states

Never invent metrics to fill a screen. An empty state should say what will appear there and
how to make it appear.

The same rule applies to a thin feature: showing a company name and an honest "nothing here
yet" beats fabricated figures, and it is the difference between a product people trust and
one they check twice.

## Telling people the app changed

- A **build tag** in the chrome with a safe reload offer on change. Prefer an existing
  release event or a check on navigation. Preserve unsaved work and active calls.
- **Release notes behind it**, written for the audience that reads them. Each change its own
  bullet, not a paragraph — a wall of text is a wall nobody reads.
- The original visible-tab timer only fits projects allowing polling. Suspend it on hidden tabs.

## Density

Operational density, not marketing density. 32px controls, tight but not cramped rows,
generous hit targets on anything destructive.

Reference points worth studying: Linear, the Stripe dashboard, GitHub settings.

## Two audiences, two front doors

When a product serves both internal staff and external partners, give them **different
hosts and visibly different screens**. An outside company should never be unsure which
system they are in.

Share the *logic* — the sign-in form, the components, the tokens — so the hard-won
behaviour cannot fork. Vary the composition, the wording and the chrome.

And enforce the boundary on the server. Refusing in the UI is not refusing.

## Saving: form edits hold, row actions apply

One rule, written down so no page invents auto-save again: **editing a record's fields =
Save / Discard with an "Unsaved changes" bar and a leave-page guard; a discrete state action
on a row (a status select, enable/disable, set primary, assign a role) = immediate, audited,
confirmed if destructive.** An order's header and every line are one form with one Save.
Silent per-field commits on blur look like a feature and read as an inconsistency the moment
a second page does it differently.

## Selection: the bar lives in the table header

When rows are selected, the column-header row is *replaced* by the selection bar — `N
selected · summary · the list's real actions · Export selected · Ask assistant · ×` — on
every list, with one shared component. A floating bar at the bottom of the viewport was
rejected outright ("I want selection like this everywhere"). Coexists with sortable headers:
headers when nothing is selected, the bar when something is.

## Import and export: two buttons, two dialogs

Separate **Import** and **Export** buttons on every list — never one combined control.
Export opens a scope dialog (Selected N / Current page / All / Matching your filters;
spreadsheet-CSV or plain). Import opens a stepped dialog that starts with a **download the
sample CSV** link every time, validates the whole file first and shows the rows it will
quarantine (bad values are set aside, never coerced), then commits idempotently — running the
same file twice changes nothing. Rosters get one Import with tabs (CSV / paste text / AI
reader) and a preview before anything is added.

## "My changes didn't ship" — read the build stamp before theorising

A single-page app loads its JS once, so a tab opened before a deploy keeps running the old bundle until
reload. That makes "stale tab" a tempting explanation for any *"the new features aren't there"* report.
Resist it.

**Read the build stamp the UI already shows** (see *Telling people the app changed*). If it matches what
you deployed, also verify lazy assets, API revision and configuration. Check **permissions / capability
gating**, empty data, and the account or tenant. On one such report the screenshot already showed
the current stamp, and the real cause was a tenant with **zero capabilities**, so every capability-gated
section was correctly hidden; "stale tab" had been asserted twice before anyone checked.

Two habits fall out of it: verify the claim in the code or the running app before naming a cause, and if
the build has multiple entry HTMLs (an admin app and a partner portal), *check* that each entry mounts
the update prompt rather than assuming it does or doesn't.
