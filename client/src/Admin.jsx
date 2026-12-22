import { useData } from './api.js';
export default function Admin() {
  const [users, act, error] = useData('/admin/users', []);
  return <>
    <h2>People and roles</h2>{error && <p className="error">{error}</p>}
    <div className="scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
      <tbody>{users.map(u => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td>
        <td><select value={u.role} onChange={e => act(`/admin/users/${u.id}`, 'PATCH', { role: e.target.value })}>
          <option>admin</option><option>manager</option><option>employee</option></select></td></tr>)}</tbody></table></div>
  </>;
}
