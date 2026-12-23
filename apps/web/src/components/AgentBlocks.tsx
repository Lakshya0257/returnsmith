import { useState } from 'react';
import { Markdown } from './Markdown';

const TOOL_LABELS: Record<string, string> = {
  get_store: 'Read the store',
  save_policy: 'Saved the policy',
  run_proof: 'Ran the proof',
  publish_policy: 'Published',
};

const unwrap = (output: unknown): Record<string, unknown> => {
  const value = typeof output === 'string' ? safeParse(output) : output;
  if (value && typeof value === 'object' && 'type' in value && 'value' in value) return unwrap((value as { value: unknown }).value);
  return (value ?? {}) as Record<string, unknown>;
};

const safeParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
};

const isFailure = (output: unknown) => {
  const value = typeof output === 'string' ? safeParse(output) : output;
  return !!value && typeof value === 'object' && ['error-text', 'error-json'].includes(String((value as { type?: unknown }).type));
};

const resultSummary = (name: string, output: unknown): { text: string; tone: 'ok' | 'warn' } => {
  if (isFailure(output)) return { text: 'Failed: invalid input, retrying', tone: 'warn' };
  const data = unwrap(output);
  if (name === 'save_policy') {
    return data.saved ? { text: `Saved as version ${data.version}`, tone: 'ok' } : { text: `Needs fixing: ${(data.issues as string[] | undefined)?.length ?? 0} issue(s)`, tone: 'warn' };
  }
  if (name === 'run_proof') {
    if (data.error) return { text: String(data.error), tone: 'warn' };
    const failed = Number(data.failed ?? 0);
    return { text: `${data.passed} passed${failed ? `, ${failed} failed` : ''}`, tone: failed ? 'warn' : 'ok' };
  }
  if (name === 'publish_policy') return data.published ? { text: `Version ${data.version} is live`, tone: 'ok' } : { text: String(data.reason ?? 'Not published'), tone: 'warn' };
  return { text: 'Done', tone: 'ok' };
};

export const Thinking = ({ text, live }: { text: string; live?: boolean }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`thinking ${live ? 'live' : ''}`}>
      <button className="thinking-toggle" onClick={() => setOpen(!open)}>
        <span className="dot" />
        {live ? 'Thinking…' : 'Reasoning'}
        <span className="chevron">{open ? '−' : '+'}</span>
      </button>
      {(open || live) && <div className="thinking-body">{live ? text.slice(-600) : text}</div>}
    </div>
  );
};

export const ToolStep = ({ name, output, pending }: { name: string; output?: unknown; pending?: boolean }) => {
  const summary = output === undefined ? null : resultSummary(name, output);
  return (
    <div className={`tool-step ${summary?.tone ?? ''}`}>
      <span className={`tool-icon ${pending ? 'spin' : ''}`} />
      <span className="tool-name">{TOOL_LABELS[name] ?? name}</span>
      {summary && <span className="tool-result">{summary.text}</span>}
    </div>
  );
};

export const AgentText = ({ text }: { text: string }) => <Markdown text={text} />;
