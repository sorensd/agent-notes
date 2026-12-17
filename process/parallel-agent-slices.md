# Running several agent slices in parallel (worktrees)

Git, CLI and test-runner references reviewed 17 December 2026. Treat the timings as field observations.

One day, six merged slices, four of them built simultaneously by agents in isolated git
worktrees. It worked — and every friction point below cost real time. Read this before
fanning out.

Default to one implementer; use [efficient execution](efficient-execution.md) to justify
authorized parallelism and bound context, handoffs and verification.

## Before launching
- **Reserve migration numbers up front.** Two agents both picked `0024`. Hand each slice its
  number in the brief (roles 0024, finance 0025, capabilities 0026, csv 0027).
- **Name the files that always conflict** and tell each agent to keep its edit there
  minimal and self-contained: the route index (`routes/v1/index.ts`), the sidebar/nav,
  `api.ts`, the app router, `schema.ts`. Conflicts there were all "both sides added a
  line" — trivially resolved by keeping both, if the edits are small.
- **Give each agent a strict "do not" list**: no independent merge/deploy, no edits to the
  build stamp / shared changelog / issues log (the release owner finalises), no touching other
  worktrees. Commit only the owned slice for handoff; push only within the authorized scope.
- **Exclude worktrees from the test glob** (for [Vitest](https://vitest.dev/config/exclude),
  extend `configDefaults.exclude` with the worktree glob such as `**/.claude/**`) and
  gitignore the worktree directory *before* the first run. Otherwise the main checkout's
  test run collects every worktree's suites and runs them against the wrong worker (62
  files, 168 "failures", all noise), and a snapshot commit indexes the worktrees as
  embedded repos.

## While they run
- **A coordinator can stall silently.** One agent that had spawned three sub-agents never
  resumed after they finished — no error, no notification, 40 minutes idle. Use a
  bounded wait and confirm job status and ownership before takeover. Old file
  timestamps alone cannot tell you whether a publisher is still running.
- **Rebase small onto big when dependencies allow.** Landing the large restyle
  first worked here. Follow actual dependency order and coordinate any rebase. Resolve by
  keeping both intents: the restyle's markup *and* main's functional change.
- **A moved folder is a semantic conflict git won't flag.** After `dashboard/ui/*` moved to
  `components/ui/*`, every branch cut earlier compiled against a path that no longer
  existed (19 `TS2307`). Typecheck after every rebase.

## Integrate into the active release candidate

