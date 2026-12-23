import { useEffect, useRef, useState } from 'react';
import { socket } from '../lib/socket';

export const useAgentStream = (storeId: string, onComplete: () => void) => {
  const [running, setRunning] = useState(false);
  const [raw, setRaw] = useState('');
  const completeRef = useRef(onComplete);
  completeRef.current = onComplete;

  useEffect(() => {
    const join = () => socket.emit('join-agent', storeId);
    join();
    socket.on('connect', join);
    socket.on('agent_event', (event) => {
      if (event.eventType === 'processing_started') {
        setRunning(true);
        setRaw('');
      }
      if (event.eventType === 'streaming_content') setRaw((current) => current + event.reasoning);
      if (event.eventType === 'streaming_complete') {
        setRunning(false);
        setRaw('');
        completeRef.current();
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
