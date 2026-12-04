// Node Todo App — Jenkins CI/CD with GitHub Integration
// Plain Node.js http server, no external dependencies.
// GET  /            -> todo list page (HTML form)
// GET  /health      -> {"status":"ok"} (used by Jenkins Test stage)
// GET  /api/todos   -> JSON list of todos
// POST /api/todos   -> { "title": "..." } adds a todo
// DELETE /api/todos/:id -> removes a todo
const http = require('http');
const { URL } = require('url');

const PORT = process.env.PORT || 8000;

let todos = [
  { id: 1, title: 'Learn Jenkins pipelines', done: false },
  { id: 2, title: 'Dockerize this app', done: false },
];
let nextId = 3;

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function page() {
  const items = todos.map((t) =>
    `<li>${t.done ? '<s>' : ''}${escapeHtml(t.title)}${t.done ? '</s>' : ''} ` +
    `<form style="display:inline" method="post" action="/toggle/${t.id}"><button>${t.done ? 'Undo' : 'Done'}</button></form> ` +
    `<form style="display:inline" method="post" action="/delete/${t.id}"><button>Delete</button></form></li>`
  ).join('\n');
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Todo App — Jenkins CI/CD</title>
<style>body{font-family:system-ui,Arial,sans-serif;max-width:640px;margin:40px auto;padding:0 16px;color:#222}h1{margin-bottom:4px}input{padding:8px;width:70%}button{padding:8px 12px;cursor:pointer}li{margin:8px 0}</style>
</head>
<body>
<h1>Todo App</h1>
<p>Project 1 — a client website, built by Jenkins and shipped in Docker. Add a todo:</p>
<form method="post" action="/add">
  <input name="title" placeholder="New todo" required>
  <button>Add</button>
</form>
<ul>${items}</ul>
<p><a href="/health">health check</a> | <a href="/api/todos">todos as JSON</a></p>
</body></html>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;

  if (req.method === 'GET' && path === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(page());
    return;
  }
  if (req.method === 'GET' && path === '/health') {
    sendJson(res, 200, { status: 'ok', todos: todos.length });
    return;
  }
  if (req.method === 'GET' && path === '/api/todos') {
    sendJson(res, 200, todos);
    return;
  }
  if (req.method === 'POST' && path === '/api/todos') {
    try {
      const body = JSON.parse(await readBody(req));
      if (!body.title || typeof body.title !== 'string') {
        sendJson(res, 400, { error: 'title is required' });
        return;
      }
      const todo = { id: nextId++, title: body.title.trim(), done: false };
      todos.push(todo);
      sendJson(res, 201, todo);
    } catch (e) {
      sendJson(res, 400, { error: 'invalid JSON' });
    }
    return;
  }
  if (req.method === 'DELETE' && path.startsWith('/api/todos/')) {
    const id = Number(path.split('/')[3]);
    const before = todos.length;
    todos = todos.filter((t) => t.id !== id);
    if (todos.length === before) {
      sendJson(res, 404, { error: 'todo not found' });
      return;
    }
    sendJson(res, 200, { deleted: id });
    return;
  }
  // HTML form actions (no JavaScript needed)
  if (req.method === 'POST' && path === '/add') {
    const body = await readBody(req);
    const title = decodeURIComponent((body.match(/title=([^&]*)/) || [])[1] || '').replace(/\+/g, ' ');
    if (title.trim()) todos.push({ id: nextId++, title: title.trim(), done: false });
    res.writeHead(303, { Location: '/' });
    res.end();
    return;
  }
  if (req.method === 'POST' && path.startsWith('/toggle/')) {
    const id = Number(path.split('/')[2]);
    const todo = todos.find((t) => t.id === id);
    if (todo) todo.done = !todo.done;
    res.writeHead(303, { Location: '/' });
    res.end();
    return;
  }
  if (req.method === 'POST' && path.startsWith('/delete/')) {
    const id = Number(path.split('/')[2]);
    todos = todos.filter((t) => t.id !== id);
    res.writeHead(303, { Location: '/' });
    res.end();
    return;
  }

  sendJson(res, 404, { error: 'not found' });
});

server.listen(PORT, () => {
  console.log(`Todo app listening on port ${PORT}`);
});
