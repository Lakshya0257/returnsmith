export type StreamBlock =
  | { kind: 'think'; text: string; open: boolean }
  | { kind: 'text'; text: string }
  | { kind: 'tool-call'; name: string; input: string }
  | { kind: 'tool-result'; name: string; output: string }
  | { kind: 'error'; text: string };

const unescape = (value: string) => value.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export const parseStream = (raw: string): StreamBlock[] => {
  const blocks: StreamBlock[] = [];
  const pattern = /<think>([\s\S]*?)(<\/think>|$)|<part type="([\w-]+)"(?: (?:input|output)="([^"]*)")?>([\s\S]*?)<\/part>/g;
  let cursor = 0;
  const pushText = (text: string) => {
    if (text.trim()) blocks.push({ kind: 'text', text });
  };
  for (const match of raw.matchAll(pattern)) {
    pushText(raw.slice(cursor, match.index));
    cursor = (match.index ?? 0) + match[0].length;
    if (match[0].startsWith('<think>')) {
      if (match[1].trim()) blocks.push({ kind: 'think', text: match[1], open: match[2] !== '</think>' });
      continue;
    }
    const [, , , type, attribute = '', body] = match;
    if (type === 'tool-call') blocks.push({ kind: 'tool-call', name: body, input: unescape(attribute) });
    if (type === 'tool-result') blocks.push({ kind: 'tool-result', name: body, output: unescape(attribute) });
    if (type === 'tool-error') blocks.push({ kind: 'tool-result', name: body, output: '{"type":"error-text","value":"failed"}' });
    if (type === 'error') blocks.push({ kind: 'error', text: body });
  }
  pushText(raw.slice(cursor));
  return blocks;
};
