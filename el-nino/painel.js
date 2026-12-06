import { acoes, areas, fontes, municipios, riscos, situacoes } from './dados.js'

const get = (id) => document.getElementById(id)
const filters = get('filters')
const sort = get('sort')
const results = get('results')
const dialog = get('detail')
const detail = get('detail-content')
const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' })
const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' })
const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
const asText = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char])
const unique = (values) => [...new Set(values)].sort(collator.compare)
const selectGroups = ['area', 'agency', 'location', 'period', 'status', 'risk', 'scope']
const filterOptions = {
  area: Object.entries(areas),
  agency: unique(acoes.flatMap(({ agencies }) => agencies)),
  location: ['Todo o Ceará', 'Municípios do decreto', ...unique(acoes.flatMap(({ locations }) => locations)).filter((name) => name !== 'Todo o Ceará' && name !== 'Municípios do decreto')],
  period: ['2026', '2027', 'Contínuo', 'Sem prazo informado'],
  status: Object.keys(situacoes),
  risk: Object.entries(riscos).map(([key, info]) => [key, info.title]),
  scope: [['Direto', 'Vínculo direto'], ['Complementar', 'Medida complementar']],
}
const statusStyle = {
  'Vigente': 'vigente', 'Realizada': 'realizada', 'Anunciada': 'anunciada', 'Prevista': 'prevista',
  'Contínuo': 'contínuo', 'Em andamento': 'andamento', 'Em licitação': 'licitação',
}
const searches = new Map(acoes.map((item) => [item.id, normalize([
  item.title, item.detail, ...item.agencies, item.location, ...item.locations,
  item.deadline, item.status, areas[item.area], riscos[item.risk].title,
].join(' '))]))
const actionsById = new Map(acoes.map((item) => [item.id, item]))
let mode = window.location.hash === '#comparar' ? 'compare' : 'actions'

function setup() {
  for (const key of selectGroups) {
    get(key).append(new Option(key === 'area' ? 'Todas' : 'Qualquer', ''))
    for (const option of filterOptions[key]) {
      const [value, label] = Array.isArray(option) ? option : [option, option]
      get(key).append(new Option(label, value))
    }
  }
  get('municipalities-count').textContent = municipios.length
  get('water-count').textContent = acoes.filter(({ area }) => area === 'water').length
  get('boletim-link').href = fontes.boletim.url
  get('hydro-link').href = fontes.hidro.url
  get('status-key').innerHTML = Object.entries(situacoes)
    .map(([label, explanation]) => '<dt>' + asText(label) + '</dt><dd>' + asText(explanation) + '</dd>')
    .join('')
  get('sources-list').innerHTML = Object.values(fontes).map((source) =>
    '<article class="source-card"><span>' + asText(source.org) + ' · ' + asText(source.date) +
    '</span>' + sourceAnchor(source, source.title) + '</article>'
  ).join('')

  render()
  if (window.location.hash === '#comparar') {
    get('visao').scrollIntoView()
  }
}

function sourceAnchor(source, label) {
  return '<a class="source-link" href="' + asText(source.url) + '" target="_blank" rel="noopener noreferrer" title="' +
    asText(source.title) + '">' + asText(label) + '</a>'
}

function sourceList(ids, fullTitles = false) {
  return '<ul>' + ids.map((id) => {
    const source = fontes[id]
    return '<li>' + sourceAnchor(source, fullTitles ? source.title : source.org) +
      (fullTitles ? ' <span class="support">' + asText(source.org) + ' · ' + asText(source.date) + '</span>' : '') + '</li>'
  }).join('') + '</ul>'
}

function actionButton(item) {
  return '<button type="button" class="row-action" data-action="' + asText(item.id) + '">' + asText(item.title) + '</button>'
}

function statusTag(status) {
  return '<span class="tag ' + (statusStyle[status] ?? '') + '">' + asText(status) + '</span>'
}

