import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import Admin from './Admin.jsx';
import Manager from './Manager.jsx';
import Employee from './Employee.jsx';
import Login from './Login.jsx';
import { api } from './api.js';
import './style.css';
const pages = { admin: Admin, manager: Manager, employee: Employee };
function App() {
  const [user, setUser] = useState(undefined);
  const load = () => api('/me').then(setUser, () => setUser(null));
  useEffect(() => { load(); }, []);
  if (user === undefined) return null;
  if (!user) return <Login onDone={load} />;
  const Page = pages[user.role];
  return <>
    <header><h1>WorkSphere</h1><span>{user.name} ({user.role})</span>
      <button onClick={() => api('/logout', 'POST').then(() => setUser(null))}>Log out</button></header>
    <main><Page /></main>
  </>;
}
createRoot(document.getElementById('root')).render(<App />);
