'use strict'
const workers = 'platform/cloudflare-workers.md#'
const speed = 'platform/fast-data-hydration.md#'
const notes = [
  {
    id:'slow-checkout', evidence:'production measurement',
    subject:'checkout payment', signal:'latency slow delay translations waterfall shell sdk reads',
    topic:'Performance', stack:'Workers · D1',
    title:'A fast page hides a slow checkout',
    symptom:'The document responded in 143 ms. Three fresh reads of the same checkout each took over five seconds.',
    ask:'Checkout takes five seconds. What would you investigate first?',
    answers:['Compress the 9 KB response','Trace the checkout read and its start time','Cache the last payment total across requests'],
    correct:1,
    proof:'The client waited for translations. Repeated reads and serial work far from the database added more delay. Measure time to a usable checkout and recheck payment authority at write time.',
    path:speed+'a-fast-shell-can-still-hide-a-five-second-checkout'
  },
  {
    id:'page-binds', evidence:'production incident',
    subject:'d1 search page customers tags', signal:'500 maximum full placeholders binds parameters lookup',
    topic:'Databases', stack:'Cloudflare D1',
    title:'Small searches work. Full pages return 500.',
    symptom:'The page query succeeds. A secondary tag lookup breaks as the result set grows to 200 customers.',
    ask:'D1 returns HTTP 500 on full pages. What would you inspect?',
    trace:'SELECT tags … WHERE type = ?\nAND id IN (? × 200)',
    answers:['Count every bind in the secondary query','Increase the browser timeout','Stop loading tags after the first 100 rows'],
    correct:0,
    proof:'200 IDs and one type generated 201 binds against a limit of 100. Bind scalar IDs as one JSON array using json_each, bound the payload and test the maximum page with unrelated entities.',
    path:workers+'full-pages-fail-with-http-500-while-small-searches-work'
  },
  {
    id:'nested-lines', evidence:'review risk',
    subject:'shopify order orders import graphql', signal:'pagination cursor lines lineitems missing truncated 101',
    topic:'Integrations', stack:'Shopify · TypeScript',
    title:'A typed import could miss line 101',
    symptom:'A code review exposed a pagination risk. An order could look complete before the final line had arrived.',
    ask:'The order list is complete. What proves the import has all 101 lines?',
    trace:'orders.hasNextPage     false\nlineItems.hasNextPage  true',
    answers:['The type checker passed','The final order count matches','Finish each line cursor and verify the IDs'],
    correct:2,
    proof:'Each nested connection can have more pages. Track its own cursor and source revision. Interrupt page two, replay and compare counts per ID, quantities, amount and currency before marking the import complete.',
    path:'engineering/coding-agent-instructions.md#strict-typescript-passed-while-an-import-could-silently-lose-lines'
  },
  {
    id:'grant-replay', evidence:'upgrade incident and local replay',
    subject:'grant grants permission permissions role roles access', signal:'revoked revoke restart upgrade seeder migration 403 restored',
    topic:'Security', stack:'Access control',
    title:'The revoked grant that came back',
    symptom:'A replay of a permission seeder restored a grant after an administrator had removed its last holder.',
    ask:'Nobody holds a permission. Should the initializer grant it again?',
    trace:'revoke export → 0 holders\nrestart       → 1 holder',
    answers:['Yes, if the grant count is zero','Only under explicit migration authority','Yes, after every new build stamp'],
    correct:1,
    proof:'Zero holders can mean an intentional revocation. Record migration completion atomically with approved grants. Revoke the last one and restart twice to prove it stays denied.',
    path:workers+'a-release-test-must-start-from-the-previous-releases-data-2026-09'
  },
  {
    id:'socket-close', evidence:'field report and vendor correction',
    subject:'websocket socket hibernation websocketclose', signal:'disconnect close invalidaccesserror 1005 1006',
    topic:'Integrations', stack:'WebSocket · Workers',
    title:'A normal disconnect breaks the handler',
    symptom:'A browser closes its socket without sending a status. The handler throws InvalidAccessError when it tries to reply.',
    ask:'A hibernating Durable Object receives a Close frame without status. How should it reply?',
    trace:'webSocketClose → 1005\nws.close(1005) → InvalidAccessError',
    answers:['Echo the code without the reason','Retry the same close on a timer','Acknowledge once without a status if still needed'],
    correct:2,
    proof:'1005 represents a missing status locally and cannot go on the wire. In webSocketClose(), call close() without a status unless already closed for sending. A 1006 disconnect has no frame to acknowledge. Ordinary close events have a separate auto-reply flag.',
    path:workers+'hibernation-api-do-not-echo-a-received-close-code-1005-back-to-the-socket'
  },
  {
    id:'decode-cutoff', evidence:'workstation benchmark',
    subject:'ffmpeg video encoder renditions', signal:'decode decodes slow long uhd backfill benchmark',
    topic:'Performance', stack:'FFmpeg',
    title:'The benchmark skipped the slow path',
    symptom:'A 12-second UHD clip flew through the encoder. Longer jobs opened and decoded the same source five times.',
    ask:'Which benchmark would expose the branch that missed long clips?',
    trace:'fast path → SDR UHD, duration ≤ 60 s\nfallback  → decode per rendition',
    answers:['Test 59, 60 and 61 seconds and count decodes','Run the 12-second clip 100 more times','Count only the successfully encoded files'],
    correct:0,
    proof:'The short clip always qualified for the fast path. Exercise both sides of the predicate and verify source decodes, output quality, fallback and end-to-end time on the actual host.',
    path:'engineering/ffmpeg-backfill.md#the-benchmark-skipped-the-slow-path'
  },
  {
    id:'shared-stash', evidence:'field report',
    subject:'stash', signal:'worktree worktrees git agents pop',
    topic:'Workflow', stack:'Git · Worktrees',
    title:'A stash turns up in the wrong worktree',
    symptom:'Two agents stash their edits in separate worktrees. One pops the other agent’s changes.',
    ask:'How should two agents checkpoint independent work?',
    trace:'tree A → git stash\ntree B → git stash\ntree A → git stash pop',
    answers:['Assume each worktree owns a stash','Commit on separate branches or save patches','Pop twice in the first worktree'],
    correct:1,
    proof:'Linked worktrees share refs/stash. Keep checkpoints private to each slice and check the checkout, branch and commit before integration. Never discard unfamiliar edits.',
    path:'process/parallel-agent-slices.md#scar-git-stash-is-shared-across-all-worktrees-of-a-repo'
  },
  {
    id:'dirty-form', evidence:'field report',
    subject:'form forms autofill hydration', signal:'unsaved dirty edits edited changes revert autofill',
    topic:'Frontend', stack:'Forms · Autofill',
    title:'Unsaved changes before anyone typed',
    symptom:'A password manager touched the form after hydration. A delay hid the warning but could swallow an early edit.',
    ask:'How can a form preserve edits during hydration?',
    trace:'load → autofill → dirty\nfast user edit → ignored by timer',
    answers:['Compare the draft with a hydrated baseline','Ignore the first second of input','Only handle changes on focused fields'],
    correct:0,
    proof:'Identify application writes, define autofill behavior per field and protect early edits from later responses. Test paste, assistive input, revert and conflicting tabs.',
    path:'design/ux-patterns.md#unsaved-changes-tracking-and-the-autofill-problem'
  },
  {
    id:'stock-write', evidence:'SQLite fixture',
    subject:'reservation reservations inventory booking stock', signal:'zero empty update missing oversold batch insufficient negative',
    topic:'Databases', stack:'SQLite · D1',
    title:'The booking succeeded with no stock',
    symptom:'A conditional update affected zero rows. The next statement in the batch still inserted a reservation.',
    ask:'How can inventory and its reservation succeed or fail together?',
    trace:'UPDATE stock … → 0 rows\nINSERT booking → 1 row',
    answers:['Check inventory in a separate request','Release the stock on a later timeout','Reject invalid reservations inside the write'],
    correct:2,
    proof:'A zero-row update can succeed. The SQLite fixture uses a trigger that aborts an invalid insert and decrements stock for valid ones. Test duplicate requests, missing stock, cross-tenant access and invalid quantities.',
    path:'databases/transactions.md#d1-reservation-fixture'
  }
]
if (typeof module !== "undefined" && module.exports) module.exports = notes
else renderGuide()

