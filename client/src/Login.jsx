import { useState } from 'react';
import { api } from './api.js';
export default function Login({ onDone }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState('');
  const submit = e => {
    e.preventDefault();
    api(signup ? '/register' : '/login', 'POST', Object.fromEntries(new FormData(e.target))).then(onDone, x => setError(x.message));
  };
  return <form className="login" onSubmit={submit}>
    <h1>WorkSphere</h1><p>{signup ? 'Create an employee account' : 'Log in to your workspace'}</p>
    {signup && <input name="name" placeholder="Full name" required />}
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" minLength="8" required />
    {error && <p className="error">{error}</p>}
    <button className="primary">{signup ? 'Sign up' : 'Log in'}</button>
    <button type="button" onClick={() => { setSignup(!signup); setError(''); }}>{signup ? 'I have an account' : 'Create account'}</button>
  </form>;
}
