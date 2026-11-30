import { t, err, getLang, setLang } from './i18n.js';

const app = document.getElementById('app');
const live = document.getElementById('live');
const COLUMNS = ['todo', 'doing', 'done'];

const state = {
  token: localStorage.getItem('token'),
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  tasks: [],
  filters: { q: '', label: '', priority: '' },
  editing: null,
  monthOffset: 0,
  flash: '',
  error: '',
};

// ---------- helpers
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = v;
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}
const announce = msg => { live.textContent = ''; setTimeout(() => (live.textContent = msg), 50); };

async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(state.token && { Authorization: `Bearer ${state.token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw new Error('network'); }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && state.token) logout();
    throw new Error(data.error || (res.status >= 500 ? 'server_down' : 'generic'));
  }
  return data;
}

function setTheme(theme) { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme); }
setTheme(localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
setLang(getLang());

function logout() {
  state.token = null; state.user = null; state.tasks = [];
  localStorage.removeItem('token'); localStorage.removeItem('user');
  render();
}

const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => new Intl.DateTimeFormat(getLang(), { dateStyle: 'medium' }).format(new Date(d + 'T00:00:00'));

// ---------- auth view
function authView() {
  const reg = (location.hash === '#/register');
  const form = h('form', { class: 'card auth', onSubmit: async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try {
      const data = await api(`/auth/${reg ? 'register' : 'login'}`, { method: 'POST', body: f });
      state.token = data.token; state.user = data.user; state.error = '';
      localStorage.setItem('token', data.token); localStorage.setItem('user', JSON.stringify(data.user));
      await loadTasks(); render();
    } catch (ex) { state.error = err(ex.message); render(); }
  } },
    h('h1', {}, t('appName')),
    h('h2', {}, reg ? t('register') : t('login')),
    reg && h('label', {}, t('name'), h('input', { name: 'name', required: true, autocomplete: 'name' })),
    h('label', {}, t('email'), h('input', { name: 'email', type: 'email', required: true, autocomplete: 'email' })),
    h('label', {}, t('password'), h('input', { name: 'password', type: 'password', required: true, minlength: reg ? 8 : false, autocomplete: reg ? 'new-password' : 'current-password' })),
    state.error && h('p', { class: 'error', role: 'alert' }, state.error),
    h('button', { class: 'primary' }, reg ? t('register') : t('login')),
    h('p', { class: 'muted' }, reg ? t('haveAccount') : t('noAccount'), ' ',
      h('button', { type: 'button', class: 'link', onClick: () => { state.error = ''; location.hash = reg ? '#/login' : '#/register'; } }, reg ? t('login') : t('register'))),
  );
  return h('main', { class: 'center' }, topControls(false), form);
}

function topControls(withLogout) {
  return h('div', { class: 'controls' },
    h('button', { class: 'icon', 'aria-label': t('theme'), title: t('theme'), onClick: () => { setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'); render(); } }, document.documentElement.dataset.theme === 'dark' ? '☀' : '☾'),
    h('select', { 'aria-label': t('language'), onChange: e => { setLang(e.target.value); render(); } },
      h('option', { value: 'en', selected: getLang() === 'en' }, 'English'), h('option', { value: 'ar', selected: getLang() === 'ar' }, 'العربية')),
    withLogout && h('button', { onClick: logout }, t('logout')),
  );
}

// ---------- board
async function loadTasks() { state.tasks = await api('/tasks'); }

function visibleTasks() {
  const { q, label, priority } = state.filters;
  return state.tasks.filter(x =>
    (!q || x.title.toLowerCase().includes(q.toLowerCase()) || x.labels.some(l => l.includes(q.toLowerCase()))) &&
    (!label || x.labels.includes(label)) && (!priority || x.priority === priority));
}

async function update(id, patch, msg) {
  try {
    const updated = await api(`/tasks/${id}`, { method: 'PATCH', body: patch });
    state.tasks = state.tasks.map(x => x.id === id ? updated : x);
    if (msg) announce(msg);
    render();
  } catch (ex) { state.error = err(ex.message); render(); }
}

function card(task) {
  const overdue = task.dueDate && task.dueDate < today() && task.status !== 'done';
  return h('li', { class: `task p-${task.priority}`, draggable: 'true', 'data-id': task.id,
    onDragstart: e => { e.dataTransfer.setData('text/plain', task.id); e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('dragging'); },
    onDragend: e => e.currentTarget.classList.remove('dragging') },
    h('a', { class: 'title', href: `#/task/${task.id}` }, task.title),
    h('div', { class: 'meta' },
      h('span', { class: `badge ${task.priority}` }, t(task.priority)),
      task.dueDate && h('span', { class: `due ${overdue ? 'overdue' : ''}` }, (overdue ? t('overdue') + ' · ' : '') + fmtDate(task.dueDate)),
      ...task.labels.map(l => h('span', { class: 'label' }, '#' + l))),
    h('div', { class: 'actions' },
      h('select', { 'aria-label': `${t('moveTo')}: ${task.title}`, onChange: e => update(task.id, { status: e.target.value }, `${t('movedTo')} ${t(e.target.value)}`) },
        ...COLUMNS.map(c => h('option', { value: c, selected: c === task.status }, `${t('moveTo')}: ${t(c)}`))),
      h('button', { class: 'link', onClick: () => { state.editing = task.id; render(); } }, t('edit')),
      h('button', { class: 'link danger', onClick: async () => { await api(`/tasks/${task.id}`, { method: 'DELETE' }); state.tasks = state.tasks.filter(x => x.id !== task.id); announce(t('deleted')); render(); } }, t('delete'))));
}

