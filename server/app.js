import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, addUser } from './db.js';
const prod = process.env.NODE_ENV === 'production';
if (prod && !process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
const SECRET = process.env.JWT_SECRET || 'dev-only-secret';
const one = (s, ...a) => db.prepare(s).get(...a);
const all = (s, ...a) => db.prepare(s).all(...a);
const run = (s, ...a) => db.prepare(s).run(...a);
const fail = (res, code, error) => res.status(code).json({ error });
const ok = res => res.json({ ok: true });
const text = v => typeof v === 'string' && v.trim() && v.length <= 500;
export const app = express();
app.use(express.json({ limit: '20kb' }));
const signIn = (res, id) => ok(res.cookie('token', jwt.sign({ id }, SECRET, { expiresIn: '8h' }), { httpOnly: true, sameSite: 'strict', secure: prod, maxAge: 288e5 }));
const tries = new Map();
app.post('/api/login', (req, res) => {
  let t = tries.get(req.ip);
  if (!t || Date.now() > t.until) tries.set(req.ip, t = { count: 0, until: Date.now() + 9e5 });
  if (t.count >= 10) return fail(res, 429, 'Too many attempts. Try again in 15 minutes.');
  const u = one('SELECT * FROM users WHERE email=?', String(req.body.email).toLowerCase());
  if (!u || !bcrypt.compareSync(String(req.body.password), u.hash)) { t.count++; return fail(res, 401, 'Wrong email or password'); }
  signIn(res, u.id);
});
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!text(name) || !/^\S+@\S+\.\S+$/.test(email) || String(password).length < 8) return fail(res, 400, 'Enter a name, valid email and 8+ character password');
  if (one('SELECT 1 FROM users WHERE email=?', email.toLowerCase())) return fail(res, 409, 'Email already registered');
  signIn(res, addUser(name.trim(), email.toLowerCase(), String(password)).lastInsertRowid); // always an employee
});
app.post('/api/logout', (req, res) => ok(res.clearCookie('token')));
// Every route below needs a login. The role is read from the database each time.
app.use('/api', (req, res, next) => {
  try {
    const token = /(?:^|; )token=([^;]+)/.exec(req.headers.cookie)[1];
    req.user = one('SELECT id,name,email,role FROM users WHERE id=?', jwt.verify(token, SECRET).id);
  } catch { /* not logged in */ }
  req.user ? next() : fail(res, 401, 'Please log in');
});
const only = role => (req, res, next) => req.user.role === role ? next() : fail(res, 403, 'Not allowed');
app.get('/api/me', (req, res) => res.json(req.user));
app.get('/api/admin/users', only('admin'), (req, res) => res.json(all('SELECT id,name,email,role FROM users')));
app.patch('/api/admin/users/:id', only('admin'), (req, res) => {
  const { id } = req.params, { role } = req.body;
  if (!['admin', 'manager', 'employee'].includes(role)) return fail(res, 400, 'Invalid role');
  if (Number(id) === req.user.id) return fail(res, 400, 'You cannot change your own role');
  if (role !== 'manager' && one('SELECT 1 FROM projects WHERE manager_id=?', id)) return fail(res, 409, 'This manager still owns projects');
  if (role !== 'employee') run('UPDATE tasks SET assignee_id=NULL WHERE assignee_id=?', id);
  run('UPDATE users SET role=? WHERE id=?', role, id);
  ok(res);
});
const taskSql = 'SELECT t.*, p.name project, u.name assignee FROM tasks t JOIN projects p ON p.id=t.project_id LEFT JOIN users u ON u.id=t.assignee_id';
app.get('/api/manager/data', only('manager'), (req, res) => res.json({
  projects: all('SELECT * FROM projects WHERE manager_id=?', req.user.id),
  employees: all("SELECT id,name FROM users WHERE role='employee'"),
  tasks: all(`${taskSql} WHERE p.manager_id=?`, req.user.id),
}));
app.post('/api/manager/projects', only('manager'), (req, res) => {
  if (!text(req.body.name)) return fail(res, 400, 'Project name is required');
  run('INSERT INTO projects(name,manager_id) VALUES(?,?)', req.body.name.trim(), req.user.id);
  ok(res.status(201));
});
app.post('/api/manager/tasks', only('manager'), (req, res) => {
  const { title, priority, due } = req.body, project = Number(req.body.project_id), who = Number(req.body.assignee_id);
  if (!text(title) || !['Low', 'Medium', 'High'].includes(priority)) return fail(res, 400, 'Title and priority are required');
  if (!one('SELECT 1 FROM projects WHERE id=? AND manager_id=?', project, req.user.id)) return fail(res, 403, 'Not your project');
  if (!one("SELECT 1 FROM users WHERE id=? AND role='employee'", who)) return fail(res, 400, 'Choose an employee');
  run('INSERT INTO tasks(project_id,assignee_id,title,priority,due) VALUES(?,?,?,?,?)', project, who, title.trim(), priority, String(due || ''));
  ok(res.status(201));
});
app.delete('/api/manager/tasks/:id', only('manager'), (req, res) => {
  const r = run('DELETE FROM tasks WHERE id=? AND project_id IN (SELECT id FROM projects WHERE manager_id=?)', req.params.id, req.user.id);
  r.changes ? ok(res) : fail(res, 404, 'Task not found');
});
app.get('/api/employee/tasks', only('employee'), (req, res) => res.json(all(`${taskSql} WHERE t.assignee_id=?`, req.user.id)));
app.patch('/api/employee/tasks/:id', only('employee'), (req, res) => {
  if (!['To do', 'In progress', 'Done'].includes(req.body.status)) return fail(res, 400, 'Invalid status');
  const r = run('UPDATE tasks SET status=? WHERE id=? AND assignee_id=?', req.body.status, req.params.id, req.user.id);
  r.changes ? ok(res) : fail(res, 404, 'Task not found');
});
// Comments: only the assigned employee or the project's manager.
const member = (req, res, next) => one(`${taskSql} WHERE t.id=? AND (t.assignee_id=? OR p.manager_id=?)`, req.params.id, req.user.id, req.user.id) ? next() : fail(res, 404, 'Task not found');
app.get('/api/tasks/:id/comments', member, (req, res) => res.json(all('SELECT c.id,c.body,u.name FROM comments c JOIN users u ON u.id=c.user_id WHERE task_id=? ORDER BY c.id', req.params.id)));
app.post('/api/tasks/:id/comments', member, (req, res) => {
  if (!text(req.body.body)) return fail(res, 400, 'Write a comment');
  run('INSERT INTO comments(task_id,user_id,body) VALUES(?,?,?)', req.params.id, req.user.id, req.body.body.trim());
  ok(res.status(201));
});