function chooseActions() {
  const filter = Object.fromEntries(selectGroups.map((key) => [key, get(key).value]))
  const terms = normalize(get('query').value).trim().split(/\s+/).filter(Boolean)
  const matching = acoes.filter((item) =>
    (!filter.area || filter.area === item.area) &&
    (!filter.agency || item.agencies.includes(filter.agency)) &&
    (!filter.location || item.locations.includes(filter.location)) &&
    (!filter.period || item.periods.includes(filter.period)) &&
    (!filter.status || filter.status === item.status) &&
    (!filter.risk || filter.risk === item.risk) &&
    (!filter.scope || filter.scope === item.scope) &&
    terms.every((term) => searches.get(item.id).includes(term))
  )

  const newest = (a, b) => b.date.localeCompare(a.date)
  const alphabetical = (a, b) => collator.compare(a.title, b.title)
  if (sort.value === 'title') return matching.sort(alphabetical)
  if (sort.value === 'recent') return matching.sort((a, b) => newest(a, b) || alphabetical(a, b))
  return matching.sort((a, b) => Number(b.area === 'water') - Number(a.area === 'water'))
}

function actionTable(matching) {
  const rows = matching.map((item) => {
    const area = '<span class="' + (item.area === 'water' ? 'area-water ' : '') + 'support">' +
      asText(areas[item.area]) + ' · ' + (item.scope === 'Direto' ? 'Vínculo direto' : 'Complementar') + '</span>'
    const source = fontes[item.fontes[0]]
    return '<tr role="row">' +
      '<td role="cell">' + actionButton(item) + area + '</td>' +
      '<td role="cell" data-label="Órgão">' + asText(item.agencies.join(' · ')) + '</td>' +
      '<td role="cell" data-label="Local">' + asText(item.location) + '</td>' +
      '<td role="cell" data-label="Prazo">' + asText(item.deadline) + '</td>' +
      '<td role="cell" data-label="Situação">' + statusTag(item.status) + '</td>' +
      '<td role="cell" data-label="Fonte">' + sourceAnchor(source, source.org) + '</td></tr>'
  })
  return '<div class="table-wrap"><table role="table" aria-label="Ações e medidas">' +
    '<thead role="rowgroup"><tr role="row">' +
    ['Medida', 'Órgão', 'Local', 'Prazo', 'Situação', 'Fonte'].map((label, index) =>
      '<th role="columnheader" scope="col"' + (index === 0 ? ' class="col-action"' : '') + '>' + label + '</th>').join('') +
    '</tr></thead><tbody role="rowgroup">' + rows.join('') + '</tbody></table></div>'
}

function compareTable(matching) {
  const riskRows = Object.entries(riscos).map(([key, risk]) => {
    const group = matching.filter((item) => item.risk === key)
    if (group.length === 0) return ''
    const responses = group.map((item) => {
      const source = fontes[item.fontes[0]]
      return '<div class="compare-item">' + actionButton(item) + statusTag(item.status) +
        '<span class="support">' + asText(item.location) + ' · ' + asText(item.deadline) + ' · ' +
        sourceAnchor(source, source.org) + '</span></div>'
    }).join('')

    return '<tr role="row"><td role="cell"><div class="risk-name">' + asText(risk.title) + '</div>' +
      '<p class="support">' + asText(risk.summary) + '</p></td>' +
      '<td role="cell" data-label="Evidências do risco">' + sourceList(risk.fontes) + '</td>' +
      '<td role="cell" data-label="Respostas e fontes">' + responses + '</td></tr>'
  })
  return '<p class="compare-note">Compare os riscos documentados, as respostas associadas e a fonte de cada medida. Os filtros também se aplicam a esta visão.</p>' +
    '<div class="table-wrap"><table role="table" class="compare-table" aria-label="Comparativo de riscos e respostas">' +
    '<thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col" class="col-risk">Risco</th>' +
    '<th role="columnheader" scope="col">Evidências do risco</th><th role="columnheader" scope="col">Respostas e fontes</th></tr></thead>' +
    '<tbody role="rowgroup">' + riskRows.join('') + '</tbody></table></div>'
}

