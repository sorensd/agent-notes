"""Check tracked Markdown against an earlier Git tree. Python 3.10+, no installation."""
import argparse
import hashlib
import posixpath
import re
import subprocess
from urllib.parse import unquote, urlsplit

LOG = "scripts/reviews.tsv"
INDEXES = ("README.md", "SKILL.md")


def git(*args):
    return subprocess.check_output(["git", *args]).decode("utf-8")


def snapshot(ref):
    tree = git("rev-parse", "--verify", "--end-of-options", ref + "^{tree}").strip()
    files = {}
    for path in git("ls-tree", "-rz", "--name-only", tree).split("\0"):
        if path.endswith(".md") or path in (LOG, "LICENSE", "LICENSE-CODE"):
            files[path] = git("show", tree + ":" + path)
    return files


def markdown(text):
    # Handbook dialect: ATX headings, explicit aliases, inline links and fenced examples.
    text = re.sub(r"(?ms)^(`{3,}|~{3,})[^\n]*\n.*?^\1[ \t]*$", "", text)
    text = re.sub(r"<!--.*?(?:-->|\Z)", "", text, flags=re.S)
    slugs = set()
    for heading in re.findall(r"^#{1,6} +(.+)$", text, re.M):
        root = re.sub(r"[^\w -]", "", heading.strip().lower()).replace(" ", "-")
        slug = root
        i = 0
        while slug in slugs:
            i += 1
            slug = f"{root}-{i}"
        slugs.add(slug)
    slugs.update(re.findall(r'<a (?:id|name)="([^"]+)"', text))
    return text, slugs


def fingerprint(before, after):
    return hashlib.sha256((before + "\0" + after).encode()).hexdigest()


def losses(old, new):
    for path, before in old.items():
        if path == LOG or path not in new or before == new[path]:
            continue
        # Ordered subsequence, including duplicate lines. Pure insertions need no waiver.
        lines = iter(new[path].splitlines())
        if any(line.strip() and line not in lines for line in before.splitlines()):
            yield path, fingerprint(before, new[path])


def check(old, new, tree_checks=True):
    errors = []
    log = new.get(LOG, "")
    if not log.startswith(old.get(LOG, "")):
        errors.append("review history was rewritten")
    reviewed = set()
    for line in log[len(old.get(LOG, "")):].splitlines():
        fields = line.split("\t")
        if len(fields) != 3 or len(fields[2].strip()) < 30:
            errors.append("expected path, fingerprint and specific review reason in " + LOG)
        else:
            reviewed.add(tuple(fields[:2]))
    for path, digest in losses(old, new):
        if (path, digest) not in reviewed:
            errors.append(f"review removed lines: {path}\t{digest}")
    docs = {p: markdown(t) for p, t in new.items() if p.endswith(".md")}
    for path, before in old.items():
        if path not in new:
            errors.append("lost file: " + path)
        elif path in docs:
            for slug in markdown(before)[1] - docs[path][1]:
                errors.append(f"lost anchor: {path}#{slug}")
    if not tree_checks:
        return errors
    for path, (body, _) in docs.items():
        if path not in old and not path.startswith(".") and path not in (*INDEXES, "INSTALL.md", "CONTRIBUTING.md"):
            if not re.search(r"^\*\*Evidence\.\*\*[ \t]+\S", body, re.M):
                errors.append("missing real-work evidence: " + path)
        for raw in re.findall(r'\]\(([^\s)]+)(?:[ \t]+"[^"]*")?\)', body):
            link = urlsplit(raw)
            if link.scheme or link.netloc:
                continue
            target = posixpath.normpath(posixpath.join(posixpath.dirname(path), unquote(link.path))) if link.path else path
            if target in ("LICENSE", "LICENSE-CODE") and target in new and not link.fragment:
                continue
            if target not in docs or (link.fragment and unquote(link.fragment) not in docs[target][1]):
                errors.append(f"broken link: {path} → {raw}")
    for index in INDEXES:
        body = docs.get(index, ("",))[0]
        if re.search(r"<details\b", body, re.I):
            errors.append("folded routing: " + index)
        if re.search(r"^\| .*?\| +(?:\*\*)?Always[.: ]", body, re.M | re.I):
            errors.append("unconditional note route: " + index)
        for block in re.findall(r"(?:^\|[^\n]*\|[ \t]*(?:\n|$))+", body, re.M):
            lines = block.splitlines()
            if len(lines) < 2 or not re.fullmatch(r"\|(?: *:?-+:? *\|)+ *", lines[1]):
                errors.append(f"detached table rows: {index} → {lines[0][:64]}")
        rows = set(re.findall(r"^\| \[[^\]]+\]\(([^)]+)\) \| [^|\n]*\S +\|$", body, re.M))
        for path in docs:
            if path.startswith(".") or path in (*INDEXES, "INSTALL.md", "CONTRIBUTING.md"):
                continue
            if path.count("/") >= 2 and path.endswith("/README.md"):
                routed = f"]({path})" in body
            else:
                routed = path in rows
            if not routed:
                errors.append(f"missing route: {index} → {path}")
    return errors


