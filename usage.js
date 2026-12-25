function clean(rows) {
  const seen = new Set()
  const records = []
  const counts = { duplicates: 0, renamed: 0, nullP95: 0, negativeCost: 0 }

  for (const row of rows) {
    const service = row.service.trim().toLowerCase()
    const { date, region, requests, errors, p95_ms, cost_usd } = row
    const key = JSON.stringify([date, service, region, requests, errors, p95_ms, cost_usd])
    if (seen.has(key)) {
      counts.duplicates++
      continue
    }
    seen.add(key)
    if (service !== row.service) counts.renamed++
    if (p95_ms === null) counts.nullP95++
    if (cost_usd < 0) counts.negativeCost++
    records.push({ ...row, service, cost_usd: Math.max(0, cost_usd) })
  }
  return { records, counts }
}

function summarize(rows) {
  let requests = 0, errors = 0, cents = 0, latency = 0, samples = 0
  for (const row of rows) {
    requests += row.requests
    errors += row.errors
    cents += Math.round(row.cost_usd * 100)
    if (row.p95_ms !== null) {
      latency += row.p95_ms
      samples++
    }
  }
  return {
    requests, errors, cost: cents / 100,
    errorRate: requests ? errors / requests * 100 : null,
    avgP95: samples ? latency / samples : null
  }
}

function dashboard(rows) {
  const end = rows.reduce((latest, r) => r.date > latest ? r.date : latest, '')
  const dates = Array.from({ length: 30 }, (_, i) =>
    new Date(Date.parse(end) - (29 - i) * 86400000).toISOString().slice(0, 10))
  const { records, counts } = clean(rows.filter(r => r.date >= dates[0]))

  function report(group) {
    const daily = dates.map(date => {
      const day = group.filter(r => r.date === date)
      return day.length ? summarize(day) : null
    })
    return { ...summarize(group), daily }
  }

  const services = [...new Set(records.map(r => r.service))].map(service => {
    const group = records.filter(r => r.service === service)
    const previous = summarize(group.filter(r => r.date >= dates[16] && r.date < dates[23])).errorRate
    const recent = summarize(group.filter(r => r.date >= dates[23])).errorRate
    const attention = previous !== null && recent !== null &&
      recent >= 2 * previous && recent - previous >= 0.5
    const stats = report(group)
    const missing = dates.filter((_, i) => !stats.daily[i])
    return { service, ...stats, previous, recent, attention, missing }
  }).sort((a, b) => b.requests - a.requests)

  return { dates, counts, overall: report(records), services }
}

module.exports = { clean, dashboard }
