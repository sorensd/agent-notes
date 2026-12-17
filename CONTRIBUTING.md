# Contributing

This is a notes repository, not a library. The bar for adding something is not "is it
true?" — it is **"did this cost real time, and was the cause somewhere you did not first
look?"**

---

## When to add a note

**Agent Notes grows only through real work and experience.** This applies to
new files, added sections and edits to existing notes. Ask what actually
happened, what someone did differently as a result and how they checked it.

- For a failure, describe the observed symptom, misleading evidence, verified
  cause and the result of the fix.
- For a finding in a real review, identify the reachable path and reproduce it
  safely. State whether anyone was actually affected. A prevented failure needs
  a failing baseline and a passing correction.
- For a correction, preserve the original observation and show what changed.
  Vendor documentation can verify a detail of that case.

Keep general advice, speculative cases, tool surveys and personal preferences
out of new field notes. A synthetic test can reproduce a documented finding.
Running an invented exercise does not turn it into field experience. If the
evidence is missing, leave the idea in the originating project. A task can
finish without adding a note.

For a new handbook file, include a line beginning with **Evidence.** followed
by the sanitized observation and verification result. CI checks that this line
exists. Reviewers must verify the facts, including additions to existing notes.

## How to write it

**Symptom first.** That is how anyone will search for it. Someone hitting this problem knows
what they saw, not what caused it.

The shape that works:

```markdown
### The thing that appears to be wrong

**Symptom.** What you actually observed — the error text, the wrong behaviour, the thing
that silently did nothing.

**Cause.** What was really happening.

**Fix.** What to do, concretely enough to act on.

**Why it was hard to find.** The most valuable line. What sent you the wrong way — the
misleading error, the test that passed anyway, the layer you assumed was fine.
```

That last section is the one people skip and the one that saves the afternoon.

## Style

- **Plain Markdown.** No tooling, no build step, no front-matter, no shortcodes.
- **Wrap prose at about 95 characters.** Diffs stay readable.
- **Tables for anything with more than two dimensions.** Prose for reasoning.
- **Be specific and be willing to be wrong.** "Use Radix" is useless; "Radix if you want the
  largest ecosystem, Base UI if you are starting fresh" is a note. State a recommendation,
  then say what would change it.
- **Keep the evidence auditable.** Record the scope and verification result.
  Keep private traces in the original project. Publish only a sanitized account.
- **No emoji. No decorative headings. No marketing voice.**

## Cross-linking

Notes are more useful joined up than alone. When you add one:

- Route it visibly from both `README.md` and `SKILL.md`. Include the symptom.
- Link it from any existing note whose rule it extends, and link back.
- Prefer extending an existing note to creating a near-duplicate. Two notes on the same
  subject means neither gets read.

## What must never go in

- Credentials, tokens, keys, or connection strings — including expired ones.
- Real hostnames. Use `example.com`.
- Client names, customer names, or anything identifying a private individual.
- Internal URLs, ticket links, or dashboards that need a login.
- Proprietary code belonging to a client.

The repository is public. Anonymise the worked example; the technical content never depends
on who the client was.

## Commits

- Present tense, scoped by area: `design: ...`, `platform: ...`, `process: ...`.
- Say what changed and why it is worth recording, not just which file moved.
- Commit as yourself, with your own name and email.

## Pull requests

`main` is protected: no force pushes, no deletions; changes from anyone but the owner come
through a pull request. Open one against `main` and describe what the note teaches, not
just that it exists. The PR template asks for provenance; fill it in.

## When a coding agent adds a note

Agents contribute here often, sometimes several at once from different projects. These rules
keep their changes from colliding or degrading the notes:

- **The owner's own agent sessions write to `main` directly** (owner decision): commit as the
  owner, pull with rebase first, push. Anyone else — other people, agents acting for other
  people — branches (`notes/<topic>` from `origin/main`) and opens a PR for the owner to merge.
  If a push to `main` is refused, that is the rule working — do not look for a way around it.
- **One subject per PR.** A note plus its README rows. Two agents each adding one note merge
  cleanly; one agent touching five notes conflicts with everyone.
- **Append README rows at the end of their table.** Insertions in the middle are the one
  conflict that recurs. The human reorders later if it matters.
- **Extend before creating.** Grep the repo for the symptom first. A second note on the same
  subject means neither is read; add a section to the existing one and link back.
- **State only what you verified.** A vendor price, a licence, a default, a limit: fetched
  from the vendor's own page or repository during the task, with the date, or written as
  "to verify". Recall is not a source.
- **Anonymise as you write, not after.** No project names, hostnames, ticket links, client
  names. The technical content never depends on who the client was.
- **Keep routing conditional.** Name the decision or failure that needs the note.
  Keep project deadlines and tool settings inside clearly labeled examples.
- **Commit as the human** who is running you, with their name and email, no co-author
  trailers, in the repo's `area: ...` message style.

## Preservation check

Apply the same check on owner pushes and pull requests. Run from a full clone
with Git and Python 3.10 or later. Reading the skill requires neither Python nor CI.

1. Fetch the target branch and review the actual diff against its tip. Stage the
   intended files. Run `python3 scripts/check.py --test --base origin/main --head "$(git write-tree)"`.
   Run `python3 scripts/examples.py` against the same working files.
2. Pure additions pass without a review entry. A deleted note, lost heading anchor,
   folded index, missing task route or broken local inline link needs a fix.
   Keep the old slug as an explicit HTML anchor when correcting a heading.
3. For removed, reordered or rewritten lines, inspect every affected incident.
   Preserve its observed evidence, uncertainty, failed attempts and reproduction.
   Verify the new rule against a primary source or failing fixture. Append the
   reported path, fingerprint and specific review explanation as one tab-separated
   row in `scripts/reviews.tsv`. The fingerprint covers the entire old and new
   file, separated by a NUL byte. Never mass-approve the output. Stage the review
   log and repeat the check. Recalculate after a rebase or further edits.
4. For a committed candidate use `--base origin/main --head HEAD` before pushing.
   CI compares the entire push or pull request merge result with its base.
   Review changes to the checker, examples, workflow and review log themselves.
   A red push check reports a problem after publication. A required status check
   on protected pull requests provides a pre-merge gate.

The checker covers tracked Markdown using the handbook's ATX headings, explicit
aliases, inline links and routing table format. Use relative inline links and simple
heading text. It cannot prove semantic equivalence, render every GitHub extension,
check third-party URL availability or stop an authorized rewrite of its own rules.
Recheck fast-moving facts on upgrades and before consequential use. The
[original field library](https://github.com/sorensd/agent-notes/tree/0d6eb5db5e4564f86638c3bde4910f486005a7d7)
and [first expanded handbook](https://github.com/sorensd/agent-notes/tree/787fb2cfd6dec5128ed886fcf7649626ce2d089c)
are historical evidence. Consult current corrections before acting on an old recipe.
