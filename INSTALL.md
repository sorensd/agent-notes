# Install agent-notes as a skill

The repository root contains [SKILL.md](SKILL.md) and its relative references.
Use the whole directory. No build or runtime dependencies are needed for reading.
You can also open [the routing table](README.md#agent-routing) without installing.

## Table of contents

- [One command](#one-command)
- [Automatic reference loading](#automatic-reference-loading)
- [Skill finder](#skill-finder)
- [Codex and OpenCode](#codex-and-opencode)
- [Claude Code](#claude-code)
- [Per project (no global install)](#per-project-no-global-install)
- [Verify](#verify)
- [Update](#update)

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

The `decisions` array contains at most two local matches from the nine worked
examples. Try `node scripts/auto.mjs --offline "D1 full page 500"` in the skill
directory. Open the returned `path` and check the evidence and assumptions.
An empty list means the keywords missed the index. The routing table covers
more cases. [Lesson drafts](process/lessons.md) stay in the authorized handoff.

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
match before its external references are available offline. Online mode first
checks for matching local pins verified within six hours. A complete fresh match
needs no network requests. Every use still verifies the digest and declared name
and screens the full text locally. The six hours run from verification, so frequent
reads cannot postpone refresh. Upstream changes can go unseen during that window.

Missing, stale or damaged matches can trigger remote lookups. The loader may
fetch the community index from GitHub Pages and pinned files from GitHub. It
searches GitHub and skills.sh for a detected public label when the catalog
doesn't cover the task. Pass `--refresh` to `scripts/auto.mjs` to bypass fresh
hits and check remote sources immediately. `--offline` always disables network
requests. A new revision replaces an older file only after approval.
If a connection fails, the loader can fall back to rechecked local references.
Offline checks verify stored bytes and rerun the current scanner. They cannot
detect upstream changes or revocations until a later online lookup.

**Cache lookup and maintenance.**

Node 24 uses its built-in SQLite support to index public metadata. An existing
cache gets indexed once. New entries update the index as they are saved. Normal
offline searches rank matching terms and read only shortlisted files. The loader
still verifies each selected file and scans its text. A missing index can be
rebuilt from the original files. Without usable SQLite or permission to build the
index, the loader can fall back to scanning the directory.

The first index operation after 24 hours checks names and modification times,
refreshes changed records, removes stale index rows and deletes abandoned
UUID-named temporary writes older than 24 hours. No daemon or cron job is
required. Fresh hits leave the stored file untouched. Successful remote rechecks renew its freshness.

### Online lookup benchmark

On 17 December 2026, a Linux machine with Node 24.19.0 ran two online tasks
from a clean temporary home for each version. Each task started with one cold
lookup followed by five repeats. The clock starts before launching a fresh CLI
process and stops after it exits and its JSON is parsed. This includes stack
detection, network waits, vetting and output. Installation, the agent client and
model generation are outside the measurement.

| Task | Version | First lookup | Repeat median | Repeat range | Fetches per repeat |
| --- | --- | ---: | ---: | ---: | ---: |
| Django | 83ce035 | 2,134.5 ms | 986.7 ms | 930.1–1,019.8 ms | 4 |
| Django | Local first | 934.4 ms | 68.0 ms | 54.9–68.6 ms | 0 |
| Rust | 83ce035 | 1,884.1 ms | 980.4 ms | 968.4–1,016.2 ms | 4 |
| Rust | Local first | 945.5 ms | 63.1 ms | 57.8–68.2 ms | 0 |

Each first lookup made four requests, one to GitHub Pages and three to raw
GitHub files. Both tasks had catalog matches, so neither exercised skills.sh.
Each repeat returned the same two approved sources and digests as its first
lookup. Network timings vary, especially on the first run. Reproduce with live
public requests from a checkout using `node bench/online.mjs . 5 --check`.
For comparison, pass a checkout of `83ce035` instead of `.` and omit `--check`.

**Offline lookup benchmark.**

Measured 17 December 2026 on Linux with Node 24.19.0. Each fixture contained
12,000 synthetic 8 KiB skill files and two Rust ownership matches. The broad
case shared the Rust keyword across all 12,000 files. The targeted case had
11,998 unrelated Python files. Each timed lookup launched a new CLI process,
included Node startup and verified both selected references. The numbers
exclude network and model time.

| Fixture | Version | First lookup | Median of next 15 | Slowest of next 15 | Skill file reads per repeat |
| --- | --- | ---: | ---: | ---: | ---: |
| Targeted | 6fa9078 | 733.5 ms | 750.3 ms | 829.3 ms | 12,002 |
| Targeted | Indexed | 1,067.1 ms | 72.5 ms | 83.0 ms | 2 |
| Broad | 6fa9078 | 739.1 ms | 747.8 ms | 817.6 ms | 12,002 |
| Broad | Indexed | 1,083.0 ms | 92.3 ms | 100.1 ms | 2 |

The first indexed lookup includes migration of all 12,000 legacy files. Read
counts cover reference JSON files only. Timing depends on hardware and OS cache.
CI checks the file count and selected results. From a checkout, run

```sh
node bench/cache.mjs . 12000 15 targeted --check
node bench/cache.mjs . 12000 15 broad --check
```

To compare another checkout pass its directory in place of `.` and omit
`--check` for releases before indexing.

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
