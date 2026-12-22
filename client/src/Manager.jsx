import { useData } from './api.js';
import Task from './Task.jsx';
export default function Manager() {
  const [{ projects, employees, tasks }, act, error] = useData('/manager/data', { projects: [], employees: [], tasks: [] });
  const submit = path => async e => {
    e.preventDefault(); const form = e.target;
    if (await act(path, 'POST', Object.fromEntries(new FormData(form)))) form.reset();
  };
  return <>
    <h2>Team progress: {tasks.filter(t => t.status === 'Done').length} of {tasks.length} tasks done</h2>{error && <p className="error">{error}</p>}
    <form className="bar" onSubmit={submit('/manager/projects')}><input name="name" placeholder="Project name" required /><button>Create project</button></form>
    <form className="bar" onSubmit={submit('/manager/tasks')}>
      <input name="title" placeholder="Task title" required />
      <select name="project_id" aria-label="Project" required>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select name="assignee_id" aria-label="Employee" required>{employees.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
      <select name="priority" aria-label="Priority"><option>Low</option><option>Medium</option><option>High</option></select>
      <input name="due" type="date" aria-label="Due date" /><button className="primary">Assign task</button>
    </form>
    <div className="grid">{tasks.map(t => <Task key={t.id} task={t}>
      <span>{t.assignee || 'Unassigned'}: {t.status}</span>
      <button onClick={() => act(`/manager/tasks/${t.id}`, 'DELETE')}>Delete task</button></Task>)}</div>
  </>;
}
