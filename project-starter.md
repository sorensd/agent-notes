# Project starter

Before choosing technologies, follow the [coding rules](engineering/coding-agent-instructions.md),
[delivery rules](process/delivery-rules.md) and [efficient execution](process/efficient-execution.md).
For UI, classify the screen with the [required use-case table](design/ui-library-ecosystem.md).
For any sign-in flow, apply [closed sign-in](engineering/closed-sign-in-otp.md).

[Handbook](README.md) · [Plan template](templates/implementation.md) · [Official skills](platform/README.md)

**Use when starting a project or a substantial new product inside an existing repo.**
The first deliverable is a project-local `implementation.md`. Finish the requirements,
choices and local foundation before starting the first feature. For an ordinary change
in a working project, follow its existing plan.

## 1. Ask what needs to work

Read the brief, workspace instructions and any existing plan. Summarise what is known.
Ask the unanswered questions together, in the user's language. Start with the outcome.

> What are we building, who will use it, and what should they be able to finish on day one?
> Could you walk me through one example from start to finish?

| Clarify | Ask only if it changes the plan |
|---|---|
| Success | What proves the first release works? What is deliberately out of scope? |
| People | Who can view, create, approve, undo or export? Are there separate organisations? |
| Environment | Web, mobile, desktop, CLI or API? Which devices, languages and offline tasks matter? |
| Experience | Which existing workflow or visual reference should we match? Any brand or accessibility needs? |
| Data | What already exists? Who owns it? What is sensitive, imported, retained or deleted? |
| Effects | Which integrations can move money, send messages or change external state? Is there a sandbox? |
| Constraints | Expected load, budget, deadline, residency, hosting, maintenance owner and recovery needs? |
| Workspace | Existing repo or new directory? Preferred parent path, name, Git host, visibility and release process? |

Return a one-paragraph brief, one acceptance example and a short list of unknowns.
Distinguish a reversible assumption from a decision that changes cost, trust or scope.
Resolve material unknowns before committing to a stack. Avoid repeating answered questions.

## Reuse earlier decisions before ranking options

Search the [decision examples](README.md#decisions-to-reuse), matching original notes
and the target project's code. For each material choice, put the source, prior failure,
proven decision and regression check into `implementation.md`. Keep fixed owner rules
out of the options list. Rank an applicable proven solution first. A departure needs a
changed constraint, evidence and any required approval.

For example, a request for faster private previews should trigger the
[media backfill investigation](engineering/ffmpeg-backfill.md#before-writing-a-dispatcher).
Try the existing service on one difficult private file before suggesting a processing
fleet. Record first and repeat view, access denied, stale source, cost and the exact
unmet requirement. Leave untested claims open.

## 2. Show options with the recommendation first

Choose the [use case](design/use-cases.md) and identify existing constraints before
ranking tools. Present **#1 Recommended** for each open decision, followed by one or
two viable alternatives. Name concrete technologies, the reason for the ranking, the
trade-off and the condition that changes it. Mark fixed choices as fixed. Omit unused layers.

**Example** · Two operators need a shared stock register in a team that knows Python.
They already run PostgreSQL and have no offline or native requirement.

| Decision | #1 Recommended | #2 Alternative | What would change the ranking |
|---|---|---|---|
| App | Django with templates, one deployable unit | Django API and React | Complex independent client state or a second client |
| Storage | Existing managed PostgreSQL, shared transactions | SQLite for a single-device pilot | No shared writes or remote users |
| UI primitives | Native forms and existing accessible components | A maintained component library | Many complex composite controls |
| Identity | Separate staff sign-in per project rules | Approved staff identity provider with equivalent isolation | Existing managed workforce identities |
| Background work | Synchronous short operations | Durable job queue | Imports outlive requests or must resume |
| Hosting | Existing approved service runtime | Managed app platform | No team capacity to patch the runtime |
| Verification | Framework tests plus a browser journey | Add a device matrix | Multiple supported devices or browser-specific risk |

For a storefront compare a native theme with headless commerce. For a CLI compare a
single distributable with an installed runtime. For a static site justify adding any
database. Check compatibility across the **whole** selection. A preferred library
that cannot run on the selected host changes the ranking.

Show the recommendation bundle, recurring cost drivers, lock-in and the first risky
assumption to test. Ask for choices where needed. Respect explicit delegation to
choose defaults. A recommendation alone never authorizes spend, installs or publishing.

## 3. Prepare implementation.md

Draft from the [template](templates/implementation.md). Record the chosen options,
why each fits, deferred decisions, acceptance steps and first slice. Include exact
official [skill sources](platform/README.md) for chosen technologies and whether they
are available, reviewed or still proposed. Never include secrets.

Inspect the intended path, parent, hidden files, symlinks and enclosing Git root
before writing. For planning alone deliver the draft separately. If an existing remote
has no local checkout, keep the draft separate until setup is authorized, then
[clone into an empty target](https://git-scm.com/docs/git-clone) before saving it there.
For a new standalone project create only the agreed directory. In an existing repo, merge into the current plan and preserve
unresolved work. For planning-only requests, deliver the plan and stop before setup.
Show the plan before scaffolding. Honour any required review or explicit go-ahead.

## 4. Prepare the local workspace and Git

1. Resolve the absolute path and inspect its parent, hidden files, symlinks and enclosing
   Git root. Reuse the intended checkout. If a remote exists, clone into an empty target
   before writing the draft there. Never initialise over another repo or nest accidentally.
2. For a new standalone project, initialise Git with the agreed default branch.
   For an existing one, inspect status, remotes, branch and local conventions. Preserve
   dirty files. Confirm intended attribution before a commit. Keep credentials out of URLs.
3. Add stack-specific ignores before staging files. Include local environment files,
   keys, caches, build products and private data. Provide placeholder variable names in
   an example file. Check ignored and tracked paths separately.
4. Use the chosen runtime, package manager, lockfile and supported scaffold. If the
   generator requires an empty directory, generate in a temporary sibling and review
   the merge. Preserve the plan. Verify the resolved versions and record commands.
5. Record the local path, branch, baseline and remote status in the private handoff.
   Keep machine-specific paths out of a public plan. Create a remote, push, provision
   services or publish only within the granted scope.

## 5. Establish the minimum working foundation

| Layer | Define only what the first slice needs | Proof before feature work |
|---|---|---|
| Runtime | Entry point, configuration validation, local fixtures | Starts locally and reports missing configuration safely |
| UI | Type, spacing, colour roles, focus, fields, actions, status | Keyboard through a sample form at narrow and wide widths |
| Domain | IDs, ownership, units, time zone, valid state transitions | One valid and one forbidden transition |
| Data | Schema owner, migrations, seed and reset scope | Empty disposable database can be recreated |
| Boundary | Input validation, error shape, authorization and adapters | Deny protected data, business writes and provider actions. Test allowed security counters and redacted audits separately |
| Operations | Request correlation, redaction, local checks and recovery | Clean start, intentional failure and repeatable check |

For a CLI substitute arguments, help, output streams and exit codes for the UI.
For a library exercise a consumer import. Skip irrelevant rows. Prefer installed
primitives and local test doubles for external effects.

## 6. Kick off the first slice

Update `implementation.md` with what actually ran, unresolved blockers and the next
owner. Demonstrate a clean local start and the smallest relevant check. Inspect the
staged diff for generated debris and secrets. Save an authorized baseline if appropriate.
Begin the first user-visible outcome only when its decisions, setup and approvals are
settled. Follow [delivery](process/delivery-rules.md) through acceptance.
