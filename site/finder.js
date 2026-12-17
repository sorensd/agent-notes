'use strict'
{
  const input = document.getElementById('skill-query')
  const list = document.getElementById('matches')
  const more = document.getElementById('more-skills')
  const status = document.getElementById('match-count')
  const filters = document.querySelectorAll('.finder-filters button')
  let catalog, matches = [], scope = 'all', timer
  const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9@./_+-]+/g, ' ').trim()
  const skip = new Set('for and the with using from how this add use app build file json skill skills github com deploy to in on of or is it at by an as be if no so up we do my'.split(' '))
  const words = text => normalize(text).split(/[\s./_+-]+/).filter(word => word.length >= 2 && !skip.has(word))
  const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim() : ''
  const strings = value => Array.isArray(value) ? value.map(clean).filter(Boolean) : []
  function safe(entry) {
    return entry && ['repo','id','path','sha'].every(k => typeof entry[k] === 'string') &&
      /^[a-z0-9][a-z0-9_.-]*\/[a-z0-9_.-]+$/i.test(entry.repo) &&
      !['.','..'].includes(entry.repo.split('/')[1]) &&
      /^[a-z0-9][a-z0-9_.-]*$/i.test(entry.id) &&
      /^[a-f0-9]{40}$/i.test(entry.sha) &&
      /(^|\/)SKILL\.md$/.test(entry.path) &&
      !entry.path.split('/').some(part => ['','..','.'].includes(part))
  }
  function index(rows, origin) {
    if (!Array.isArray(rows)) return []
    return rows.filter(safe).map(entry => {
      const clues = [entry.id,entry.vendor,entry.repo,...strings(entry.files),
        ...strings(entry.packages),...strings(entry.keywords)].filter(Boolean).map(normalize)
      return {
        entry, origin, clues,
        strong:new Set(words([entry.title,...clues].join(' '))),
        weak:new Set(words(clean(entry.description)))
      }
    })
  }
  function score(record, text, tokens, terms) {
    let total = 0
    for (const clue of record.clues) {
      if (clue && (tokens.has(clue) || (clue.includes(' ') && text.includes(clue)))) total += 20
    }
    for (const term of terms) total += record.strong.has(term) ? 5 : record.weak.has(term) ? 1 : 0
    return total
  }
  function node(tag, text, cls) {
    const el = document.createElement(tag)
    el.textContent = text
    if (cls) el.className = cls
    return el
  }
  function card({entry,origin}) {
    const community = origin === 'community'
    const el = node('article','', community ? 'card community' : 'card')
    const meta = node('div',community ? 'Community' : 'Handbook','meta')
    const sources = strings(entry.sources).join(' · ')
    meta.append(node('span',community ? sources : clean(entry.vendor)))
    const actions = node('div','','card-actions')
    const source = node('a','Review source ↗')
    source.href = 'https://github.com/' + entry.repo + '/blob/' + entry.sha + '/' +
      entry.path.split('/').map(encodeURIComponent).join('/')
    source.setAttribute('aria-label','Review source for ' + entry.repo + ' / ' + entry.id)
    actions.append(source)
    const digest = typeof entry.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(entry.sha256)
    const details = [entry.repo, entry.sha.slice(0,8), digest ? 'SHA-256 recorded' : 'Commit pinned', clean(entry.checked)].filter(Boolean)
    el.append(meta,node('h3',community ? entry.id : clean(entry.title) || entry.id),
      node('div',details.join(' · '),'origin'))
    const description = clean(entry.description)
    if (description) el.append(node('p',(community ? 'Listing excerpt · ' : '') +
      (description.length > 260 ? description.slice(0,260) + '…' : description)))
    if (community) {
      actions.append(node('span','Untrusted listing','origin'))
    } else {
      const cmd = node('code','npx skills add ' + entry.repo + ' --skill ' + entry.id)
      const copy = node('button','Copy command','skill-copy')
      copy.setAttribute('aria-live','polite')
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(cmd.textContent)
          copy.textContent = 'Copied'
        } catch {
          window.getSelection()?.selectAllChildren(cmd)
          copy.textContent = 'Copy selection'
        }
        setTimeout(() => {copy.textContent = 'Copy command'},2500)
      }
      el.append(cmd)
      actions.append(copy)
    }
    el.append(actions)
    return el
  }
  function page() {
    const start = list.childElementCount
    const count = Math.min(start + (start ? 8 : 4), matches.length)
    list.append(...matches.slice(start,count).map(card))
    status.textContent = count ? 'Showing ' + count + ' of ' + matches.length +
      (matches.length === 1 ? ' skill' : ' skills') :
      'No matching skill. Try a package name or clear your search.'
    more.hidden = matches.length <= count
    more.textContent = 'Show ' + Math.min(matches.length - count,8) + ' more ↓'
    if (start) list.children[start]?.querySelector('a')?.focus()
  }
  function render() {
    clearTimeout(timer)
    if (!catalog) return
    const text = normalize(input.value)
    const terms = new Set(words(text).slice(0,150))
    const tokens = new Set(text.split(' '))
    const rows = scope === 'all' ? catalog : catalog.filter(r => r.origin === scope)
    matches = text ? rows.map(record => ({record,rank:score(record,text,tokens,terms)}))
      .filter(item => item.rank > 0).sort((a,b) => b.rank - a.rank || Number(b.record.origin === 'handbook') - Number(a.record.origin === 'handbook')).map(item => item.record) : rows
    list.replaceChildren()
    page()
  }
  function select(value) {
    scope = value
    for (const btn of filters) btn.setAttribute('aria-pressed',String(btn.dataset.scope === scope))
    render()
  }
  for (const btn of filters) btn.onclick = () => select(btn.dataset.scope)
  input.oninput = () => {
    clearTimeout(timer)
    timer = setTimeout(render,100)
  }
  more.onclick = page
  document.getElementById('clear-skills').onclick = () => {
    input.value = ''
    select('all')
    input.focus()
  }
  async function load(path) {
    try {
      const response = await fetch(path,{mode:'same-origin',redirect:'error'})
      if (response.ok) return await response.json()
    } catch { /* Show the available catalog even if one source fails. */ }
  }
  Promise.all([load('./catalog.json'),load('./community.json')]).then(([original,snapshot]) => {
    const picks = index(original,'handbook')
    const found = index(snapshot?.skills,'community')
    const distinct=new Set(found.map(r=>r.entry.sha256).filter(Boolean)).size
    const date = clean(snapshot?.updated).slice(0,10)
    const info = document.getElementById('catalog-status')
    info.textContent = (picks.length ? picks.length + ' handbook picks' : 'Handbook unavailable') + ' · ' +
      (found.length ? found.length + ' community listings · ' + distinct + ' distinct file digests' + (date ? ' · Snapshot ' + date : '') : 'Community snapshot unavailable')
    if (!picks.length && !found.length) {
      status.textContent = 'Use the CLI guide for manual discovery.'
      return
    }
    catalog = [...picks,...found]
    render()
  })
}
