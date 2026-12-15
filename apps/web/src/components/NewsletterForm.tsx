import { useState, type FormEvent } from 'react';
import { api } from '../lib/api';

export function NewsletterForm({ source = 'footer', dark = false }: { source?: string; dark?: boolean }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState('loading');
    setError('');
    try {
      await api('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email, source }),
        auth: false,
      });
      setState('done');
    } catch (err) {
      setError((err as Error).message);
      setState('error');
    }
  }

  if (state === 'done') {
    return <p className={dark ? 'newsletter__done newsletter__done--dark' : 'newsletter__done'}>Thank you — you’re on the list.</p>;
  }

  return (
    <form className={`newsletter ${dark ? 'newsletter--dark' : ''}`} onSubmit={submit} noValidate={false}>
      <label htmlFor={`nl-${source}`} className="sr-only">
        Email address
      </label>
      <input
        id={`nl-${source}`}
        type="email"
        required
        placeholder="Your email address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        autoComplete="email"
      />
      <button className="btn" disabled={state === 'loading'}>
        {state === 'loading' ? 'Joining…' : 'Subscribe'}
      </button>
      {error ? <p className="error-text newsletter__error">{error}</p> : null}
    </form>
  );
}
