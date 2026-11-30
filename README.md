# Taskboard

Kanban task manager with accounts. Express REST API + vanilla JavaScript (ES modules) frontend, no build step.

## Pages (hash routes, all in `public/app.js`)
| Route | Page |
|---|---|
| `#/login` | Log in |
| `#/register` | Create account |
| `#/` | Board: add/edit tasks, search, filters, drag and drop |
| `#/calendar` | Month calendar of due dates, plus tasks without a due date |
| `#/task/:id` | Task details: status, priority, due date, labels, notes |
| `#/labels` | Labels with task counts and rename |
| `#/stats` | Totals, completion %, overdue count, bars by status and priority |
| `#/settings` | Profile name, change password, export tasks as JSON |

## Features
- Register / login (bcrypt password hashing, JWT). Every user only sees their own tasks.
- Tasks with priority, due date (overdue highlight), labels, search and label/priority filters
- Drag and drop between columns, plus a keyboard-accessible "Move to" menu
- Dark / light theme (follows system preference), English and Arabic with full RTL layout
- Accessible: labels on all controls, skip link, focus styles, aria-live announcements, reduced-motion support
- Responsive down to phone width

## Run
    npm install
    npm start          # http://localhost:3000
    npm test

Environment: `PORT`, `DATA_FILE` (JSON storage path), `JWT_SECRET` (set a long random value outside local demos).

## API (all `/api/tasks*` need `Authorization: Bearer <token>`)
| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/register | `{name,email,password>=8}` |
| POST | /api/auth/login | `{email,password}` |
| GET/POST | /api/tasks | create: `{title, priority, dueDate, labels[]}` |
| PATCH/DELETE | /api/tasks/:id | partial update, incl. `status`, `notes`, `position` |
| GET/PATCH | /api/me | profile |
| POST | /api/me/password | `{current,next}` |
| POST | /api/labels/rename | `{from,to}` |

Storage is a JSON file, fine for a demo; swap in a database for real use.

## Project structure
    server.js        Express app: auth routes, task routes, validation, JSON-file storage, serves /public
    server.test.js   Backend tests (node --test): auth, validation, CRUD, user isolation
    public/
      index.html     Page shell (loads app.js as an ES module)
      app.js         All UI: login/register view, board view, task form, filters, drag and drop, theme, API calls
      i18n.js        English and Arabic text, language switch, sets dir="rtl" for Arabic
      style.css      Light/dark theme variables, layout, responsive rules
    data.json        Created at runtime (users + tasks). Git-ignored.
Flow: browser -> fetch /api/... with JWT -> server.js checks the token, reads/writes data.json -> JSON back -> app.js re-renders.
