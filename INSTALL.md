# Install agent-notes as a skill

The repository root contains [SKILL.md](SKILL.md) and its relative references.
Use the whole directory. No build or runtime dependencies are needed for reading.
You can also open [the routing table](README.md#agent-routing) without installing.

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
