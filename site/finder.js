'use strict'
{
  const input = document.getElementById('skill-query')
  const list = document.getElementById('matches')
  const more = document.getElementById('more-skills')
  const status = document.getElementById('match-count')
  const pageSize = 4
  let catalog
  const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9@./_+-]+/g, ' ').trim()
  const words = text => normalize(text).split(/[\s./_+-]+/).filter(word => word.length >= 3 &&
    !['for','and','the','with','using','from','how','this','add','use','app','build','file','json','skill','skills','github','com','deploy'].includes(word))
  function safe(entry) {
    return /^[a-z0-9][a-z0-9_.-]*\/[a-z0-9_.-]+$/i.test(entry.repo) &&
      /^[a-z0-9][a-z0-9_.-]*$/i.test(entry.id) &&
      /^[a-f0-9]{40}$/i.test(entry.sha) &&
      typeof entry.path === 'string' && /(^|\/)SKILL\.md$/.test(entry.path) &&
      !entry.path.split('/').some(part => ['','..','.'].includes(part))
  }
  function score(entry, text, terms) {
    const clues = [entry.id, entry.vendor, entry.repo, ...entry.packages, ...entry.files, ...entry.keywords]
    const tokens = new Set(text.split(' '))
    let total = 0
    for (const clue of clues) {
      const key = normalize(clue)
      if (key && (tokens.has(key) || (key.includes(' ') && text.includes(key)))) total += 20
    }
    const strong = new Set(words([entry.title,...clues].join(' ')))
    const weak = new Set(words(entry.description))
    for (const term of terms) total += strong.has(term) ? 5 : weak.has(term) ? 1 : 0
    return total
  }
  function node(tag, text, cls) {
    const el = document.createElement(tag)
    el.textContent = text
    if (cls) el.className = cls
    return el
  }
  function card(entry) {
    const el = node('article','','card')
    const meta = node('div',entry.vendor,'meta')
    meta.append(node('span','· Checked ' + entry.checked))
    const actions = node('div','','card-actions')
    const source = node('a','Review source ↗')
    source.href = 'https://github.com/' + entry.repo + '/blob/' + entry.sha + '/' +
      entry.path.split('/').map(encodeURIComponent).join('/')
    const cmd = node('code','npx skills add ' + entry.repo + ' --skill ' + entry.id)
    const copy = node('button','Copy command','skill-copy')
    copy.setAttribute('aria-live','polite')
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(cmd.textContent)
        copy.textContent = 'Copied'
      } catch {
        window.getSelection().selectAllChildren(cmd)
        copy.textContent = 'Copy selection'
      }
      setTimeout(() => {copy.textContent = 'Copy command'},2500)
    }
    actions.append(source,copy)
    el.append(meta,node('h3',entry.title || entry.id),node('p',entry.description),cmd,actions)
    return el
  }
  function render(all = false) {
    if (!catalog) return
    const text = normalize(input.value)
    const terms = new Set(words(text))
    const matches = text ? catalog.map(entry => ({entry,rank:score(entry,text,terms)}))
      .filter(item => item.rank > 0).sort((a,b) => b.rank - a.rank).map(item => item.entry) : catalog
    const visible = all ? matches : matches.slice(0,pageSize)
    list.replaceChildren(...visible.map(card))
    status.textContent = matches.length ? 'Showing ' + visible.length + ' of ' + matches.length +
      (text ? ' suggested' : ' available') + (matches.length === 1 ? ' skill' : ' skills') :
      'No matching skill. Try a package name or clear your search.'
    more.hidden = matches.length <= visible.length
    if (all) list.children[pageSize]?.querySelector('a').focus()
  }
  input.oninput = () => render()
  more.onclick = () => render(true)
  document.getElementById('clear-skills').onclick = () => {
    input.value = ''
    render()
    input.focus()
  }
  fetch('./catalog.json').then(response => {
    if (!response.ok) throw new Error('Catalog unavailable')
    return response.json()
  }).then(rows => {
    catalog = rows.filter(safe).map(entry => {
      for (const key of ['packages','files','keywords']) {
        if (!Array.isArray(entry[key])) entry[key] = entry[key] ? [entry[key]] : []
      }
      return entry
    })
    if (!catalog.length) throw new Error('Catalog empty')
    render()
  }).catch(() => {
    catalog = null
    status.textContent = 'Catalog unavailable. Open the review guide for manual discovery.'
  })
}
