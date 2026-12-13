const fs = require('node:fs');
const path = require('node:path');

const sourceRows = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'service-usage.json'), 'utf8'));

function cleanRows(rows) {
  const seen = new Set();
  return rows.flatMap((row) => {
    if (!row || typeof row !== 'object') return [];
    const date = typeof row.date === 'string' ? row.date.trim() : '';
    const service = typeof row.service === 'string' ? row.service.trim().toLowerCase() : '';
    const requests = Number(row.requests);
    const errors = Number(row.errors);
    const cost = Number(row.cost_usd);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !service || !Number.isFinite(requests) || !Number.isFinite(errors)) return [];
    const key = `${date}|${service}`;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ date, service, region: row.region || 'unknown', requests, errors,
      p95_ms: row.p95_ms !== null && row.p95_ms !== undefined && Number.isFinite(Number(row.p95_ms)) ? Number(row.p95_ms) : null,
      cost_usd: Number.isFinite(cost) ? cost : 0 }];
  });
}

const rows = cleanRows(sourceRows).sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
const services = [...new Set(rows.map((row) => row.service))].sort();
const dates = [...new Set(rows.map((row) => row.date))].sort();

function getDashboard({ service = 'all', from, to, q = '' } = {}) {
  const filtered = rows.filter((row) =>
    (service === 'all' || row.service === service) &&
    (!from || row.date >= from) && (!to || row.date <= to) &&
    (!q || row.service.includes(q.toLowerCase()) || row.region.toLowerCase().includes(q.toLowerCase()))
  );
  const requests = filtered.reduce((sum, row) => sum + row.requests, 0);
  const errors = filtered.reduce((sum, row) => sum + row.errors, 0);
  const cost = filtered.reduce((sum, row) => sum + row.cost_usd, 0);
  const latencyRows = filtered.filter((row) => row.p95_ms !== null);
  const avgP95 = latencyRows.length ? latencyRows.reduce((sum, row) => sum + row.p95_ms, 0) / latencyRows.length : null;
  const byDay = new Map();
  for (const row of filtered) {
    const day = byDay.get(row.date) || { date: row.date, requests: 0, errors: 0, cost_usd: 0 };
    day.requests += row.requests; day.errors += row.errors; day.cost_usd += row.cost_usd;
    byDay.set(row.date, day);
  }
  const trend = [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
  const byService = services.map((name) => {
    const serviceRows = filtered.filter((row) => row.service === name);
    const req = serviceRows.reduce((sum, row) => sum + row.requests, 0);
    const err = serviceRows.reduce((sum, row) => sum + row.errors, 0);
    return { service: name, requests: req, errors: err, error_rate: req ? err / req : 0,
      cost_usd: serviceRows.reduce((sum, row) => sum + row.cost_usd, 0),
      avg_p95_ms: serviceRows.filter((r) => r.p95_ms !== null).length ? serviceRows.filter((r) => r.p95_ms !== null).reduce((s, r) => s + r.p95_ms, 0) / serviceRows.filter((r) => r.p95_ms !== null).length : null };
  }).filter((item) => item.requests > 0).sort((a, b) => b.error_rate - a.error_rate);
  return { rows: filtered, summary: { requests, errors, error_rate: requests ? errors / requests : 0, cost_usd: cost,
    avg_p95_ms: avgP95, days: trend.length, services: new Set(filtered.map((r) => r.service)).size }, trend, by_service: byService };
}

module.exports = { cleanRows, rows, services, dates, getDashboard };
