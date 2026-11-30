const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const STATUSES = ['todo', 'doing', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const MAX_TITLE = 120;

function createApp({ dataFile = process.env.DATA_FILE || path.join(__dirname, 'data.json'), secret = process.env.JWT_SECRET || 'dev-secret-change-me' } = {}) {
  const load = () => { try { return JSON.parse(fs.readFileSync(dataFile, 'utf8')); } catch { return { users: [], tasks: [] }; } };
  const save = db => fs.writeFileSync(dataFile, JSON.stringify(db, null, 2));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  const app = express();
  app.use(express.json({ limit: '50kb' }));
  app.use(express.static(path.join(__dirname, 'public')));

  const auth = (req, res, next) => {
    try { req.userId = jwt.verify((req.headers.authorization || '').replace(/^Bearer /, ''), secret).id; next(); }
    catch { res.status(401).json({ error: 'auth_required' }); }
  };
  const token = u => jwt.sign({ id: u.id }, secret, { expiresIn: '14d' });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body || {};
    if (!name || !String(name).trim()) return res.status(400).json({ error: 'name_required' });
    if (!/^\S+@\S+\.\S+$/.test(email || '')) return res.status(400).json({ error: 'email_invalid' });
    if (!password || password.length < 8) return res.status(400).json({ error: 'password_short' });
    const db = load();
    if (db.users.some(u => u.email === email.toLowerCase())) return res.status(409).json({ error: 'email_taken' });
    const user = { id: uid(), name: String(name).trim(), email: email.toLowerCase(), hash: bcrypt.hashSync(password, 10) };
    db.users.push(user); save(db);
    res.status(201).json({ token: token(user), user: { name: user.name, email: user.email } });
  });
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const user = load().users.find(u => u.email === String(email || '').trim().toLowerCase());
    if (!user || !bcrypt.compareSync(String(password || ''), user.hash)) return res.status(401).json({ error: 'bad_credentials' });
    res.json({ token: token(user), user: { name: user.name, email: user.email } });
  });

  const me = (req, res, next) => {
    const user = load().users.find(u => u.id === req.userId);
    if (!user) return res.status(401).json({ error: 'auth_required' });
    req.user = user; next();
  };
  app.get('/api/me', auth, me, (req, res) => res.json({ name: req.user.name, email: req.user.email }));
  app.patch('/api/me', auth, me, (req, res) => {
    const name = String((req.body || {}).name || '').trim();
    if (!name) return res.status(400).json({ error: 'name_required' });
    const db = load(); db.users.find(u => u.id === req.userId).name = name; save(db);
    res.json({ name, email: req.user.email });
  });
  app.post('/api/me/password', auth, me, (req, res) => {
    const { current, next } = req.body || {};
    if (!bcrypt.compareSync(String(current || ''), req.user.hash)) return res.status(401).json({ error: 'bad_credentials' });
    if (!next || next.length < 8) return res.status(400).json({ error: 'password_short' });
    const db = load(); db.users.find(u => u.id === req.userId).hash = bcrypt.hashSync(next, 10); save(db);
    res.json({ ok: true });
  });
  app.post('/api/labels/rename', auth, (req, res) => {
    const from = String((req.body || {}).from || '').toLowerCase(), to = String((req.body || {}).to || '').trim().toLowerCase().slice(0, 20);
    if (!from) return res.status(400).json({ error: 'label_invalid' });
    const db = load();
    for (const t of db.tasks) if (t.userId === req.userId) t.labels = [...new Set(t.labels.map(l => l === from ? to : l).filter(Boolean))];
    save(db); res.json({ ok: true });
  });

  function parseTask(body, partial) {
    const out = {};
    if (!partial || body.title !== undefined) {
      const t = String(body.title || '').trim();
      if (!t) return { error: 'title_required' };
      if (t.length > MAX_TITLE) return { error: 'title_long' };
      out.title = t;
    }
    if (body.status !== undefined) { if (!STATUSES.includes(body.status)) return { error: 'status_invalid' }; out.status = body.status; }
    if (body.priority !== undefined) { if (!PRIORITIES.includes(body.priority)) return { error: 'priority_invalid' }; out.priority = body.priority; }
    if (body.dueDate !== undefined) {
      if (body.dueDate !== null && body.dueDate !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)) return { error: 'date_invalid' };
      out.dueDate = body.dueDate || null;
    }
    if (body.labels !== undefined) {
      if (!Array.isArray(body.labels)) return { error: 'labels_invalid' };
      out.labels = [...new Set(body.labels.map(l => String(l).trim().toLowerCase()).filter(Boolean))].slice(0, 5).map(l => l.slice(0, 20));
    }
    if (body.notes !== undefined) out.notes = String(body.notes).slice(0, 2000);
    if (body.position !== undefined) out.position = Number(body.position) || 0;
    return { value: out };
  }

  app.get('/api/tasks', auth, (req, res) => {
    res.json(load().tasks.filter(t => t.userId === req.userId).sort((a, b) => a.position - b.position));
  });
  app.post('/api/tasks', auth, (req, res) => {
    const { value, error } = parseTask(req.body || {}, false);
    if (error) return res.status(400).json({ error });
    const db = load();
    const mine = db.tasks.filter(t => t.userId === req.userId);
    const task = { id: uid(), userId: req.userId, status: 'todo', priority: 'medium', dueDate: null, labels: [], notes: '', position: mine.length ? Math.max(...mine.map(t => t.position)) + 1 : 0, createdAt: new Date().toISOString(), ...value };
    db.tasks.push(task); save(db);
    res.status(201).json(task);
  });
  app.patch('/api/tasks/:id', auth, (req, res) => {
    const db = load();
    const task = db.tasks.find(t => t.id === req.params.id && t.userId === req.userId);
    if (!task) return res.status(404).json({ error: 'not_found' });
    const { value, error } = parseTask(req.body || {}, true);
    if (error) return res.status(400).json({ error });
    Object.assign(task, value); save(db);
    res.json(task);
  });
  app.delete('/api/tasks/:id', auth, (req, res) => {
    const db = load();
    const n = db.tasks.length;
    db.tasks = db.tasks.filter(t => !(t.id === req.params.id && t.userId === req.userId));
    if (db.tasks.length === n) return res.status(404).json({ error: 'not_found' });
    save(db); res.status(204).end();
  });
  return app;
}

module.exports = { createApp };
if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`Taskboard on http://localhost:${port}`));
}
