import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChatTurn, ConversationPart } from '@shared/types';
import { parseStream, type StreamBlock } from '../lib/stream';
import { AgentText, Thinking, ToolStep } from './AgentBlocks';

const merchantText = (parts: ConversationPart[]) =>
  parts
    .filter((p): p is Extract<ConversationPart, { type: 'text' }> => p.type === 'text')
    .map((p) => p.text.replace(/^[\s\S]*?Merchant message:\n/, ''))
    .join('\n');

const HistoryParts = ({ parts }: { parts: ConversationPart[] }) => {
  const results = new Map(parts.filter((p) => p.type === 'tool-result').map((p) => [(p as { toolCallId: string }).toolCallId, p]));
  return (
    <>
      {parts.map((part, index) => {
        if (part.type === 'reasoning') return <Thinking key={index} text={part.text} />;
        if (part.type === 'text') return part.text.trim() ? <AgentText key={index} text={part.text} /> : null;
        if (part.type === 'tool-call') {
          const result = results.get(part.toolCallId) as { output: unknown } | undefined;
          return <ToolStep key={index} name={part.toolName} output={result?.output} />;
        }
        return null;
      })}
    </>
  );
};

const LiveBlocks = ({ blocks }: { blocks: StreamBlock[] }) => {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.kind === 'think') return <Thinking key={index} text={block.text} live={block.open} />;
        if (block.kind === 'text') return <AgentText key={index} text={block.text} />;
        if (block.kind === 'error') return <div key={index} className="agent-error">{block.text}</div>;
        if (block.kind === 'tool-call') {
          const matched = blocks.slice(index + 1).find((b) => b.kind === 'tool-result' && b.name === block.name) as
            | Extract<StreamBlock, { kind: 'tool-result' }>
            | undefined;
          return <ToolStep key={index} name={block.name} output={matched?.output} pending={!matched} />;
        }
        return null;
      })}
    </>
  );
};

interface Props {
  turns: ChatTurn[];
  running: boolean;
  raw: string;
  onSend: (prompt: string) => void;
}

export const Chat = ({ turns, running, raw, onSend }: Props) => {
  const [draft, setDraft] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const blocks = useMemo(() => parseStream(raw), [raw]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length, raw.length]);

  const submit = () => {
    if (!draft.trim() || running) return;
    onSend(draft.trim());
    setDraft('');
  };

  return (
    <div className="chat">
      <div className="chat-scroll">
        {turns.map((turn) =>
          turn.role === 'merchant' ? (
            <div key={turn.id} className="bubble merchant">{merchantText(turn.parts)}</div>
          ) : (
            <div key={turn.id} className="agent-turn">
              <HistoryParts parts={turn.parts} />
            </div>
          ),
        )}
        {running && (
          <div className="agent-turn">
            {blocks.length ? <LiveBlocks blocks={blocks} /> : <Thinking text="" live />}
          </div>
        )}
        <div ref={bottom} />
      </div>
      <div className="composer">
        <textarea
          value={draft}
          placeholder={running ? 'The agent is working…' : 'Change anything, e.g. “Make it 60 days for members”'}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
        />
        <button className="primary" disabled={running || !draft.trim()} onClick={submit}>
          Send
        </button>
      </div>
    </div>
  );
};
