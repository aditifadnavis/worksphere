import { useCallback, useEffect, useState } from 'react';
export async function api(path, method = 'GET', body) {
  const res = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
// Loads data and refreshes every 10s so other people's changes appear.
export function useData(path, initial) {
  const [data, setData] = useState(initial);
  const [error, setError] = useState('');
  const load = useCallback(() => api(path).then(setData, e => setError(e.message)), [path]);
  useEffect(() => { load(); const t = setInterval(load, 10000); return () => clearInterval(t); }, [load]);
  const act = async (...args) => {
    try { setError(''); await api(...args); await load(); return true; } catch (e) { setError(e.message); return false; }
  };
  return [data, act, error];
}