function column(status, tasks) {
  const items = tasks.filter(x => x.status === status);
  return h('section', { class: 'column', 'aria-labelledby': `h-${status}`,
    onDragover: e => { e.preventDefault(); e.currentTarget.classList.add('over'); },
    onDragleave: e => e.currentTarget.classList.remove('over'),
    onDrop: e => { e.preventDefault(); e.currentTarget.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); const tk = state.tasks.find(x => x.id === id); if (tk && tk.status !== status) update(id, { status }, `${t('movedTo')} ${t(status)}`); } },
    h('h2', { id: `h-${status}` }, t(status), h('span', { class: 'count' }, items.length)),
    items.length ? h('ul', {}, items.map(card)) : h('p', { class: 'muted empty' }, t('empty')));
}

function taskForm(task) {
  const editing = !!task;
  return h('form', { class: 'card newtask', onSubmit: async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const body = { title: f.title, priority: f.priority, dueDate: f.dueDate || null, labels: f.labels.split(',') };
    try {
      if (editing) { const u = await api(`/tasks/${task.id}`, { method: 'PATCH', body }); state.tasks = state.tasks.map(x => x.id === task.id ? u : x); state.editing = null; announce(t('saved')); }
      else { state.tasks.push(await api('/tasks', { method: 'POST', body })); announce(t('added')); }
      state.error = ''; render();
    } catch (ex) { state.error = err(ex.message); render(); }
  } },
    h('label', { class: 'grow' }, t(editing ? 'edit' : 'addTask'), h('input', { name: 'title', required: true, maxlength: 120, placeholder: t('placeholder'), value: task?.title ?? '', autofocus: editing })),
    h('label', {}, t('priority'), h('select', { name: 'priority' }, ...['low', 'medium', 'high'].map(p => h('option', { value: p, selected: (task?.priority ?? 'medium') === p }, t(p))))),
    h('label', {}, t('due'), h('input', { name: 'dueDate', type: 'date', value: task?.dueDate ?? '' })),
    h('label', {}, t('labels'), h('input', { name: 'labels', value: task?.labels.join(', ') ?? '' })),
    h('button', { class: 'primary' }, editing ? t('save') : t('add')),
    editing && h('button', { type: 'button', onClick: () => { state.editing = null; render(); } }, t('cancel')));
}

function navBar() {
  const items = [['#/', 'nav_board'], ['#/calendar', 'nav_calendar'], ['#/labels', 'nav_labels'], ['#/stats', 'nav_stats'], ['#/settings', 'nav_settings']];
  const cur = location.hash || '#/';
  return h('nav', { 'aria-label': 'Main' }, ...items.map(([href, key]) => h('a', { href, 'aria-current': cur === href ? 'page' : false }, t(key))));
}

function shell(...content) {
  return h('main', {},
    h('header', {}, h('h1', {}, t('appName')), h('span', { class: 'muted' }, state.user?.name), topControls(true)),
    navBar(), ...content);
}

function boardView() {
  const allLabels = [...new Set(state.tasks.flatMap(x => x.labels))].sort();
  const f = state.filters;
  const filters = h('div', { class: 'filters' },
    h('input', { type: 'search', 'aria-label': t('search'), placeholder: t('search'), value: f.q, onInput: e => { f.q = e.target.value; render(true); } }),
    h('select', { 'aria-label': t('allLabels'), onChange: e => { f.label = e.target.value; render(); } }, h('option', { value: '' }, t('allLabels')), ...allLabels.map(l => h('option', { value: l, selected: f.label === l }, '#' + l))),
    h('select', { 'aria-label': t('allPriorities'), onChange: e => { f.priority = e.target.value; render(); } }, h('option', { value: '' }, t('allPriorities')), ...['low', 'medium', 'high'].map(p => h('option', { value: p, selected: f.priority === p }, t(p)))));
  const editingTask = state.tasks.find(x => x.id === state.editing);
  const tasks = visibleTasks();
  return shell(
    taskForm(editingTask),
    state.error && h('p', { class: 'error', role: 'alert' }, state.error),
    filters, h('p', { class: 'muted hint' }, t('dropHint')),
    h('div', { class: 'board' }, ...COLUMNS.map(c => column(c, tasks))));
}

