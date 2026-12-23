import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { ChatTurn, ConversationPart } from '@shared/types';
import { parseStream, type StreamBlock } from '../lib/stream';
import { AgentText, PixelLoader, Thinking, ToolGroup, type ToolCallView } from './AgentBlocks';
import { QuestionsCard, questionsFrom } from './Questions';

const ASK = 'ask_questions';

/** A tool result that says the questions were not shown (for example, missing options). */
const notShown = (output: unknown) => {
  let value = output;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value);
    } catch {
      return false;
    }
  }
  if (value && typeof value === 'object' && 'value' in value) value = (value as { value: unknown }).value;
  const v = value as { shown?: boolean; type?: string } | null;
  return !!v && (v.shown === false || v.type === 'error-text' || v.type === 'error-json');
};

const merchantText = (parts: ConversationPart[]) =>
  parts
    .filter((p): p is Extract<ConversationPart, { type: 'text' }> => p.type === 'text')
    .map((p) => p.text.replace(/^[\s\S]*?Merchant message:\n/, ''))
    .join('\n');

/** Renders blocks in order, folding runs of tool calls into one group. */
const withToolGroups = <T,>(
  items: T[],
  toTool: (item: T, index: number) => ToolCallView | null,
  render: (item: T, index: number) => ReactNode,
  live?: boolean,
) => {
  const out: ReactNode[] = [];
  let run: ToolCallView[] = [];
  let runStart = 0;
  const flush = () => {
    if (run.length) out.push(<ToolGroup key={`tools-${runStart}`} tools={run} live={live} />);
    run = [];
  };
  items.forEach((item, index) => {
    const tool = toTool(item, index);
    if (tool) {
      if (!run.length) runStart = index;
      run.push(tool);
      return;
    }
    const node = render(item, index);
    if (node) {
      flush();
      out.push(node);
    }
  });
  flush();
  return out;
};

interface HistoryProps {
  parts: ConversationPart[];
  /** True for the latest agent turn while the merchant has not replied yet. */
  answerable: boolean;
  onAnswer: (message: string) => void;
}

const HistoryParts = ({ parts, answerable, onAnswer }: HistoryProps) => {
  const results = new Map(
    parts.flatMap((p) => (p.type === 'tool-result' ? [[p.toolCallId, p.output] as const] : [])),
  );
  return (
    <>
      {withToolGroups(
        parts,
        (part) => (part.type === 'tool-call' && part.toolName !== ASK ? { name: part.toolName, output: results.get(part.toolCallId) } : null),
        (part, index) => {
          if (part.type === 'reasoning') return part.text.trim() ? <Thinking key={index} text={part.text} /> : null;
          if (part.type === 'text') return part.text.trim() ? <AgentText key={index} text={part.text} /> : null;
          if (part.type === 'tool-call' && part.toolName === ASK && !notShown(results.get(part.toolCallId))) {
            const questions = questionsFrom(part.input);
            return questions ? <QuestionsCard key={index} questions={questions} interactive={answerable} onSubmit={onAnswer} /> : null;
          }
          return null;
        },
      )}
    </>
  );
};

const LiveBlocks = ({ blocks }: { blocks: StreamBlock[] }) => (
  <>
    {withToolGroups(
      blocks,
      (block, index) => {
        if (block.kind !== 'tool-call' || block.name === ASK) return null;
        const matched = blocks.slice(index + 1).find((b) => b.kind === 'tool-result' && b.name === block.name) as
          | Extract<StreamBlock, { kind: 'tool-result' }>
          | undefined;
        return { name: block.name, output: matched?.output, pending: !matched };
      },
      (block, index) => {
        if (block.kind === 'think') return <Thinking key={index} text={block.text} live={block.open} />;
        if (block.kind === 'text') return <AgentText key={index} text={block.text} />;
        if (block.kind === 'error') return <div key={index} className="agent-error">{block.text}</div>;
        if (block.kind === 'tool-call' && block.name === ASK) {
          const questions = questionsFrom(block.input);
          return questions ? <QuestionsCard key={index} questions={questions} interactive={false} /> : null;
        }
        return null;
      },
      true,
    )}
  </>
);

interface Props {
  turns: ChatTurn[];
  running: boolean;
  raw: string;
  onSend: (prompt: string) => void;
}

export const Chat = ({ turns, running, raw, onSend }: Props) => {
  const [draft, setDraft] = useState('');
  const bottom = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const blocks = useMemo(() => parseStream(raw), [raw]);
  const canSend = !!draft.trim() && !running;
  const merchantTurns = turns.filter((turn) => turn.role === 'merchant').length;

  // The sent message shows straight away; the saved copy replaces it once the
  // conversation reloads with one more merchant turn than when it was sent.
  const [pending, setPending] = useState<{ text: string; after: number } | null>(null);
  // Decided during render, so the saved copy and the optimistic one never show together.
  const showPending = pending && merchantTurns <= pending.after ? pending : null;
  useEffect(() => {
    if (pending && merchantTurns > pending.after) setPending(null);
  }, [merchantTurns, pending]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns.length, raw.length, pending]);

  const resize = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  const send = (text: string) => {
    if (!text.trim() || running) return;
    setPending({ text: text.trim(), after: merchantTurns });
    onSend(text.trim());
  };

  const lastTurn = turns.at(-1);
  const answerable = (turn: ChatTurn) => turn === lastTurn && turn.role === 'agent' && !running && !showPending;

  const submit = () => {
    if (!canSend) return;
    send(draft);
    setDraft('');
    if (box.current) box.current.style.height = 'auto';
  };

  return (
    <div className="chat">
      <div className="chat-head">
        <span className="chat-head-dot" aria-hidden="true" />
        <strong>Returns agent</strong>
        <span>Describe changes in plain words</span>
        <span className="chat-head-state">{running ? 'Working…' : 'Ready'}</span>
      </div>
      <div className="chat-scroll">
        <div className="chat-thread">
          {turns.map((turn) =>
            turn.role === 'merchant' ? (
              <div key={turn.id} className="msg-user">
                <div>{merchantText(turn.parts)}</div>
              </div>
            ) : (
              <div key={turn.id} className="msg-agent">
                <HistoryParts parts={turn.parts} answerable={answerable(turn)} onAnswer={send} />
              </div>
            ),
          )}
          {showPending && (
            <div className="msg-user">
              <div>{showPending.text}</div>
            </div>
          )}
          {running && (
            <div className="msg-agent">
              <LiveBlocks blocks={blocks} />
              <PixelLoader label={blocks.length ? 'Working' : 'Thinking'} />
            </div>
          )}
          <div ref={bottom} />
        </div>
      </div>

      <div className="composer">
        <div className="qbox" role="presentation" onClick={() => box.current?.focus()}>
          <textarea
            ref={box}
            value={draft}
            rows={1}
            placeholder={running ? 'Working on it…' : 'Change anything, e.g. “Make it 60 days for members”'}
            disabled={running}
            onChange={(e) => {
              setDraft(e.target.value);
              resize(e.target);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <div className="qbox-foot">
            <span className="qbox-hint">Enter to send · Shift + Enter for a new line</span>
            <button type="button" className={`qbox-send ${canSend || running ? 'on' : ''}`} aria-label="Send" disabled={!canSend} onClick={submit}>
              {running ? (
                <span className="spinner" />
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