def test():
    path = "platform/a.md"
    header = "| Note | Task |\n|---|---|\n"
    row = header + "| [note](platform/a.md) | Observe the failure |\n"
    old = {k: row for k in INDEXES}
    old[path] = "# Incident\nSymptom\nEvidence\nRegression\n"
    def expect(changes, error):
        actual = check(old, {**old, **changes})
        if not any(x.startswith(error) for x in actual):
            raise AssertionError((changes, error, actual))
    assert not check(old, {**old, path: old[path] + "More evidence\n"})
    expect({path: old[path].replace("Evidence", "Padding of equal size")}, "review removed")
    expect({path: "# Other\n"}, "lost anchor")
    expect({INDEXES[0]: "<details>\n" + row + "</details>"}, "folded")
    expect({INDEXES[1]: row.replace("Observe", "**Always.** Observe")}, "unconditional note route")
    expect({INDEXES[0]: row + "\n| Extra | Detached |\n"}, "detached table rows")
    expect({INDEXES[1]: ""}, "missing route")
    expect({path: old[path] + "[bad](#gone)"}, "broken link")
    expect({path: old[path] + "[bad](other.md)"}, "broken link")
    assert any(x.startswith("lost file") for x in check(old, {k: row for k in INDEXES}))
    expect({path: old[path] + '[bad](missing.md "title")'}, "broken link")
    expect({path: old[path] + '[license](LICENSE)'}, "broken link")
    expect({INDEXES[0]: "<!--\n" + row + "-->"}, "missing route")
    changed = {**old, path: "# Incident\nCorrected claim\n"}
    digest = fingerprint(old[path], changed[path])
    changed[LOG] = f"{path}\t{digest}\tCorrected an inaccurate claim against a versioned source.\n"
    assert not check(old, changed)
    assert check(old, {**changed, path: "# Incident\nTampered\n"})
    assert check(changed, {**changed, LOG: ""})
    example = "engineering/new.md"
    expect({example: "# Advice\nAlways test."}, "missing real-work evidence")
    expect({example: "**Evidence.**  \n## Next"}, "missing real-work evidence")
    proof = {**old, example: "**Evidence.** Upgrade failed before the migration and passed after it."}
    for index in INDEXES:
        proof[index] += "| [new](engineering/new.md) | Investigate failed upgrades |\n"
    assert not check(old, proof)
    print("Preservation self-tests passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--test", action="store_true")
    parser.add_argument("--base")
    parser.add_argument("--head", default="HEAD")
    args = parser.parse_args()
    if args.test:
        test()
    if args.base or not args.test:
        base = args.base or args.head + "^"
        new = snapshot(args.head)
        problems = check(snapshot(base), new)
        if problems and all(p.startswith("review removed lines:") for p in problems):
            chain = git("rev-list", "--first-parent", "--reverse", f"{base}..{args.head}").splitlines()
            if len(chain) > 1:
                prev_ref = base
                prev_snap = snapshot(prev_ref)
                chain_problems = []
                for commit in chain:
                    curr_snap = snapshot(commit)
                    chain_problems.extend(check(prev_snap, curr_snap, tree_checks=False))
                    prev_snap = curr_snap
                if not chain_problems:
                    problems = []
        if problems:
            raise SystemExit("\n".join(problems))
        print("Preservation and routing passed for", sum(p.endswith(".md") for p in new), "Markdown files")
