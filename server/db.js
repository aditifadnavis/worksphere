import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
export const db = new DatabaseSync(process.env.DB_FILE || 'worksphere.db');
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'employee' CHECK(role IN('admin','manager','employee')));
CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY, name TEXT NOT NULL, manager_id INTEGER NOT NULL REFERENCES users(id));
CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY, project_id INTEGER NOT NULL REFERENCES projects(id), assignee_id INTEGER REFERENCES users(id), title TEXT NOT NULL, priority TEXT NOT NULL, due TEXT, status TEXT NOT NULL DEFAULT 'To do');
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY, task_id INTEGER NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id), body TEXT NOT NULL)`);
export const addUser = (name, email, password, role = 'employee') =>
  db.prepare('INSERT INTO users(name,email,hash,role) VALUES(?,?,?,?)').run(name, email, bcrypt.hashSync(password, 10), role);
if (process.env.NODE_ENV !== 'production' && !db.prepare('SELECT 1 FROM users').get()) {
  for (const r of ['admin', 'manager', 'employee']) addUser(`Demo ${r}`, `${r}@demo.com`, 'Demo@123', r);
}
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && !db.prepare("SELECT 1 FROM users WHERE role='admin'").get())
  addUser('Admin', process.env.ADMIN_EMAIL.toLowerCase(), process.env.ADMIN_PASSWORD, 'admin');
