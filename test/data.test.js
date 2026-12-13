const test = require('node:test');
const assert = require('node:assert/strict');
const { cleanRows, rows, services, getDashboard } = require('../src/data');

test('normalizes service names and drops duplicate service-days', () => {
  const cleaned = cleanRows([
    { date: '2026-10-01', service: 'Payments-API', requests: 12, errors: 1, p95_ms: null, cost_usd: 1 },
    { date: '2026-10-01', service: 'payments-api', requests: 12, errors: 1, p95_ms: null, cost_usd: 1 },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].service, 'payments-api');
  assert.equal(cleaned[0].p95_ms, null);
});

test('dashboard aggregates selected services and date range', () => {
  const view = getDashboard({ service: 'auth-api', from: '2026-10-01', to: '2026-10-02' });
  assert.equal(view.rows.length, 2);
  assert.equal(view.summary.days, 2);
  assert.equal(view.summary.requests, view.rows.reduce((n, row) => n + row.requests, 0));
  assert.equal(view.trend.length, 2);
});

test('source cleanup leaves eight services and thirty dates', () => {
  assert.equal(services.length, 8);
  assert.equal(new Set(rows.map(row => row.date)).size, 30);
  assert.ok(rows.every(row => row.service === row.service.toLowerCase()));
});
