<div align="center">

# WorkSphere

**Role-based project management, with every permission enforced on the server.**

![React](https://img.shields.io/badge/React-19-4b45d6) ![Express](https://img.shields.io/badge/Express-5-17193b) ![SQLite](https://img.shields.io/badge/SQLite-node-178a6b) ![Auth](https://img.shields.io/badge/Auth-JWT_cookie-d03d5c)

</div>

![Login](docs/login.png)

## Why I built it
Tools like Jira and Trello already exist. I built WorkSphere to work through the engineering behind them: authentication, role-based access control and relational data modelling, in a form small enough to read in one sitting.

## Three roles, three workspaces

### Manager: plan and assign
Create projects, assign tasks with priority and due date, and track progress.

![Manager view](docs/manager.png)

### Employee: focus on your own work
See only your tasks, move them through statuses and comment.

![Employee view](docs/employee.png)

### Admin: control access
View users and change their roles.

![Admin view](docs/admin.png)

## Security
- Passwords hashed with bcrypt
- JWT in an httpOnly, SameSite=Strict cookie
- Role read from the database on every request, so changes apply immediately
- Ownership checks: managers reach only their projects, employees only their tasks
- Public signup creates employee accounts only
- Login rate limiting and parameterised SQL

## Architecture
```mermaid
flowchart LR
  A[React + Vite] -->|REST /api| B[Express]
  B --> C{Auth and role checks}
  C --> D[(SQLite)]
```

## Quick start
Needs Node 22.13+.
```bash
npm install
npm run dev   # http://localhost:5173
npm test      # role access test
```
Demo logins (development only), password `Demo@123`: `admin@demo.com`, `manager@demo.com`, `employee@demo.com`

## Production
```bash
npm run build
NODE_ENV=production JWT_SECRET=... ADMIN_EMAIL=... ADMIN_PASSWORD=... npm start
```
SQLite needs a persistent disk; point `DB_FILE` to it.

## Roadmap
- Drag-and-drop board
- Dashboard charts
- WebSocket live updates (currently refreshes every 10 seconds)
- Edit and delete projects
