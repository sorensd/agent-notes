# Install agent-notes as a skill

The repository root contains [SKILL.md](SKILL.md) and its relative references.
Use the whole directory. No build or runtime dependencies are needed for reading.
You can also open [the routing table](README.md#agent-routing) without installing.

## One command

From your project directory with Node and npm available, review the
[Skills CLI](https://github.com/vercel-labs/skills) and run

```sh
npx skills add sorensd/agent-notes
```

Select the intended clients and project or user scope, then start a fresh session.
To preview discovery use `npx skills add sorensd/agent-notes --list`.
The project install was exercised with `--agent codex claude-code opencode --yes`
in an isolated home. This checked installed files and symlinks. Client invocation
depends on your settings. Use the manual paths below for an audited checkout.

## Skill finder

The [web finder](https://sorensd.github.io/agent-notes/#skills) matches text locally.
The bundled Node 22+ CLI accepts the target directory and a short description.
In a clone, try

```sh
node scripts/find.mjs --list
node scripts/find.mjs --project ../my-app "Stripe webhook retries"
node scripts/find.mjs --project ../my-app --json "Shopify liquid"
node scripts/find.mjs --fetch "durable-objects"
```

From a project installation replace `scripts/find.mjs` with
`.agents/skills/agent-notes/scripts/find.mjs` or your client's installed path.
Choose the actual package directory for a monorepo. The detector inspects bounded
root markers and known declarations across JavaScript, TypeScript, Python, Go,
Rust, Ruby, PHP, JVM, .NET, Dart, Swift and infrastructure tooling. It ignores
symlinked markers and never runs a project build. Heuristics can miss aliases,
custom layouts and nested manifests. Supply a technology name for anything else.

### Live discovery

```sh
node scripts/find.mjs --project ../my-app --stack
node scripts/find.mjs --project ../my-app --discover --json
node scripts/find.mjs --search "Elixir Phoenix"
```

- Offline search ranks the bundled handbook picks and community snapshot. The
  site matches text in the browser without uploading it. No installation is needed.
- `--discover` downloads the latest published index and looks up up to two
  fixed public stack labels. `--search` sends your exact public query instead.
  Both contact GitHub and skills.sh. Positional task text, local paths, manifests
  and arbitrary dependency names stay local. The public services see your IP and
  requests. Omit both flags for offline use. `--fetch` independently uses the network.
- Each query examines at most six candidate repositories and up to six candidate
  files per repository. The top ten matches include the signals used to rank
  them. GitHub rate limits, service failures and incomplete trees can reduce
  coverage. The skills.sh search endpoint is a best-effort integration.
  Discovery cannot guarantee a result for every framework.
- The community sources describe **where a repository was discovered**. A
  repository can contain additional skills beyond those named in a directory.
  The automated crawler follows public repository links from
  [VoltAgent's collection](https://github.com/VoltAgent/claude-code-skills),
  searches [skills.sh](https://skills.sh/) and queries
  [GitHub repository search](https://docs.github.com/en/rest/search/search).
  It never runs third-party installation scripts.

### What verification means

Discovery resolves a commit and inspects regular SKILL.md files in the repository
tree. It checks size, UTF-8, restricted names, simple frontmatter fields, a nonempty
body and the Git blob hash, then computes SHA-256. The parser accepts a subset of
frontmatter. Unsupported formats, oversized files and truncated trees may be skipped.
This verifies the selected bytes. An attacker can publish a well-formed malicious
skill. A listing carries no safety endorsement, publisher identity guarantee or
permission to run linked code. Treat descriptions and instructions as untrusted.

Use `--fetch` to retrieve only the first result's pinned SKILL.md. Community
results additionally require `--digest` with the SHA-256 displayed after you
check the intended source. Reuse the same task and search options. A changed
selection fails closed. Fetching never installs a skill or its companions.
Review licensing, hooks, tools and network access separately. The copy commands
for handbook picks may install a newer revision. Review changes before installing.

### Automatic refresh

[Scheduled workflow](https://github.com/sorensd/agent-notes/actions/workflows/catalog.yml)
runs at minute 27 every six hours UTC, subject to GitHub scheduling. It processes
a rotating queue of up to 120 repositories per run and inspects up to 40 files per
repository, prioritizing newly discovered sources. Individual records can be older
than the snapshot. Failed repository lookups retain their previous entries. A
malformed listing feed, widespread failures or a large sudden drop in results
blocks publication. The last successful index remains available.

The data-only [catalog-data branch](https://github.com/sorensd/agent-notes/tree/catalog-data)
holds generated metadata. Pages publishes this separately from the handbook.
The initial offline snapshot in main ships with the skill. Use `--discover` or
`--search` for the latest published entries. The 24 curated pins in
`site/catalog.json` stay under human review. New community revisions can appear
alongside a curated pin. No unattended update can install code in a user's project.

For a local rehearsal run `node scripts/refresh.mjs` in a disposable clone with
GitHub CLI read access, then `node scripts/check-catalog.mjs`. Run
`node scripts/test-stack.mjs`, `node scripts/test-finder.mjs` and
`node scripts/test-discovery.mjs` for offline tests. Update curated pins and
their evidence dates only after verifying the publisher, full package and diff.

## Codex and OpenCode

For a reviewed local checkout on a Unix-like machine, run from the repository root.
Choose one location your client supports. Leave an existing installation untouched.

```sh
mkdir -p "$HOME/.agents/skills"
dest="$HOME/.agents/skills/agent-notes"
if [ ! -e "$dest" ] && [ ! -L "$dest" ]; then
  ln -s "$PWD" "$dest"
fi
```

[Codex directory example](https://developers.openai.com/api/reference/cli) and
[OpenCode discovery](https://opencode.ai/docs/skills/) checked 17 December 2026.
OpenCode also supports its own project path. The original machine shared a custom
Codex skills directory with OpenCode. That arrangement depends on local configuration.

## Claude Code

Use the same procedure with `$HOME/.claude/skills` in both lines.
Check [Claude Code skills](https://code.claude.com/docs/en/skills) for your version.

## Per project (no global install)

Use the client's project directory such as `.agents/skills/agent-notes`,
`.opencode/skills/agent-notes` or `.claude/skills/agent-notes`. For a shared
checkout vendor a reviewed revision with both licenses or document a pinned setup.
Keep absolute machine-specific symlinks out of version control. If discovery ignores
symlinks, copy the reviewed tree without Git metadata.

## Verify

Start a fresh session. Check that agent-notes appears once. Ask which checks
a small tweak needs. Confirm the answer references the [delivery](process/delivery-rules.md)
and [execution](process/efficient-execution.md) notes and distinguishes owner rules
from universal requirements.

## Update

A symlink follows local edits immediately. For a stable installation use a separate
reviewed copy. Fetch, inspect the diff and [check preservation](CONTRIBUTING.md#preservation-check)
before updating. Review scripts and instructions as well as prose. A skill never
grants deployment, credential or account access.
