// API tests: run with "npm test". Uses a temporary in-memory database.
process.env.DB_FILE = ':memory:';
process.env.JWT_SECRET = 'test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../server');
const { nextMonth } = require('../src/recurring');

let server, base, token, otherToken, food;

async function api(path, { method = 'GET', body, auth = token } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${auth}` }) },
    body: body && JSON.stringify(body),
  });
  const raw = await res.text();
  return { status: res.status, data: res.headers.get('content-type')?.includes('json') ? JSON.parse(raw) : raw };
}

const register = (email) => api('/api/auth/register',
  { method: 'POST', auth: null, body: { name: 'Test', email, password: 'password123' } });

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

test('register, login and protected routes', async () => {
  const res = await register('a@test.com');
  assert.strictEqual(res.status, 201);
  token = res.data.token;
  otherToken = (await register('b@test.com')).data.token;
  assert.strictEqual((await register('a@test.com')).status, 409);
  assert.strictEqual((await api('/api/transactions', { auth: null })).status, 401);
  assert.strictEqual((await api('/api/transactions', { auth: 'fake' })).status, 401);
  const bad = await api('/api/auth/login', { method: 'POST', body: { email: 'a@test.com', password: 'wrongpass' } });
  assert.strictEqual(bad.status, 401);
  const good = await api('/api/auth/login', { method: 'POST', body: { email: 'a@test.com', password: 'password123' } });
  assert.strictEqual(good.status, 200);
  food = (await api('/api/categories')).data.find((c) => c.name === 'Food').id;
});

test('transaction CRUD, validation and ownership', async () => {
  const body = { categoryId: food, amount: 250.5, date: '2026-03-10', note: 'Lunch' };
  for (const wrong of [{ amount: -5 }, { amount: 'abc' }, { date: '2026-02-30' }, { categoryId: 9999 }]) {
    const res = await api('/api/transactions', { method: 'POST', body: { ...body, ...wrong } });
    assert.strictEqual(res.status, 400);
  }
  const created = await api('/api/transactions', { method: 'POST', body });
  assert.strictEqual(created.status, 201);
  const url = `/api/transactions/${created.data.id}`;
  assert.strictEqual((await api(url, { method: 'DELETE', auth: otherToken })).status, 404);
  assert.strictEqual((await api('/api/transactions', { auth: otherToken })).data.length, 0);
  const updated = await api(url, { method: 'PUT', body: { ...body, amount: 300 } });
  assert.strictEqual(updated.data.amount, 300);
  assert.strictEqual((await api('/api/transactions?from=2026-04-01')).data.length, 0);
  assert.strictEqual((await api('/api/transactions?type=expense')).data.length, 1);
});

test('summaries, budget warning and CSV export', async () => {
  await api('/api/budget', { method: 'PUT', body: { budget: 100 } });
  const summary = (await api('/api/summary/monthly?month=2026-03')).data;
  assert.strictEqual(summary.expense, 300);
  assert.strictEqual(summary.balance, -300);
  assert.strictEqual(summary.overBudget, true);
  assert.strictEqual(summary.trend.length, 6);
  const byCategory = (await api('/api/summary/category?month=2026-03')).data;
  assert.deepStrictEqual({ ...byCategory[0] }, { category: 'Food', total: 300 });
  assert.match((await api('/api/transactions/export')).data, /"Food","300","Lunch"/);
});

test('recurring entries are added once and used categories are kept', async () => {
  assert.strictEqual(nextMonth('2026-01-31', 31), '2026-02-28');
  assert.strictEqual(nextMonth('2026-02-28', 31), '2026-03-31');
  assert.strictEqual(nextMonth('2026-12-15', 15), '2027-01-15');
  await api('/api/recurring', { method: 'POST', body: { categoryId: food, amount: 50, startDate: '2026-01-31' } });
  const apply = () => api('/api/recurring/apply', { method: 'POST', body: { today: '2026-03-31' } });
  assert.strictEqual((await apply()).data.added, 3);
  assert.strictEqual((await apply()).data.added, 0);
  assert.strictEqual((await api(`/api/categories/${food}`, { method: 'DELETE' })).status, 409);
});
