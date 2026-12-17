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
Choose the actual package directory for a monorepo. The finder considers only
direct package names in package.json, known relative marker filenames and the
task text. It skips symlinked marker paths. It ranks exact names, matching terms,
dependencies and marker paths, and returns at most five results. A suggestion
has no authority to add a dependency.

**Source delivery.** The [registry](https://github.com/sorensd/agent-notes/blob/main/site/catalog.json)
records the publisher repository, declared skill name, file path, dated commit
and SHA-256 digest. The default lookup sends nothing over the network. With
`--fetch` the CLI requests only the top match's pinned SKILL.md from
raw.githubusercontent.com without sending task text, source files or credentials.
It refuses redirects and digest changes. It does not download companion scripts.
The digest establishes byte identity only. Review the full package, licensing,
hooks and privileges before installation. Suggested CLI commands track the
publisher's current revision. Recheck the resolved revision or install a
separately reviewed local checkout when reproducibility matters.

**Maintainers** · Verify the publisher account and SKILL.md frontmatter, review the
upstream diff, update the commit, digest and check date together, then run
`node scripts/test-finder.mjs`. Each record needs a narrow positive query and a
negative control. Keep unverified registry results out of the trusted catalog.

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
