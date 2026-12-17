"""Check the published evidence as data. Never execute benchmark answers."""
import json
from hashlib import sha256
from pathlib import Path

base = Path("bench")
prompt = (base / "prompt.txt").read_text()
reference = (base / "context.txt").read_text()
assisted = "Reference material for the task follows.\n" + reference + "\nEnd of reference material.\n" + prompt

def digest(text):
    return sha256(text.encode()).hexdigest()

for group in ('codex','codex2','opencode','opencode2','qwen'):
    for arm in ('plain','notes'):
        if group == 'opencode2' and arm == 'notes':
            continue  # no valid submission after protocol exclusion
        entry = json.loads((base / "runs" / group / (arm+'.json')).read_text())
        assert entry['arm'] == arm
        assert entry['input_sha256'] == digest(prompt if arm=='plain' else assisted)
        assert entry['output_sha256'] == digest(entry['answer'])
        for key in ('raw','unfenced'):
            if key not in entry:
                continue
            score = entry[key]
            cases = score['cases']
            assert len(cases) == score['total'] == 10
            assert sum(c['total'] for c in cases) == score['checksTotal'] == 97
            assert sum(c['passed'] for c in cases) == score['checksPassed']
            assert sum(c['passed'] == c['total'] for c in cases) == score['passed']
for arm, expected in [('plain',[13,13]),('notes',[20,19])]:
    data = json.loads((base / 'review' / (arm+'.json')).read_text())
    assert all(len(g)==6 and all(set(c)<=set('abcd') and len(c)==len(set(c)) for c in g) for g in data['grades'])
    assert [sum(map(len,g)) for g in data['grades']] == data['points'] == expected
print('Verified the paired review scorecards and nine recorded coding responses')