function renderGuide() {
const byId = id => document.getElementById(id)
const source = note => 'https://github.com/sorensd/agent-notes/blob/main/' + note.path
const number = i => String(i + 1).padStart(2,'0')
let active = 0
const el = (tag, text, cls) => {
  const node = document.createElement(tag)
  if (text !== undefined) node.textContent = text
  if (cls) node.className = cls
  return node
}
function challenge(i, focus = true) {
  active = (i + notes.length) % notes.length
  const note = notes[active]
  byId('position').textContent = number(active) + ' / ' + number(notes.length - 1)
  const panel = byId('question')
  const heading = el('h2', note.ask)
  heading.tabIndex = -1
  const scope = el('div', undefined, 'scope')
  if (note.trace) {
    scope.append(el('pre', note.trace))
  } else {
    scope.innerHTML = '<div class="trace">Document<i style="width:2.63%"></i>143 ms</div><div class="trace">Checkout<i></i>5,447 ms</div>'
  }
  const options = el('div', undefined, 'options')
  note.answers.forEach((text,j) => {
    const option = el('button', undefined, 'option')
    option.append(el('span', 'ABC'[j]), document.createTextNode(text))
    option.onclick = () => {
      const outcome = el('div', undefined, 'outcome')
      outcome.tabIndex = -1
      const link = el('a', 'Read the evidence ↗')
      link.href = source(note)
      outcome.append(
        el('strong', j === note.correct ? 'Correct. ' : 'Best answer · ' + 'ABC'[note.correct] + '. '),
        document.createTextNode(note.proof + ' · Evidence — ' + note.evidence),
        document.createElement('br'),
        link
      )
      const advance = el('button', 'Next challenge ', 'advance')
      advance.append(el('span', '→'))
      advance.onclick = () => challenge(active + 1)
      options.replaceChildren(outcome, advance)
      outcome.focus()
    }
    options.append(option)
  })
  panel.replaceChildren(heading, scope, options)
  if (focus) heading.focus({preventScroll:true})
}
byId('back').onclick = () => challenge(active - 1)
byId('next').onclick = () => challenge(active + 1)
challenge(0,false)
const query = byId('query')
let topic = 'All'
function filter() {
  const terms = query.value.trim().toLowerCase().split(/\s+/)
  const cards = byId('cards')
  cards.replaceChildren()
  for (const button of byId('categories').children)
    button.setAttribute('aria-pressed',String(button.textContent === topic))
  notes.forEach((note,i) => {
    if (topic !== 'All' && note.topic !== topic) return
    const text = Object.values(note).join(' ').toLowerCase()
    if (!terms.every(term => text.includes(term))) return
    const card = el('article', undefined, 'card')
    const meta = el('div', undefined, 'meta')
    meta.append(el('span', number(i)), document.createTextNode(note.stack))
    const btn = el('button', 'Try challenge ↑')
    btn.setAttribute('aria-label','Try challenge · ' + note.title)
    btn.onclick = () => {
      challenge(i)
      byId('challenge').scrollIntoView({block:'center'})
    }
    const readLink = el('a', 'Read note ↗')
    readLink.href = source(note)
    const actions = el('div', undefined, 'card-actions')
    actions.append(btn, readLink)
    card.append(meta, el('h3', note.title), el('p', note.symptom), actions)
    cards.append(card)
  })
  const count = cards.childElementCount
  byId('count').textContent = count + (count === 1 ? ' note' : ' notes')
  if (!count) {
    const empty = el('p', 'No matching notes. ')
    const clear = el('button', undefined, 'textlink')
    clear.append(el('u', 'Clear filters'))
    clear.onclick = () => {
      query.value = ''
      topic = 'All'
      filter()
      query.focus()
    }
    empty.append(clear)
    cards.replaceChildren(empty)
  }
}
for (const name of new Set(['All',...notes.map(n => n.topic)])) {
  const btn = document.createElement('button')
  btn.textContent = name
  btn.onclick = () => {topic = name; filter()}
  byId('categories').append(btn)
}
filter()
query.oninput = filter
document.addEventListener('keydown',e => {
  if (e.key === '/' && !e.target.matches('input,textarea,[contenteditable]') && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault()
    query.focus()
  }
})
const feedback = byId('feedback')
const initial = feedback.textContent
let timer
byId('copy').onclick = async () => {
  const command = byId('command')
  try {
    await navigator.clipboard.writeText(command.textContent)
    feedback.textContent = 'Install command copied'
  } catch {
    window.getSelection()?.selectAllChildren(command)
    feedback.textContent = 'Copy the selected command'
  }
  clearTimeout(timer)
  timer = setTimeout(() => {feedback.textContent = initial},3000)
}
}