function calendarView() {
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + state.monthOffset);
  const y = base.getFullYear(), m = base.getMonth();
  const days = new Date(y, m + 1, 0).getDate(), first = (base.getDay() + 6) % 7; // Monday first
  const pad = n => String(n).padStart(2, '0');
  const cells = [];
  for (let i = 0; i < first; i++) cells.push(h('div', { class: 'cell blank' }));
  for (let d = 1; d <= days; d++) {
    const iso = `${y}-${pad(m + 1)}-${pad(d)}`;
    const ts = state.tasks.filter(x => x.dueDate === iso);
    cells.push(h('div', { class: `cell ${iso === today() ? 'today' : ''}` }, h('span', { class: 'day' }, d),
      ...ts.map(x => h('a', { class: `chip p-${x.priority} ${x.status === 'done' ? 'is-done' : ''}`, href: `#/task/${x.id}` }, x.title))));
  }
  const noDue = state.tasks.filter(x => !x.dueDate);
  return shell(h('div', { class: 'card' },
    h('div', { class: 'cal-head' },
      h('button', { 'aria-label': t('prevMonth'), onClick: () => { state.monthOffset--; render(); } }, '‹'),
      h('h2', {}, new Intl.DateTimeFormat(getLang(), { month: 'long', year: 'numeric' }).format(base)),
      h('button', { 'aria-label': t('nextMonth'), onClick: () => { state.monthOffset++; render(); } }, '›')),
    h('div', { class: 'cal' }, ...cells)),
    noDue.length ? h('div', { class: 'card' }, h('h2', {}, t('noDue')), h('ul', {}, noDue.map(x => h('li', {}, h('a', { href: `#/task/${x.id}` }, x.title)))))  : null);
}

function taskView(id) {
  const task = state.tasks.find(x => x.id === id);
  if (!task) return shell(h('p', { class: 'muted' }, t('notFound')), h('a', { href: '#/' }, t('back')));
  return shell(h('form', { class: 'card detail', onSubmit: async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try {
      const u = await api(`/tasks/${id}`, { method: 'PATCH', body: { title: f.title, status: f.status, priority: f.priority, dueDate: f.dueDate || null, labels: f.labels.split(','), notes: f.notes } });
      state.tasks = state.tasks.map(x => x.id === id ? u : x); state.error = ''; announce(t('saved')); render();
    } catch (ex) { state.error = err(ex.message); render(); }
  } },
    h('h2', {}, t('details')),
    h('label', {}, t('addTask'), h('input', { name: 'title', required: true, maxlength: 120, value: task.title })),
    h('div', { class: 'row' },
      h('label', {}, t('status'), h('select', { name: 'status' }, ...COLUMNS.map(c => h('option', { value: c, selected: c === task.status }, t(c))))),
      h('label', {}, t('priority'), h('select', { name: 'priority' }, ...['low', 'medium', 'high'].map(p => h('option', { value: p, selected: p === task.priority }, t(p))))),
      h('label', {}, t('due'), h('input', { name: 'dueDate', type: 'date', value: task.dueDate ?? '' }))),
    h('label', {}, t('labels'), h('input', { name: 'labels', value: task.labels.join(', ') })),
    h('label', {}, t('notes'), h('textarea', { name: 'notes', rows: 6, maxlength: 2000 }, task.notes || '')),
    h('p', { class: 'muted' }, `${t('created')}: ${fmtDate(task.createdAt.slice(0, 10))}`),
    state.error && h('p', { class: 'error', role: 'alert' }, state.error),
    h('div', { class: 'row' }, h('button', { class: 'primary' }, t('save')), h('a', { class: 'btn', href: '#/' }, t('back')))));
}

