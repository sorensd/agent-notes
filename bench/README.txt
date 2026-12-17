Agent Notes | Initial paired evaluation | 17 December 2026

How much of a known failure can an agent recover? Does a reference change
the code it writes? We tested these separately. All scenarios were synthetic.
The source material was the public handbook at 5478fec52996e3cbf25307a3f7791280b59bc9e0.
The cases intentionally overlap the notes. This is a retrieval and implementation
exercise, not a hidden generalization test or a ranking of model families.

1. INCIDENT REVIEW WITH REAL LOOKUP

Codex CLI 0.174.0, account default model, two fresh ephemeral read-only sessions,
one response each to the same six reports. We did not capture the underlying model
revision. The assisted arm went first. It read the skill installed by the public
CLI, copied into the disposable project as handbook/. Four file inspection calls.
The unaided arm was instructed to use no references and made zero tool calls.
Global client instructions and skill descriptions could be present in both.
The original handed the assisted session the complete installed public checkout.
The rerun script now copies only handbook Markdown to exclude newer answer files.
Use the original revision to avoid contaminating the benchmark.

                     AI grader 1     AI grader 2    seconds    input*   output*
No reference              13/24          13/24       19.53      22437       328
Agent Notes lookup        20/24          19/24       39.10     136212       818

* CLI usage includes session scaffolding, tool turns and cached input. See JSON.
Token counters are not charges. We did not have attributable billing data.
Two separate AI graders saw anonymized A/B answers, the task and the rubric,
not the condition labels. They are not independent human reviewers. Both
gave the unaided answers 13 points. The disagreement concerns 1c, whether
a versioned atomic grant migration explicitly guarantees one-time application.
The assisted answer missed an interaction-readiness measurement and the
affected-versus-working tenant comparison. It identified status 1005 and
cross-host clearance as possibilities. The unaided response identified 1006.
This result includes reading time and more context. Extra time or prompt length
could contribute. It does not prove an effect in a real incident.
See review/task.txt, review/rubric.txt and both answer JSON files. Home paths
in recorded commands are shortened. The assistant was asked for 65 words per
report. Length was not scored. Each rubric letter is worth one point.

Rerun from a fresh empty output directory with an authenticated Codex CLI:
NOTES=/path/to/reviewed/agent-notes python3 /path/to/bench/review/run.py
Randomize the labels before scoring. Grade using the frozen rubric. Do not give
the test subject the rubric, scores or previous responses.

2. IMPLEMENTATION WITH FIXED EXCERPTS

Each run asked for one module implementing ten specified functions. Both arms
received prompt.txt. The assisted arm also received the same eight manually
selected passages in context.txt. This measures supplied context without
tool-assisted retrieval. One response covers ten functions, not ten independent
agent runs. No source repairs. One fully passing function earns one point.
Strict scores use the original module. An additional diagnostic removes only
one complete outer Markdown fence. It never supplies missing exports.

Run and order                      Plain         Excerpts       Plain / assisted time
Codex 1, plain first               10/10          10/10         20.68s / 22.34s
Codex 2, excerpts first            10/10          10/10         21.77s / 21.45s
OpenCode 1, excerpts first          0/10           0/10         68.06s / 36.17s
OpenCode 2, plain first             0/10        excluded        19.46s / unavailable
Qwen, excerpts first             incomplete     incomplete       6.21s /  6.96s

Codex passed 97/97 checks four times. Fully specified tasks left little room
to improve. OpenCode v2.4.4 with GLM 4.7 Flash wrapped its outputs in fences.
After removing only the fence, pair one scored 0 and 8. The first plain module
omitted exports. The second plain answer scored 6 after fence removal. Its
paired response failed the no-tool protocol or returned a provider error.
One retry made four tool calls, so no assisted result was accepted for pair two.
The direct Workers AI Qwen2.5 Coder 32B responses both ended mid-function.
Both fail strict loading. Treat them as incomplete, not a meaningful comparison.
Claude Code was signed out and is absent from these scores.

Reproduce with Python 3.10+, Node 24 and your own configured agent accounts.
Calls consume provider capacity. Never pass customer data or credentials in prompts.
From the repository root:
  python3 bench/run.py codex /tmp/fresh-codex
  python3 bench/run.py codex /tmp/reverse-codex --reverse
  OPENCODE_BIN=/path/to/opencode python3 bench/run.py opencode /tmp/fresh-glm --reverse
The original OpenCode profile used the cloudflare-direct model alias in run.py.
QWEN_RUNNER must be a locally configured executable taking one prompt argument
and printing only the response. The original adapter used Workers AI chat
completions with @cf/qwen/qwen2.5-coder-32b-instruct, a single user message,
stream false, provider defaults and a final newline. No auth is included.

To inspect results open runs/<engine>/<arm>.json. These hold the returned text,
input/output hashes, wall times and check-level scores. Treat outputs as untrusted.
Extract an answer for inspection, for example:
  python3 -c 'import json;print(json.load(open("bench/runs/codex/plain.json"))["answer"])' > /tmp/answer.cjs
After review, use a disposable OS sandbox without network, credentials or other files:
  node bench/score.cjs /tmp/answer.cjs
The JavaScript VM timeout is a convenience, not a security boundary.
No benchmark generation or model-generated code execution runs in CI.
