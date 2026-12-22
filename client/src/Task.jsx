import { useState } from 'react';
import { api } from './api.js';
export default function Task({ task, children }) {
  const [list, setList] = useState(null);
  const load = () => api(`/tasks/${task.id}/comments`).then(setList);
  const send = async e => {
    e.preventDefault(); const form = e.target;
    await api(`/tasks/${task.id}/comments`, 'POST', { body: form.body.value }); form.reset(); load();
  };
  return <article>
    <strong>{task.title}</strong>
    <small>{task.project}, {task.priority} priority{task.due && `, due ${task.due}`}</small>
    {children}
    <button onClick={() => (list ? setList(null) : load())}>Comments</button>
    {list && <>{list.map(c => <p key={c.id}><b>{c.name}:</b> {c.body}</p>)}
      <form onSubmit={send}><input name="body" placeholder="Add a comment" required /></form></>}
  </article>;
}
