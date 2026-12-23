import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { ChatTurn, Store } from '@shared/types';
import { api } from '../api/client';
import { socket } from '../lib/socket';
import { useAgentStream } from '../hooks/useAgentStream';
import { Chat } from '../components/Chat';
import { PolicyPanel } from '../components/PolicyPanel';
import { ProofPanel } from '../components/ProofPanel';

type Tab = 'policy' | 'proof';

export const Workspace = () => {
  const { id = '' } = useParams();
  const [store, setStore] = useState<Store | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [tab, setTab] = useState<Tab>('policy');
  const [version, setVersion] = useState<number | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    const [s, t] = await Promise.all([api.store(id), api.conversation(id)]);
    setStore(s);
    setTurns(t);
    setVersion(s.versions.at(-1)?.number ?? null);
  }, [id]);

  const { running, raw, send } = useAgentStream(id, reload);

  useEffect(() => {
    reload().catch((e) => setError(e.message));
    const onStore = (s: Store) => s.id === id && setStore(s);
    socket.on('store_updated', onStore);
    socket.on('error', ({ message }) => setError(message));
    return () => {
      socket.off('store_updated', onStore);
      socket.off('error');
    };
  }, [id, reload]);

  if (!store) return <div className="center muted">{error || 'Loading…'}</div>;
  const selected = store.versions.find((v) => v.number === version) ?? store.versions.at(-1);

  const publish = async () => {
    if (!selected) return;
    try {
      setStore(await api.publish(store.id, selected.number));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="workspace">
      <header className="topbar">
        <Link to="/" className="brand-link">
          <div className="logo-mark small">R</div>
        </Link>
        {store.brand.logoUrl ? <img src={store.brand.logoUrl} alt="" className="store-logo" /> : null}
        <strong>{store.brand.name}</strong>
        <span className="muted">{new URL(store.url).hostname}</span>
        <div className="spacer" />
        {running && <span className="badge amber">Agent working</span>}
        <a className="button" href={`/s/${store.slug}`} target="_blank" rel="noreferrer">
          Open returns portal ↗
        </a>
      </header>

      {error && (
        <div className="banner error" onClick={() => setError('')}>
          {error}
        </div>
      )}

      <div className="split">
        <Chat turns={turns} running={running} raw={raw} onSend={send} />
        <div className="panel">
          <div className="tabs">
            <button className={tab === 'policy' ? 'active' : ''} onClick={() => setTab('policy')}>Policy</button>
            <button className={tab === 'proof' ? 'active' : ''} onClick={() => setTab('proof')}>
              Proof {selected?.proof ? `(${selected.proof.passed}/${selected.proof.results.length})` : ''}
            </button>
            <div className="spacer" />
            {store.versions.length > 0 && (
              <select value={selected?.number} onChange={(e) => setVersion(Number(e.target.value))}>
                {[...store.versions].reverse().map((v) => (
                  <option key={v.number} value={v.number}>
                    v{v.number}
                    {store.publishedVersion === v.number ? ' · live' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
          {tab === 'policy' ? (
            <PolicyPanel store={store} version={selected?.number ?? 0} onPublish={publish} />
          ) : (
            <ProofPanel proof={selected?.proof ?? null} currency={store.currency} />
          )}
        </div>
      </div>
    </div>
  );
};
