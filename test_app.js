// Smoke tests for the todo app — stdlib only, no test framework.
// Starts the app on port 18001, checks /, /health and the todos API,
// then shuts it down. Exit 0 = all passed.
const { spawn } = require('child_process');
const http = require('http');

const PORT = 18001;
let failures = 0;

function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}${detail ? ` (${detail})` : ''}`);
  if (!ok) failures++;
}

function get(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port: PORT, path }, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    }).on('error', reject);
  });
}

function postJson(path, obj) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(obj);
    const req = http.request(
      { host: '127.0.0.1', port: PORT, path, method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
      (res) => {
        let data = '';
        res.on('data', (c) => { data += c; });
        res.on('end', () => resolve({ status: res.statusCode, body: data }));
      });
    req.on('error', reject);
    req.end(body);
  });
}

async function waitForServer(tries = 20) {
  for (let i = 0; i < tries; i++) {
    try { await get('/health'); return true; } catch (e) { await new Promise((r) => setTimeout(r, 250)); }
  }
  return false;
}

async function main() {
  const child = spawn('node', ['app.js'], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'ignore',
  });
  try {
    check('server starts', await waitForServer(), 'did not answer /health in time');
    const health = await get('/health');
    check('GET /health returns ok', health.status === 200 && JSON.parse(health.body).status === 'ok', health.body);
    const home = await get('/');
    check('GET / returns the todo page', home.status === 200 && home.body.includes('Todo App'), `status ${home.status}`);
    const list = await get('/api/todos');
    const todos = JSON.parse(list.body);
    check('GET /api/todos returns seeded todos', list.status === 200 && Array.isArray(todos) && todos.length === 2, list.body);
    const added = await postJson('/api/todos', { title: 'Test from Jenkins' });
    check('POST /api/todos adds a todo', added.status === 201 && JSON.parse(added.body).title === 'Test from Jenkins', added.body);
    const after = JSON.parse((await get('/api/todos')).body);
    check('todo count grows to 3', after.length === 3, `got ${after.length}`);
  } finally {
    child.kill();
  }
  console.log(failures === 0 ? 'All tests passed.' : `${failures} test(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
}

main();
