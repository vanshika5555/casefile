import { useEffect, useRef, useState } from 'react';
import { connectAsUser, socket } from '../../lib/socket.js';

/** join a case's realtime room; get presence and every squad event */
export default function useSquadRoom(caseId, onEvent) {
  const [online, setOnline] = useState([]);
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useEffect(() => {
    if (!caseId) return;
    let alive = true;
    let retried = false;
    const join = () =>
      socket.emit('case:join', { caseId }, (ack) => {
        if (ack?.ok || retried || !alive) return;
        // joined anonymously (e.g. before signing in): reconnect with the token once
        retried = true;
        socket.__authed = false;
        connectAsUser();
      });
    const onEvt = (e) => handler.current?.(e);
    const onPresence = (p) => setOnline(p.online || []);

    socket.on('connect', join);
    socket.on('case:event', onEvt);
    socket.on('case:presence', onPresence);
    connectAsUser().then(() => socket.connected && join());

    return () => {
      alive = false;
      socket.emit('case:leave', { caseId });
      socket.off('connect', join);
      socket.off('case:event', onEvt);
      socket.off('case:presence', onPresence);
    };
  }, [caseId]);

  return online;
}