For small tweaks, the [7 December ten-minute delivery rule](efficient-execution.md#owner-rule-small-tweaks-ship-within-ten-minutes) takes precedence over batching defaults below. Combine only without delaying the deadline; keep one publisher, reuse valid evidence and rerun affected combined paths rather than automatically repeating full suites. Report a concrete blocker before the deadline when a safe handoff is unavailable.

**Soren's default (2026-11-30): when another chat already owns an active release candidate
for the same application, send it your completed, tested slice instead of waiting for a
separate release turn.** One owner integrates the ready work and ships one combined release.
Parallel development continues in isolated worktrees; parallel production publishes do not.

- Identify the current release owner before planning a deployment. Send the exact base and
  commit SHA(s), touched files, migration reservations, test results, demo path, known limits
  and any approvals still required. Supply reviewable commits, never uncommitted files from
  another chat's worktree.
- The owner explicitly acknowledges what is included, resolves conflicts preserving both
  slices, and reruns affected checks against the combined tree plus required typecheck,
  build, bundle-budget, migration and deployment gates. Green isolated branches are evidence,
  not proof that the integrated candidate is green.
- Freeze the handed-off commits. Send later fixes as new identified commits; do not rewrite
  a branch the owner is integrating or publish independently over that candidate.
- Keep unfinished, unverified, conflicting or approval-blocked slices out of a ready release.
  The owner communicates the cutoff and any excluded work; do not hold a ready candidate
  indefinitely to absorb new scope. A slice arriving after the candidate is frozen joins the
  next candidate, unless the owner deliberately reopens and revalidates the current one.
- After the approved deployment, the owner reports the final included main SHA, live build,
  migration state and verification evidence to contributing chats. They reconcile/rebase
  before continuing. Only one chat owns the production publish at a time.

This changes coordination, not security, financial authority, user approval requirements or
project-specific release gates. A separate application with an independent deployment can
ship independently; work that changes a shared application belongs to its active candidate.

## Gating and shipping
- **Build before test when tests read `dist/`** (per-host SPA document tests). In a fresh
  worktree, `test` before `build` fails with empty documents.
- **Identify the PR by number.** The branch lookup lagged in our run. Wait for
  required reviews and checks. Where authorized, bind [the merge](https://cli.github.com/manual/gh_pr_merge)
  to the reviewed head with `--match-head-commit`. Local branch deletion tried
  to switch to main in another worktree and failed after a successful remote merge.
  Verify remote state before any retry. Keep cleanup separate.
- **Use one designated release worktree** (with `node_modules`) for the integrated candidate,
  based on current main. Never switch the main checkout while another agent is editing it;
  the release owner alone integrates, builds and publishes, then reconciles the final main.
- **Apply only approved backward-compatible expansion migrations before rollout** when required by the release plan. Defer destructive contraction until older readers and rollback no longer require the old schema. Then query for the thing
  the migration promised (the roles left, the columns added, the permissions seeded).
- **Verify the live version stamp** after every deploy. It caught a
  chain that quietly redeployed the previous build.
- Shell gotchas that bit: `grep -c` exits 1 on zero matches (under `pipefail` that kills a
  chain). Distinguish status 1 from an actual error. Blind inversion can hide errors.
  Without pipefail, piping a gating command into tail can mask failure. Check the
  producer status explicitly.

## Orchestrating many agents on one feature — what actually worked (2026-09)

A large feature (a partner portal + two-leg logistics, ~30 slices) shipped in a day across dozens of
parallel subagents. The pattern that held:

- **Foundation first, then fan out.** One agent builds the schema + the security/scoping spine + the
  first vertical slice, and its report states the EXACT table/column names and the scoping call. Only
  then fan out — every later slice builds against a fixed, named contract, never a guess.
- **One foundation migration** covered the agreed tables in this feature.
  Keep incompatible changes separate and stage only approved schema. Parallel slices then add API/UI only and never race on migration numbers. When a
  later table genuinely needs its own migration, hand each agent its number explicitly.
- **Branch fan-out slices from the integrated tip, not a stale base.** Slices cut from an old base
  re-conflict on every shared file forever; branch them off "what's deployed now".
- **Every agent does a whole vertical slice** (DB→API→UI→tests), never a headless fragment. "More
  agents" = more full slices in parallel, not splitting one slice below the closed-loop line.
- **File-disjoint parallelism is free; shared-file parallelism costs integration.** Slices touching
  different areas (partner UI vs admin UI vs a new provider) merge clean; slices all appending to the
  same router / client-api / test file all additively conflict — fine, but plan for it.
- **Use one owner for multi-branch integration.** Reuse the existing release owner by default;
  add an integration agent only when authorized and justified. Keep BOTH sides of additive
  conflicts, repoint moved modules and run the affected combined typecheck, build and changed
  specs. A full suite needs a stated risk or coverage reason, not habit ([efficient
  execution](efficient-execution.md)). Preserve security/boundary tests and independent
  review. Ship through the approved
  path; do not create a second integration loop for the same candidate.
- **An agent reporting "this already exists" is a win, not waste.** Spec every agent to stop and report
  if the feature already ships — several did, beating duplicated code.

### SCAR: `git stash` is shared across all worktrees of a repo
[Linked worktrees](https://git-scm.com/docs/git-worktree) have separate indexes and HEADs but share common repository data. `refs/stash` is
global. Concurrent `git stash`/`pop` across agents scrambles the stack: an agent's tree fills with a
sibling's changes and its own edits vanish. **Rule: never `git stash` in a multi-worktree/multi-agent
setup** — commit to the branch, or use patch files / a scratch branch. Put the ban in every agent
prompt. (Cost: two agents corrupted mid-run before it was caught.)