function labelsView() {
  const counts = {};
  for (const x of state.tasks) for (const l of x.labels) counts[l] = (counts[l] || 0) + 1;
  const names = Object.keys(counts).sort();
  return shell(h('div', { class: 'card' }, h('h2', {}, t('nav_labels')),
    names.length ? h('ul', { class: 'labels' }, names.map(l => h('li', {},
      h('span', { class: 'label' }, '#' + l), h('span', { class: 'muted' }, `${counts[l]} ${t('tasksCount')}`),
      h('form', { class: 'inline', onSubmit: async e => {
        e.preventDefault();
        const to = new FormData(e.target).get('to');
        try { await api('/labels/rename', { method: 'POST', body: { from: l, to } }); await loadTasks(); announce(t('labelRenamed')); render(); } catch (ex) { state.error = err(ex.message); render(); }
      } }, h('input', { name: 'to', 'aria-label': `${t('newName')}: ${l}`, placeholder: t('newName'), maxlength: 20, required: true }), h('button', {}, t('renameLabel')))))) : h('p', { class: 'muted' }, t('noLabels'))));
}

function statsView() {
  const all = state.tasks, n = all.length;
  const doneN = all.filter(x => x.status === 'done').length;
  const over = all.filter(x => x.dueDate && x.dueDate < today() && x.status !== 'done').length;
  const stat = (label, val) => h('div', { class: 'card stat' }, h('span', { class: 'muted' }, label), h('strong', {}, val));
  const bars = (title, keys, get) => h('div', { class: 'card' }, h('h2', {}, title), ...keys.map(k => {
    const c = all.filter(x => get(x) === k).length;
    return h('div', { class: 'bar-row' }, h('span', {}, t(k)), h('div', { class: 'bar', role: 'img', 'aria-label': `${t(k)}: ${c}` }, h('div', { style: `width:${n ? (c / n) * 100 : 0}%` })), h('span', {}, c));
  }));
  return shell(h('div', { class: 'stats' }, stat(t('total'), n), stat(t('completion'), n ? Math.round((doneN / n) * 100) + '%' : '0%'), stat(t('overdueCount'), over)),
    h('div', { class: 'two' }, bars(t('byStatus'), COLUMNS, x => x.status), bars(t('byPriority'), ['high', 'medium', 'low'], x => x.priority)));
}

function settingsView() {
  const msg = state.flash ? h('p', { class: 'ok', role: 'status' }, state.flash) : null;
  return shell(msg,
    h('form', { class: 'card form', onSubmit: async e => {
      e.preventDefault();
      try { state.user = await api('/me', { method: 'PATCH', body: Object.fromEntries(new FormData(e.target)) }); localStorage.setItem('user', JSON.stringify(state.user)); state.flash = t('profileSaved'); state.error = ''; } catch (ex) { state.error = err(ex.message); }
      render();
    } }, h('h2', {}, t('profile')), h('label', {}, t('name'), h('input', { name: 'name', required: true, value: state.user?.name ?? '' })), h('label', {}, t('email'), h('input', { value: state.user?.email ?? '', disabled: true })), h('button', { class: 'primary' }, t('save'))),
    h('form', { class: 'card form', onSubmit: async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      try { await api('/me/password', { method: 'POST', body: { current: f.current, next: f.next } }); state.flash = t('passwordChanged'); state.error = ''; } catch (ex) { state.error = err(ex.message); }
      render();
    } }, h('h2', {}, t('changePassword')),
      h('label', {}, t('currentPassword'), h('input', { name: 'current', type: 'password', required: true, autocomplete: 'current-password' })),
      h('label', {}, t('newPassword'), h('input', { name: 'next', type: 'password', required: true, minlength: 8, autocomplete: 'new-password' })),
      state.error && h('p', { class: 'error', role: 'alert' }, state.error), h('button', { class: 'primary' }, t('save'))),
    h('div', { class: 'card' }, h('button', { onClick: () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(state.tasks, null, 2)], { type: 'application/json' })), download: 'tasks.json' });
      a.click(); URL.revokeObjectURL(a.href);
    } }, t('exportData'))));
}

function currentView() {
  const hash = location.hash || '#/';
  if (!state.token) return authView();
  if (hash.startsWith('#/task/')) return taskView(hash.slice(7));
  switch (hash) {
    case '#/calendar': return calendarView();
    case '#/labels': return labelsView();
    case '#/stats': return statsView();
    case '#/settings': return settingsView();
    default: return boardView();
  }
}

window.addEventListener('hashchange', () => { state.error = ''; state.flash = ''; render(); });

function render(keepSearchFocus) {
  const hadFocus = keepSearchFocus && document.activeElement?.type === 'search';
  const pos = hadFocus ? document.activeElement.selectionStart : 0;
  app.replaceChildren(currentView());
  if (hadFocus) { const s = app.querySelector('input[type=search]'); s.focus(); s.setSelectionRange(pos, pos); }
  document.title = t('appName');
}

(async () => {
  if (state.token) { try { await loadTasks(); } catch { /* logout handled in api() */ } }
  render();
})();
