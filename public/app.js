const $ = selector => document.querySelector(selector)
const number = n => n.toLocaleString('en-US')
const money = n => n.toLocaleString('en-US', {style: 'currency', currency: 'USD'})
const percent = n => n == null ? '—' : n.toFixed(2) + '%'
const date = day => new Date(day).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC'
})

// Break the line at missing dates. Each chart scales to its own daily range.
function sparkline(days, key) {
  const values = days.map(d => d?.[key])
  const valid = values.filter(v => v != null)
  if (!valid.length) return ''
  const min = Math.min(...valid)
  const span = Math.max(...valid) - min
  const points = values.map((v, i) => {
    if (v == null) return ''
    const y = span ? 41 - 36 * (v - min) / span : 23
    return (values[i-1] == null ? 'M' : 'L') + i * 5 + ' ' + y
  }).join(' ')
  return `<svg class="spark" viewBox="0 0 145 46" aria-hidden="true"><path d="${points}"/></svg>`
}

function render(data, selected = '') {
  for (const button of $('#filters').children) {
    button.setAttribute('aria-pressed', button.value === selected)
  }
  const rows = data.services.filter(s => !selected || s.service === selected)
  rows.sort((a, b) => (b.errorRate ?? -1) - (a.errorRate ?? -1))
  const stats = selected ? rows[0] : data.overall
  $('#metrics').innerHTML = [
    ['requests', 'Total Requests', number],
    ['errorRate', 'Error Rate %', percent],
    ['cost', 'Total Cost', money]
  ].map(([key, title, format]) => `
    <article>
      <strong>${format(stats[key])}</strong>
      ${title}
      ${sparkline(stats.daily, key)}
    </article>`).join('')

  const alert = $('#alert')
  alert.replaceChildren()
  const flagged = rows.filter(s => s.attention)
  alert.hidden = !flagged.length
  for (const s of flagged) {
    const line = document.createElement('div')
    line.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24">
      <path d="M12 3 1 21h22L12 3zm0 6v5m0 3v.3"/></svg><span><b></b></span>`
    const multiple = s.previous > 0 ? ' ' + Math.round(s.recent / s.previous) + 'x' : ''
    line.querySelector('b').textContent = `${s.service} errors up${multiple}`
    const recent = Number(s.recent.toFixed(2)) + '%'
    line.querySelector('span').append(` in the last 7 days (${percent(s.previous)} → ${recent})`)
    alert.append(line)
  }

  $('tbody').replaceChildren()
  for (const s of rows) {
    const tr = $('tbody').insertRow()
    tr.insertCell().textContent = s.service
    const latency = s.avgP95 == null ? '—' : number(Math.round(s.avgP95)) + ' ms'
    for (const value of [number(s.requests), number(s.errors), percent(s.errorRate), latency, money(s.cost)]) {
      tr.insertCell().textContent = value
    }
    if (s.errorRate != null) {
      tr.cells[3].dataset.level = s.errorRate < 0.5 ? 'low' : s.errorRate <= 1 ? 'medium' : 'high'
    }
  }
}

async function init() {
  const response = await fetch('/api/usage')
  if (!response.ok) throw new Error(response.status)
  const data = await response.json()
  const { dates, services, counts } = data
  $('#range span').textContent = date(dates[0]) + ' – ' + date(dates.at(-1)) + ', ' + dates.at(-1).slice(0,4)
  for (const name of ['', ...services.map(s => s.service).sort()]) {
    const button = document.createElement('button')
    button.value = name
    button.textContent = name || 'All'
    button.onclick = () => render(data, name)
    $('#filters').append(button)
  }
  const notes = [
    `Duplicate rows removed (${counts.duplicates})`,
    `Names normalized (${counts.renamed})`,
    `Null p95 values skipped (${counts.nullP95})`,
    `Negative costs excluded (${counts.negativeCost})`,
    ...services.flatMap(s => s.missing.map(day => `${s.service} missing ${date(day)}`))
  ]
  for (const note of notes) {
    const item = document.createElement('li')
    item.textContent = note
    $('#notes').append(item)
  }
  render(data)
  $('#status').hidden = true
  $('#dashboard').hidden = false
}

init().catch(error => {
  console.error(error)
  $('#status').textContent = 'Could not load usage. Check the server and reload.'
})
