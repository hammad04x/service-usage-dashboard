const test = require('node:test')
const assert = require('node:assert/strict')
const { clean, dashboard } = require('./usage')

const row = {
  service: 'Payments-API', date: '2026-10-30', region: 'ap-south-1',
  requests: 100, errors: 3, p95_ms: 90, cost_usd: 4
}

test('merges case variants and removes only matching measurements', () => {
  const { records, counts } = clean([
    row, { ...row, service: 'payments-api' }, { ...row, requests: 200 }
  ])
  assert.deepEqual(records.map(r => r.service), ['payments-api', 'payments-api'])
  assert.deepEqual(records.map(r => r.requests), [100, 200])
  assert.equal(counts.duplicates, 1)
})

test('keeps traffic with invalid cost and null latency, leaving calendar gaps', () => {
  const { services: [s] } = dashboard([
    row, { ...row, date: '2026-10-22', errors: 1, p95_ms: null, cost_usd: -5 }
  ])
  assert.equal(s.cost, 4)
  assert.equal(s.avgP95, 90)
  assert.equal(s.requests, 200)
  assert.equal(s.errorRate, 2)
  assert.equal(s.missing.length, 28)
  assert.equal(s.daily[28], null)
  assert.equal(s.attention, true)
})
