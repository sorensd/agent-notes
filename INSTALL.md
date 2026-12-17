# Install agent-notes as a skill

The repository root contains [SKILL.md](SKILL.md) and its relative references.
Use the whole directory. No build or runtime dependencies are needed for reading.
You can also open [the routing table](README.md#agent-routing) without installing.

## One command

With Node 22+, npm and Git, review [the installer](https://github.com/sorensd/agent-notes/blob/main/scripts/install.mjs) and run

```sh
npx github:sorensd/agent-notes
```

This runs code from the GitHub repository. To use a reviewed commit, append
`#<full-commit-sha>` to the repository argument. The installer stores a managed
copy in `~/.agent-notes`. Reinstalling replaces that directory. Keep personal
edits elsewhere. Outside it, the installer adds a marked block to each selected
user profile and a managed reminder plugin for OpenCode v2.

| Client | Default location | Select one |
| --- | --- | --- |
| Codex | `~/.codex/AGENTS.md` or existing `AGENTS.override.md` | `--client codex` |
| Claude Code | `~/.claude/CLAUDE.md` | `--client claude` |
| OpenCode v2 | `~/.config/opencode/AGENTS.md` and `plugins/agent-notes-managed.js` | `--client opencode` |

Append one or more client flags to narrow the default. The installer respects
`CODEX_HOME`, `CLAUDE_CONFIG_DIR`, `OPENCODE_CONFIG_DIR` and `XDG_CONFIG_HOME`.
Use the same profile settings to uninstall. Run
`npx github:sorensd/agent-notes --uninstall` to remove all managed rules,
the reminder and the managed copy. With a client flag, removal keeps the shared copy.

For skill discovery alone, the [Skills CLI](https://github.com/vercel-labs/skills)
still supports `npx skills add sorensd/agent-notes`. It copies files without
configuring persistent activation. Existing users of that command can run the
new installer once. Older copies remain in place.

## Automatic reference loading

Start a fresh session. For each new engineering task the user-level rules direct
the client to read the skill and run the loader without a manual mention. OpenCode
v2 also supplies that rule at prompt time. The agent skips unrelated conversation.
Client instruction limits, overrides, tool permissions and network restrictions
still apply. An agent can miss a rule. No background service runs.

The agent detects the affected project, ranks candidates and screens up to six
SKILL.md files to find up to two usable references. The default read path tries pinned handbook references and
specific Angular, Prisma and Redis pins first. For other matches it can read
the latest community snapshot and search by a detected public label when local
matches are insufficient. It never automatically submits private task words.
Run the installer from the project directory to prepare for restricted sessions.
It reads local stack markers and requests up to six matching pinned SKILL.md files
from raw.githubusercontent.com. Those paths can reveal the technologies in use.
Only screened text is saved in the managed directory. No project contents are sent.
Use `--offline` on the installer to skip those requests. npm still needs access to
the package or its own cache.

An offline lookup ranks cached matches and verifies their digests, names and text
again before returning excerpts. It also uses matching bundled platform guidance.
The installer seeds the current stack in the managed directory. Each online
loader run saves approved references in `~/.cache/agent-notes/references-v1`
for all projects on that user account. The cache keeps one approved revision per
repository path with no limit on the number of sources. Switching stacks never
evicts older sources. Disk usage grows with the collection. It stores the
public listing and complete screened file, without prompts, project paths or
project contents. A failed write produces a warning. The shared cache survives
reinstalls and uninstall. Remove that cache directory to clear it.

For example, install in Django, then work online in Rust. The loader can now
reuse both stacks offline, even in another project. A new stack needs an online
match before its external references are available offline. Online lookup checks
the selected remote pins again and replaces a cached revision only after approval.
If a connection fails, the loader can fall back to rechecked local references.
Offline checks verify stored bytes and rerun the current scanner. They cannot
detect upstream changes or revocations until a later online lookup.

**Security boundary.** The loader verifies the complete file digest, checks its
declared name and screens text for common instruction overrides, hidden characters,
credential requests, risky execution patterns, embedded active content, encoded
payloads and tool permission declarations. It removes frontmatter and fenced
examples and returns at most 3,500 characters per eligible file. Community files qualify automatically under the same
checks. Each lookup verifies the exact revision again. If a file fails, the loader
tries the next relevant candidate within the limit. No manual approval, digest
entry or permanent publisher trust is required. The loader
reports rejected entries by ID, source and reason, without their body. On failure
a matching local guide may be used instead. No remote scripts, hooks or companion
files are installed or run.

These are conservative text heuristics. Legitimate examples may trigger refusal,
and malicious natural language may evade them. A clean result never grants
permissions or certifies a package. Use an independent full-package review
before installation. The [manual finder](#skill-finder) remains available for
diagnosis, listing and inspecting specific sources.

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

Use `--fetch` to screen the first result and return a bounded text excerpt.
The same automated checks apply to community and handbook references. Optionally
supply `--digest` to require a specific SHA-256. A mismatch stops the fetch.
Fetching never installs a skill or its companions.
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
