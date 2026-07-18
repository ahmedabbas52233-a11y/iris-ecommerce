import { useEffect, useState } from 'react';
import { api, ApiError } from '../api/client.js';

const DISMISS_KEY = 'iris_newsletter_dismissed';
const STYLES = ['Lawn', 'Ready to Wear', 'Formals'];

export default function NewsletterModal() {
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState('');
  const [style, setStyle] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | success | error
  const [message, setMessage] = useState('');

  useEffect(() => {
    const dismissed = sessionStorage.getItem(DISMISS_KEY);
    if (dismissed) return;
    const timer = setTimeout(() => setVisible(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  function close() {
    setVisible(false);
    sessionStorage.setItem(DISMISS_KEY, '1');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!style) {
      setStatus('error');
      setMessage('Please select a style you are interested in.');
      return;
    }
    setStatus('submitting');
    try {
      const data = await api.post('/newsletter', { email, stylePreference: style });
      setStatus('success');
      setMessage(data.message);
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    }
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/60 px-4">
      <div className="bg-ivory max-w-md w-full p-8 relative">
        <button
          type="button"
          onClick={close}
          className="absolute top-3 right-3 text-espresso/60 hover:text-espresso focus-ring"
          aria-label="Close newsletter signup"
        >
          ✕
        </button>
        <h2 className="font-display text-2xl mb-2">Join the list</h2>
        <p className="text-sm text-taupe mb-5">Get 5% off when you subscribe to our newsletter.</p>

        {status === 'success' ? (
          <p className="text-sm text-oxblood">{message}</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-espresso/20 px-3 py-2 bg-transparent focus-ring"
            />
            <div className="flex gap-3 flex-wrap">
              {STYLES.map((s) => (
                <label key={s} className="text-sm flex items-center gap-2">
                  <input
                    type="radio"
                    name="style"
                    value={s}
                    checked={style === s}
                    onChange={() => setStyle(s)}
                  />
                  {s}
                </label>
              ))}
            </div>
            {status === 'error' && <p className="text-sm text-red-700">{message}</p>}
            <button
              type="submit"
              disabled={status === 'submitting'}
              className="w-full bg-oxblood text-ivory py-2 tracking-wide hover:bg-oxbloodDark transition-colors disabled:opacity-60 focus-ring"
            >
              {status === 'submitting' ? 'Subscribing…' : 'Subscribe'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
