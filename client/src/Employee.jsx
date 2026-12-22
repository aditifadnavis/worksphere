import { useData } from './api.js';
import Task from './Task.jsx';
const statuses = ['To do', 'In progress', 'Done'];
export default function Employee() {
  const [tasks, act, error] = useData('/employee/tasks', []);
  return <>
    <h2>My tasks</h2>{error && <p className="error">{error}</p>}
    <div className="board">{statuses.map(s => <section key={s}><h3>{s}</h3>
      {tasks.filter(t => t.status === s).map(t => <Task key={t.id} task={t}>
        <select aria-label="Status" value={t.status} onChange={e => act(`/employee/tasks/${t.id}`, 'PATCH', { status: e.target.value })}>
          {statuses.map(x => <option key={x}>{x}</option>)}</select></Task>)}
    </section>)}</div>
  </>;
}
