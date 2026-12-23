import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';

// /tg/:token -- the link the Telegram bot sends to a chat that isn't linked
// yet (the main way to connect, 2026-12-23). Logged in: link that chat to
// this account right away. Not logged in: App.jsx sends the user to /login
// first and back here after.
export default function TelegramLink() {
  const { token } = useParams();
  const [state, setState] = useState('working');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .claimTelegram(token)
      .then(() => setState('done'))
      .catch((e) => {
        setError(e.message);
        setState('error');
      });
  }, [token]);

  return (
    <div className="px-5 pt-16 max-w-sm mx-auto text-center space-y-4">
      <div className="text-5xl">{state === 'done' ? '✅' : state === 'error' ? '⚠️' : '⏳'}</div>
      {state === 'working' && <p className="text-neutral-400">Связываю Telegram с твоим аккаунтом…</p>}
      {state === 'done' && (
        <>
          <h1 className="text-2xl font-bold">Telegram подключён</h1>
          <p className="text-sm text-neutral-400">Бот будет напоминать позаниматься и писать о друзьях. Сообщение с подтверждением уже в чате.</p>
        </>
      )}
      {state === 'error' && <p className="text-sm text-red-400">{error}</p>}
      <Link to="/" className="inline-block text-sm text-indigo-400">
        На главную →
      </Link>
    </div>
  );
}
