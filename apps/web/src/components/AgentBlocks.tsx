import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Markdown } from './Markdown';

const TOOL_LABELS: Record<string, string> = {
  get_store: 'Read the store',
  save_policy: 'Saved the policy',
  run_proof: 'Ran the proof',
  publish_policy: 'Published',
};

const humanize = (name: string) => {
  const words = name.replace(/[_-]+/g, ' ').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const safeParse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
};

const unwrap = (output: unknown): Record<string, unknown> => {
  const value = typeof output === 'string' ? safeParse(output) : output;
  if (value && typeof value === 'object' && 'type' in value && 'value' in value) return unwrap((value as { value: unknown }).value);
  return (value ?? {}) as Record<string, unknown>;
};

const isFailure = (output: unknown) => {
  const value = typeof output === 'string' ? safeParse(output) : output;
  return !!value && typeof value === 'object' && ['error-text', 'error-json'].includes(String((value as { type?: unknown }).type));
};

const resultSummary = (name: string, output: unknown): { text: string; tone: 'ok' | 'warn' } => {
  if (isFailure(output)) return { text: 'Failed, retrying', tone: 'warn' };
  const data = unwrap(output);
  if (name === 'save_policy') {
    return data.saved
      ? { text: `Saved as version ${data.version}`, tone: 'ok' }
      : { text: `Needs fixing: ${(data.issues as string[] | undefined)?.length ?? 0} issue(s)`, tone: 'warn' };
  }
  if (name === 'run_proof') {
    if (data.error) return { text: String(data.error), tone: 'warn' };
    const failed = Number(data.failed ?? 0);
    return { text: `${data.passed} passed${failed ? `, ${failed} failed` : ''}`, tone: failed ? 'warn' : 'ok' };
  }
  if (name === 'publish_policy') {
    return data.published ? { text: `Version ${data.version} is live`, tone: 'ok' } : { text: String(data.reason ?? 'Not published'), tone: 'warn' };
  }
  return { text: 'Done', tone: 'ok' };
};

/* ---------------------------------------------------------------- */

const Sparkle = ({ active }: { active?: boolean }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" className={`sparkle ${active ? 'on' : ''}`} aria-hidden="true">
    <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
  </svg>
);

const Chevron = ({ open, side }: { open: boolean; side?: boolean }) => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    className="chev"
    style={{ transform: side ? (open ? 'rotate(0deg)' : 'rotate(-90deg)') : open ? 'rotate(180deg)' : 'none' }}
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/** Animates open and closed without measuring heights. */
export const Collapse = ({ open, children }: { open: boolean; children: ReactNode }) => (
  <div className={`collapse ${open ? 'open' : ''}`}>
    <div>{children}</div>
  </div>
);

/** Reasoning: open while the agent thinks, folds away once it is done. */
export const Thinking = ({ text, live }: { text: string; live?: boolean }) => {
  const [open, setOpen] = useState(!!live);
  const [seconds, setSeconds] = useState(0);
  const started = useRef(Date.now());
  const wasLive = useRef(!!live);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (live) {
      setOpen(true);
      wasLive.current = true;
      const id = window.setInterval(() => setSeconds(Math.floor((Date.now() - started.current) / 1000)), 1000);
      return () => window.clearInterval(id);
    }
    if (wasLive.current) {
      const timer = window.setTimeout(() => {
        setOpen(false);
        wasLive.current = false;
      }, 600);
      return () => window.clearTimeout(timer);
    }
  }, [live]);

  useEffect(() => {
    const el = scrollRef.current;
    if (live && el) el.scrollTop = el.scrollHeight;
  }, [text, live]);

  const label = live ? `Thinking${seconds ? ` for ${seconds}s` : ''}` : seconds ? `Thought for ${seconds}s` : 'Thought';

  return (
    <div className="think">
      <button type="button" className="ghost-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Sparkle active={live} />
        <span className={live ? 'shimmer' : ''}>{label}</span>
        <Chevron open={open} />
      </button>
      <Collapse open={open}>
        <div className="think-body" ref={scrollRef}>
          <p>
            {text.trim()}
            {live && <span className="think-caret" />}
          </p>
        </div>
      </Collapse>
    </div>
  );
};

