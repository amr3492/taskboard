const test = require('node:test');
const assert = require('node:assert');
const os = require('os'); const path = require('path');
const { createApp } = require('./server');

const server = createApp({ dataFile: path.join(os.tmpdir(), `tb-${Date.now()}.json`), secret: 't' }).listen(0);
const base = `http://localhost:${server.address().port}/api`;
const call = async (p, { method = 'GET', body, token } = {}) => {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: r.status, data: r.status === 204 ? null : await r.json() };
};
test.after(() => server.close());

async function user(email) {
  return (await call('/auth/register', { method: 'POST', body: { name: 'U', email, password: 'password1' } })).data.token;
}

test('auth validation and login', async () => {
  assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'a', email: 'x', password: 'password1' } })).data.error, 'email_invalid');
  assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'a', email: 'a@b.co', password: 'short' } })).data.error, 'password_short');
  await user('a@b.co');
  assert.strictEqual((await call('/auth/register', { method: 'POST', body: { name: 'a', email: 'a@b.co', password: 'password1' } })).status, 409);
  assert.strictEqual((await call('/auth/login', { method: 'POST', body: { email: 'a@b.co', password: 'wrongpass' } })).status, 401);
  assert.strictEqual((await call('/auth/login', { method: 'POST', body: { email: 'A@B.co', password: 'password1' } })).status, 200);
});

test('tasks require auth', async () => {
  assert.strictEqual((await call('/tasks')).status, 401);
});

test('task CRUD with labels, due date, priority', async () => {
  const token = await user('c@d.co');
  assert.strictEqual((await call('/tasks', { method: 'POST', token, body: { title: ' ' } })).data.error, 'title_required');
  const t = (await call('/tasks', { method: 'POST', token, body: { title: 'Ship', labels: ['Work', 'work', ' urgent '], dueDate: '2026-12-01', priority: 'high' } })).data;
  assert.deepStrictEqual(t.labels, ['work', 'urgent']);
  assert.strictEqual(t.priority, 'high');
  assert.strictEqual((await call(`/tasks/${t.id}`, { method: 'PATCH', token, body: { status: 'done', position: 5 } })).data.status, 'done');
  assert.strictEqual((await call(`/tasks/${t.id}`, { method: 'PATCH', token, body: { dueDate: 'tomorrow' } })).data.error, 'date_invalid');
  assert.strictEqual((await call(`/tasks/${t.id}`, { method: 'PATCH', token, body: { status: 'nope' } })).status, 400);
  assert.strictEqual((await call(`/tasks/${t.id}`, { method: 'DELETE', token })).status, 204);
  assert.strictEqual((await call('/tasks', { token })).data.length, 0);
});

test('users cannot see or change each other\'s tasks', async () => {
  const a = await user('e@f.co'), b = await user('g@h.co');
  const t = (await call('/tasks', { method: 'POST', token: a, body: { title: 'Private' } })).data;
  assert.strictEqual((await call('/tasks', { token: b })).data.length, 0);
  assert.strictEqual((await call(`/tasks/${t.id}`, { method: 'PATCH', token: b, body: { title: 'x' } })).status, 404);
  assert.strictEqual((await call(`/tasks/${t.id}`, { method: 'DELETE', token: b })).status, 404);
});

test('profile, password change, notes and label rename', async () => {
  const token = await user('p@q.co');
  assert.strictEqual((await call('/me', { token })).data.email, 'p@q.co');
  assert.strictEqual((await call('/me', { method: 'PATCH', token, body: { name: ' ' } })).status, 400);
  assert.strictEqual((await call('/me', { method: 'PATCH', token, body: { name: 'New' } })).data.name, 'New');
  assert.strictEqual((await call('/me/password', { method: 'POST', token, body: { current: 'bad', next: 'newpassword1' } })).status, 401);
  assert.strictEqual((await call('/me/password', { method: 'POST', token, body: { current: 'password1', next: 'short' } })).status, 400);
  assert.strictEqual((await call('/me/password', { method: 'POST', token, body: { current: 'password1', next: 'newpassword1' } })).status, 200);
  assert.strictEqual((await call('/auth/login', { method: 'POST', body: { email: 'p@q.co', password: 'newpassword1' } })).status, 200);
  const tk = (await call('/tasks', { method: 'POST', token, body: { title: 'A', labels: ['old'], notes: 'hello' } })).data;
  assert.strictEqual(tk.notes, 'hello');
  await call('/labels/rename', { method: 'POST', token, body: { from: 'old', to: 'new' } });
  assert.deepStrictEqual((await call('/tasks', { token })).data[0].labels, ['new']);
});