function render() {
  const selected = chooseActions()
  const views = { 'actions-button': 'actions', 'compare-button': 'compare' }
  for (const [id, view] of Object.entries(views)) {
    get(id).setAttribute('aria-pressed', String(mode === view))
  }
  get('water-button').setAttribute('aria-pressed', String(get('area').value === 'water'))
  for (const key of ['risk', 'scope']) get(key).toggleAttribute('data-filtered', Boolean(get(key).value))
  const count = selected.length
  const riskCount = new Set(selected.map(({ risk }) => risk)).size
  get('results-count').textContent = count + ' de ' + acoes.length + ' medidas' +
    (mode === 'compare' ? ' · ' + riskCount + (riskCount === 1 ? ' risco' : ' riscos') : '')
  if (count === 0) {
    results.innerHTML = '<p class="empty">Nenhuma medida corresponde a esses filtros. Ajuste a busca ou use “Limpar filtros”.</p>'
    return
  }
  results.innerHTML = mode === 'compare' ? compareTable(selected) : actionTable(selected)
}

function showAction(item) {
  const risk = riscos[item.risk].title
  const scope = item.scope === 'Direto' ? 'Vínculo direto com o El Niño' : 'Medida complementar de adaptação'
  get('detail-kicker').textContent = areas[item.area] + ' · ' + scope
  get('detail-title').textContent = item.title
  detail.innerHTML = '<p>' + asText(item.detail) + '</p><dl class="dialog-meta">' +
    '<div><dt>Situação</dt><dd>' + statusTag(item.status) + '</dd></div>' +
    '<div><dt>Data de referência</dt><dd>' + dateFormat.format(new Date(item.date)) + '</dd></div>' +
    '<div><dt>Órgão</dt><dd>' + asText(item.agencies.join(' · ')) + '</dd></div>' +
    '<div><dt>Prazo</dt><dd>' + asText(item.deadline) + '</dd></div>' +
    '<div><dt>Local</dt><dd>' + asText(item.location) + '</dd></div>' +
    '<div><dt>Risco associado</dt><dd>' + asText(risk) + '</dd></div></dl>' +
    '<h3 class="detail-heading">Fontes da medida</h3>' + sourceList(item.fontes, true) +
    (item.id === 'emergencia' ? '<button class="row-action" type="button" data-municipios>Consultar os 65 municípios</button>' : '')
  dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
}

function renderMunicipios(query) {
  const list = municipios.filter((name) => normalize(name).includes(normalize(query).trim()))
  get('municipal-results').textContent = list.length + ' de ' + municipios.length + ' municípios'
  get('municipal-list').innerHTML = list.map((name) =>
    '<li><button type="button" class="municipal-button" data-municipio="' + asText(name) + '">' +
    asText(name) + '</button></li>').join('')
}

function showMunicipios() {
  get('detail-kicker').textContent = 'Decreto estadual nº 37.608 · Anexo único'
  get('detail-title').textContent = 'Municípios em situação de emergência'
  detail.innerHTML = '<p>Consulte a lista do decreto de 13/11/2026 e selecione um município para ver as medidas registradas para ele.</p>' +
    '<label class="municipal-filter">Digite o nome do município<input id="municipal-query" type="search" autocomplete="off"></label>' +
    '<p id="municipal-results" class="support" role="status"></p><ul id="municipal-list" class="municipal-list"></ul>' +
    sourceAnchor(fontes.decreto, 'Consultar anexo do Diário Oficial')
  get('municipal-query').addEventListener('input', (event) => renderMunicipios(event.target.value))
  renderMunicipios('')
  dialog.scrollTop = 0
  if (!dialog.open) dialog.showModal()
  get('municipal-query').focus()
}

function switchView(next) {
  mode = next
  render()
}

