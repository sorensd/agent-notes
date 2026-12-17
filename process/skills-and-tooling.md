# Pull the skills when you pick the tech — and scan before you install

Two rules that belong in every plan, not just when someone remembers them.

## Rule 1 — choosing a technology includes finding its skills

When a plan settles on a technology — a framework, an ORM, an auth library, a platform,
a test runner — **do not stop at "we'll use X."** In the same breath, go find the skills the
ecosystem already has for X. A maintained skill encodes the patterns and traps of that tech
so you do not hand-derive them (badly, slowly) each project.

This is not optional polish. The knowledge you skip is exactly the knowledge that costs you a
day later — the cookie-gated CSRF check, the migration that references deleted seed data, the
per-host cookie isolation. Someone has usually already written the skill.

**Where to look (enumerate, do not guess names):**

- Historical leads, recheck ownership and availability before use. Stack-specific collections — e.g. `secondsky/claude-skills` (Cloudflare, Hono, Drizzle,
  Better Auth, Zod, TanStack, Vitest, shadcn, Turnstile), `jezweb/claude-skills` (Cloudflare +
  Vite scaffolders). These beat a general harness for platform depth.
- General workflow harnesses — e.g. `affaan-m/ECC` (plan/tdd/review/e2e, language packs).
- Registries and directories — `skills.sh`, plugin/marketplace hubs.
- The vendor's own docs (many platforms now ship a Claude Code / agent setup page).

Enumerate real skill names. Verify the frontmatter against the directory.
Check the [Git tree response](https://docs.github.com/en/rest/git/trees) for truncation
before claiming completeness. Walk individual subtrees if truncated. The following
command finds candidates only.

```
gh api "repos/<owner>/<repo>/git/trees/<branch>?recursive=1" \
  --jq 'if .truncated == false then .tree[].path | select(endswith("SKILL.md")) else error("incomplete tree") end'
```

Then filter to what you actually use, and mark the exact matches — the tech that is genuinely
in your stack, not adjacent.

## Rule 2 — install nothing unsighted; scan first, every time

Treat third-party instructions, scripts and hooks as untrusted. The original
26% and 5% estimates had no supporting population or methodology recorded here.
Do not use those figures as prevalence estimates.

**Local review procedure.** Check provenance, pin and inspect the scanner itself
before building it. The original workflow used [NVIDIA SkillSpector](https://github.com/NVIDIA/skillspector)
(static CLI flags checked 17 December 2026). With a reviewed local image named
`skillspector`, run from the candidate directory in an isolated environment.

```sh
docker run --rm --network none -v "$PWD:/scan:ro" skillspector scan /scan --no-llm --format json
```

Check exit status, coverage, skipped paths, diagnostics and findings. A missing
rule set, incomplete scan or unsupported schema is inconclusive. Review permissions,
shell commands, model instructions, tool dependencies and data flows manually.
Never submit private material to a model scanner without authorization.

**Historical thresholds.** The team used `risk_assessment.score` ≤20 for low
triage, 21–50 for investigation and >50 to block installation. These were local
thresholds. A score cannot establish safety. Respect the block until findings are
resolved under the applicable policy. Earlier runs flagged an MCP tool name in
a D1 skill (61), context reads as snooping and a curl example as fetching code.
Check what actually runs, which inputs it trusts and where data can go. Investigate
exfiltration findings even when the total score is low. The static pass printed
CAUTION even at zero in the observed version.

**Review setup before running it.** A marketplace setup command can install
agents and lifecycle hooks that execute code. Cherry-pick, scan, then
copy the vetted `<skill>/` into `~/.claude/skills/<name>/`.

**Scanning is not theatre.** Real examples caught this way: a `git-workflow` skill scoring 63
for teaching `git push --force` / `git reset --hard` / `.env` access; a stack-perfect
`cloudflare-d1` skill at 61 on MCP-reference noise (judged noise on inspection, still above the local install threshold). One you reject, one you
investigate before making any installation decision.

## Is a big harness (ECC-style) worth it, or cosmetic?

Both, in parts — judge it honestly:

- **Not cosmetic:** the value is the *infrastructure* — hooks that enforce quality gates
  **outside the context window**, subagents, a memory vault, a built-in security scanner.
  That structurally changes agent behaviour; it is not just more prompt text.
- **But the skills themselves are often curated markdown checklists** — worth real time when
  they encode expertise, not magic, and easy to over-value. A general harness also tends to
  be **shallow on your specific stack** (one had 286 skills and *zero* for the platform in
  use). The platform depth lives in stack-specific collections.
- **So split it:** take the harness for the *loop* (plan → test → review → remember → improve),
  enforcement and memory; take stack-specific collections for the *tech*; **author your own**
  only for the traps the ecosystem does not cover (your project's real scars). Scan all of it.

Expect compounding efficiency from enforcement + memory + not re-deriving — not a 10x jump
from skill text alone.
