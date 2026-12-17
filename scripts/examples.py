"""Exercise handbook examples on disposable SQLite. No hosted services or credentials."""
from collections import Counter
from pathlib import Path
import re
import sqlite3


def expect(actual, expected):
    if actual != expected:
        raise AssertionError((actual, expected))


db = sqlite3.connect(":memory:")
section = Path("databases/transactions.md").read_text().split("### D1 reservation fixture\n")[1]
db.executescript(re.search(r"```sql\n(.*?)\n```", section, re.S)[1])
db.execute("INSERT INTO stock VALUES ('A','cap',1)")
insert = "INSERT INTO reservation VALUES (?,?,?,?)"
db.execute(insert, ("A", "first", "cap", 1))
db.commit()
for row in [("A", "second", "cap", 1), ("B", "first", "cap", 1),
            ("A", "third", "other", 1), ("A", "fourth", "cap", 0),
            ("A", "fifth", "cap", -1), ("A", "first", "cap", 1)]:
    try:
        db.execute(insert, row)
    except sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError(row)
    expect(db.execute("SELECT * FROM stock").fetchall(), [("A", "cap", 0)])
    expect(db.execute("SELECT * FROM reservation").fetchall(), [("A", "first", "cap", 1)])

# Preserve counterexamples. Passing means the historical shortcut still fails here.
db.executescript("""
CREATE TABLE items(id INTEGER PRIMARY KEY, name TEXT);
INSERT INTO items VALUES(1,'first'),(2,'second');
UPDATE items SET name='changed' WHERE id=1;
DELETE FROM items WHERE id=2;
INSERT INTO items(name) VALUES('new');
""")
expect(db.execute("SELECT * FROM items WHERE rowid > 2").fetchall(), [])
expect(db.execute("SELECT * FROM items").fetchall(), [(1, "changed"), (2, "new")])
db.executescript("""
CREATE TABLE grants(role TEXT, permission TEXT, PRIMARY KEY(role,permission));
CREATE TABLE applied(version INTEGER PRIMARY KEY);
INSERT INTO grants VALUES('editor','read');
""")
def upgrade():
    with db:
        newly_applied = db.execute("INSERT INTO applied VALUES(1) ON CONFLICT DO NOTHING").rowcount
        if newly_applied:  # fixture cohort explicitly authorized for this one migration
            db.execute("INSERT INTO grants VALUES('editor','export')")


upgrade()
expect(db.execute("SELECT count(*) FROM grants").fetchone(), (2,))
db.execute("DELETE FROM grants WHERE permission='export'")
db.commit()
upgrade()
expect(db.execute("SELECT * FROM grants").fetchall(), [("editor", "read")])
db.execute("""INSERT INTO grants SELECT 'editor','export'
              WHERE NOT EXISTS(SELECT 1 FROM grants WHERE permission='export')""")
expect(db.execute("SELECT count(*) FROM grants").fetchone(), (2,))
print("SQLite", sqlite3.sqlite_version, "reservation, rowid and revoked-grant examples passed")

# A complete set of IDs still hides an extra row. Compare before indexing.
expected = list(range(1, 102))
for rows in (expected[:-1], expected[:-1] + [100], expected + [100]):
    expect(Counter(rows) == Counter(expected), False)
expect(set(expected + [100]) == set(expected), True)
expect(Counter(reversed(expected)), Counter(expected))
print("101-line missing, replacement, extra duplicate and reordered controls passed")
