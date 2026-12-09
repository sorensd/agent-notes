# Install agent-notes as a skill

The repository root **is** the skill: `SKILL.md` carries the frontmatter, the routing table
and the load discipline; the topical folders are its reference files.

## Codex and OpenCode

Both read the same skills directory on this machine (OpenCode is configured to include
`/home/soren/.codex/skills`).

```bash
ln -s "/path/to/agent-notes" ~/.codex/skills/agent-notes
```

Start a new session. The skill appears as **agent-notes** and is offered by its description.
A symlink keeps the notes current after `git pull`; copy the folder instead if the harness
does not follow links.

## Claude Code

```bash
ln -s "/path/to/agent-notes" ~/.claude/skills/agent-notes
```

## Per project (no global install)

```bash
mkdir -p .opencode/skills
ln -s "/path/to/agent-notes" .opencode/skills/agent-notes
```

Commit the symlink if the whole team should share it, or add the folder to the project's
skill path instead.

## Verify

- The skill lists as **agent-notes** in the harness's skill list.
- Asking "what do the delivery rules say about a small tweak?" loads
  `process/delivery-rules.md` and `process/efficient-execution.md`, not the whole library.

## Update

`git pull` in the repository (or in the symlink target). No build, no dependencies.
