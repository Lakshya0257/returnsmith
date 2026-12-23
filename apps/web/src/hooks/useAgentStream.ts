import { useEffect, useRef, useState } from 'react';
import { socket } from '../lib/socket';

export const useAgentStream = (storeId: string, onComplete: () => void | Promise<unknown>) => {
  const [running, setRunning] = useState(false);
  const [raw, setRaw] = useState('');
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;
  // Counts runs, so a slow reload from an earlier run never clears a newer one.
  const runRef = useRef(0);

  useEffect(() => {
    const join = () => socket.emit('join-agent', storeId);
    join();
    socket.on('connect', join);
    socket.on('agent_event', (event) => {
      if (event.eventType === 'processing_started') {
        runRef.current += 1;
        setRunning(true);
        setRaw('');
      }
      if (event.eventType === 'streaming_content') setRaw((current) => current + event.reasoning);
      if (event.eventType === 'streaming_complete') {
        // Keep the streamed turn on screen until the saved conversation has loaded,
        // then swap them in one render so nothing disappears in between.
        const run = runRef.current;
        Promise.resolve()
          .then(() => completeRef.current())
          .catch(() => undefined)
          .finally(() => {
            if (runRef.current !== run) return;
            setRunning(false);
            setRaw('');
          });
      }
    });
    return () => {
      socket.off('connect', join);
      socket.off('agent_event');
    };
  }, [storeId]);

  const send = (prompt: string) => {
    setRunning(true);
    setRaw('');
    socket.emit('query', { storeId, prompt });
  };

  return { running, raw, send };
};