filters.addEventListener('submit', (event) => event.preventDefault())
filters.addEventListener('input', render)
filters.addEventListener('reset', (event) => {
  event.preventDefault()
  for (const key of ['query', ...selectGroups]) get(key).value = ''
  render()
})
sort.addEventListener('change', render)
get('actions-button').addEventListener('click', () => {
  if (window.location.hash === '#comparar') history.replaceState(null, '', '#explorar')
  switchView('actions')
})
get('compare-button').addEventListener('click', () => {
  history.replaceState(null, '', '#comparar')
  switchView('compare')
})
document.querySelector('a[href="#comparar"]').addEventListener('click', (event) => {
  event.preventDefault()
  window.location.hash = 'comparar'
  switchView('compare')
  get('visao').scrollIntoView({ block: 'start' })
})
document.querySelector('nav a[href="#explorar"]').addEventListener('click', () => switchView('actions'))
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#comparar') {
    switchView('compare')
    get('visao').scrollIntoView({ block: 'start' })
  } else if (window.location.hash === '#explorar') {
    switchView('actions')
  }
})
get('water-button').addEventListener('click', () => {
  const area = get('area')
  area.value = area.value === 'water' ? '' : 'water'
  render()
  get('explorar').scrollIntoView({ block: 'start' })
})
get('municipalities-button').addEventListener('click', showMunicipios)
results.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]')
  if (button) showAction(actionsById.get(button.dataset.action))
})
detail.addEventListener('click', (event) => {
  const button = event.target.closest('button')
  if (!button) return
  if (button.hasAttribute('data-municipios')) showMunicipios()
  if (button.dataset.municipio) {
    const place = get('location')
    filters.reset()
    place.value = button.dataset.municipio
    dialog.close()
    if (window.location.hash === '#comparar') history.replaceState(null, '', '#explorar')
    switchView('actions')
    place.focus()
    get('explorar').scrollIntoView({ block: 'start' })
  }
})

function paintHero() {
  const canvas = document.querySelector('.hero-art')
  const context = canvas.getContext('2d')
  if (!context) return
  function draw(time = 0) {
    const phase = time / 2200
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = width * scale
    canvas.height = height * scale
    context.setTransform(scale, 0, 0, scale, 0, 0)
    context.clearRect(0, 0, width, height)
    context.strokeStyle = '#92cdde21'
    for (let x = width % 32; x < width; x += 32) {
      context.beginPath()
      context.moveTo(x, 0)
      context.lineTo(x, height)
      context.stroke()
    }
    for (let y = 19; y < height; y += 32) {
      context.beginPath()
      context.moveTo(0, y)
      context.lineTo(width, y)
      context.stroke()
    }
    const curve = (offset) => {
      context.moveTo(-5, height * .74 + offset + Math.sin(phase) * 24)
      context.bezierCurveTo(width * .34, height * 1.27 + offset, width * .31, height * .22 + offset + Math.sin(phase + 1.5) * 38, width * .58, height * .34 + offset + Math.sin(phase + 2.2) * 28)
      context.bezierCurveTo(width * .78, height * .43 + offset, width * .78, height * .83 + offset + Math.cos(phase) * 36, width + 10, height * .2 + offset + Math.sin(phase + 3) * 28)
    }

    const tint = context.createLinearGradient(0, 0, width, height)
    tint.addColorStop(0, '#187fa500')
    tint.addColorStop(1, '#0d677e12')
    context.fillStyle = tint
    context.beginPath()
    curve(0)
    context.lineTo(width + 10, height)
    context.lineTo(-5, height)
    context.fill()

    for (let offset = -82; offset <= 150; offset += 13) {
      context.beginPath()
      curve(offset)
      context.strokeStyle = offset === 9 ? '#9ce8e2aa' : '#70c6d145'
      context.lineWidth = offset === 9 ? 1.5 : 1
      context.stroke()
    }
    const markerX = width * .82
    const markerY = height * .52 + Math.sin(phase + 1) * 12
    context.beginPath()
    context.arc(markerX, markerY, 13, 0, Math.PI * 2)
    context.strokeStyle = '#a6f3ebaa'
    context.stroke()
    context.beginPath()
    context.arc(markerX, markerY, 3.5, 0, Math.PI * 2)
    context.fillStyle = '#a6f3eb'
    context.fill()
  }
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = preference.matches, visible = true, frame = 0, last = 0, elapsed = 0
  function tick(now) {
    if (paused || !visible || document.hidden) { frame = 0; return }
    if (now - last >= 33) { elapsed += Math.min(now - last, 50); draw(elapsed); last = now }
    frame = requestAnimationFrame(tick)
  }
  function resume() { if (!frame && !paused && visible && !document.hidden) { last = performance.now(); frame = requestAnimationFrame(tick) } }
  preference.addEventListener('change', () => { paused = preference.matches; resume() })
  document.addEventListener('visibilitychange', resume)
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; resume() }).observe(canvas)
  new ResizeObserver(() => draw(elapsed)).observe(canvas)
  draw(); resume()

}

setup()
