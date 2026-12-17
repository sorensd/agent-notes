'use strict'
document.getElementById('results').innerHTML = `
<p>17 December 2026 · Six synthetic incident reports, the same Codex CLI and two fresh sessions. Two AI reviewers independently scored anonymized answers against 24 criteria.</p>
<table><thead><tr><th>Incident review</th><th>Reviewer 1</th><th>Reviewer 2</th><th>Time</th></tr></thead>
<tbody><tr><th>No lookup</th><td>13 / 24</td><td>13 / 24</td><td>19.53 s</td></tr>
<tr><th>Agent Notes lookup</th><td>20 / 24</td><td>19 / 24</td><td>39.10 s</td></tr></tbody></table>
<p>With the handbook, Codex identified the absent socket close status and a possible link between two login pages. Lookup doubled elapsed time. It still missed a useful comparison between affected and healthy tenants.</p>
<details><summary>Inspect the separate coding experiment</summary>
<p>Ten specified JavaScript functions, 97 checks, supplied excerpts versus no excerpts. Each column shows fully passing functions per response.</p>
<table><thead><tr><th>Client</th><th>Plain</th><th>Excerpts</th></tr></thead><tbody>
<tr><th>Codex · two pairs</th><td>10/10 twice</td><td>10/10 twice</td></tr>
<tr><th>OpenCode · GLM Flash</th><td>0/10</td><td>0/10</td></tr>
<tr><th>Qwen Coder</th><td>Incomplete</td><td>Incomplete</td></tr></tbody></table>
<p>OpenCode wrapped code in Markdown. Removing the fence alone gave 0 and 8. A second pair was incomplete and excluded. Both Qwen answers stopped mid-function. See all recorded submissions and exclusions below.</p></details>
<p>These cases deliberately overlap the handbook. A single review pair cannot predict results on your project. The coding test showed no strict-score improvement.</p>
<a class="textlink" href="https://github.com/sorensd/agent-notes/blob/main/bench/README.txt">Methods and limitations ↗</a> · <a href="https://github.com/sorensd/agent-notes/tree/main/bench">Prompts, answers and scoring code ↗</a>`
