import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { socket } from '../lib/socket.js';

const tone = {
  ok: 'bg-emerald-400',
  warn: 'bg-brass',
  bad: 'bg-blood-bright',
  wait: 'bg-smoke animate-pulse',
};

function Dot({ state, label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${tone[state]}`} />
      <span className="text-smoke">{label}</span>
      <span className="text-paper-dim">{value}</span>
    </div>
  );
}

export default function SystemStatus() {
  const [apiState, setApiState] = useState({ s: 'wait', v: 'checking' });
  const [dbState, setDbState] = useState({ s: 'wait', v: '—' });
  const [wsState, setWsState] = useState({ s: 'wait', v: 'connecting' });

  useEffect(() => {
    api('/health')
      .then((h) => {
        setApiState({ s: 'ok', v: 'online' });
        setDbState(h.db === 'connected' ? { s: 'ok', v: 'connected' } : { s: 'warn', v: h.db });
      })
      .catch(() => {
        setApiState({ s: 'bad', v: 'offline' });
        setDbState({ s: 'bad', v: 'unknown' });
      });

    const onHello = () => setWsState({ s: 'ok', v: 'live' });
    const onErr = () => setWsState({ s: 'bad', v: 'down' });
    socket.on('server:hello', onHello);
    socket.on('connect_error', onErr);
    socket.connect();
    return () => {
      socket.off('server:hello', onHello);
      socket.off('connect_error', onErr);
      socket.disconnect();
    };
  }, []);

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-type text-xs uppercase tracking-widest">
      <Dot state={apiState.s} label="API" value={apiState.v} />
      <Dot state={dbState.s} label="DB" value={dbState.v} />
      <Dot state={wsState.s} label="Wire" value={wsState.v} />
    </div>
  );
}