const TOOL_ICONS: Record<string, ReactNode> = {
  get_store: (
    <>
      <path d="M5 9h14l-1.2 10H6.2z" />
      <path d="M9 9V7.5a3 3 0 0 1 6 0V9" />
    </>
  ),
  save_policy: (
    <>
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 9h6M9 13h6M9 17h3" />
    </>
  ),
  run_proof: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M8.5 12.2l2.4 2.4 4.6-5" />
    </>
  ),
  publish_policy: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M4 12h16M12 4c2.5 2.6 2.5 13.4 0 16M12 4c-2.5 2.6-2.5 13.4 0 16" />
    </>
  ),
};

const ToolIcon = ({ name }: { name: string }) => (
  <svg viewBox="0 0 24 24" className="tool-ico" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {TOOL_ICONS[name] ?? <path d="M14.5 5.5a4 4 0 0 0-5 5L4 16v4h4l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z" />}
    </g>
  </svg>
);

export interface ToolCallView {
  name: string;
  output?: unknown;
  pending?: boolean;
}

/** Consecutive tool calls, folded into one line such as "3 tool calls". */
export const ToolGroup = ({ tools, live }: { tools: ToolCallView[]; live?: boolean }) => {
  const [open, setOpen] = useState(!!live);
  const running = tools.some((tool) => tool.pending);
  const summaries = tools.map((tool) => (tool.output === undefined ? null : resultSummary(tool.name, tool.output)));
  const warnings = summaries.filter((s) => s?.tone === 'warn').length;
  const latest = [...summaries].reverse().find(Boolean);

  return (
    <div className="tools">
      <button type="button" className="ghost-toggle small" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <Chevron open={open} side />
        <span className={running ? 'shimmer' : ''}>
          {tools.length} tool {tools.length === 1 ? 'call' : 'calls'}
        </span>
        {!open && latest && <span className={`tools-peek ${latest.tone}`}>{latest.text}</span>}
        {!open && warnings > 1 && <span className="tools-peek warn">{warnings} need attention</span>}
      </button>
      <Collapse open={open}>
        <div className="tool-rows">
          {tools.map((tool, index) => {
            const summary = summaries[index];
            return (
              <div key={`${tool.name}-${index}`} className="tool-row" style={{ animationDelay: `${index * 40}ms` }}>
                <ToolIcon name={tool.name} />
                <span className="tool-label">{TOOL_LABELS[tool.name] ?? humanize(tool.name)}</span>
                {tool.pending ? (
                  <span className="tool-out shimmer">Running</span>
                ) : (
                  summary && <span className={`tool-out ${summary.tone}`}>{summary.text}</span>
                )}
                <code className="tool-name">{tool.name}</code>
              </div>
            );
          })}
        </div>
      </Collapse>
    </div>
  );
};

/* ---------------------------------------------------------------- */

const PIXEL_DELAYS = Array.from({ length: 9 }, (_, i) => ((i % 3) + Math.abs(Math.floor(i / 3) - 1)) * 90);

/** The line under a running agent turn: pixel grid, label and a live timer. */
export const PixelLoader = ({ label }: { label: string }) => {
  const [tenths, setTenths] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTenths((value) => value + 1), 100);
    return () => window.clearInterval(id);
  }, []);
  const seconds = tenths / 10;
  const elapsed = seconds < 60 ? `${seconds.toFixed(1)}s` : `${Math.floor(seconds / 60)}m ${(seconds % 60).toFixed(0)}s`;
  return (
    <div className="pixel-loader" role="status">
      <span className="pixels" aria-hidden="true">
        {PIXEL_DELAYS.map((delay, index) => (
          <i key={index} style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
      <span className="shimmer">{label}</span>
      <span className="elapsed">{elapsed}</span>
    </div>
  );
};

export const AgentText = ({ text }: { text: string }) => <Markdown text={text} />;
