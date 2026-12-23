import { Fragment, type ReactNode } from 'react';

const inline = (text: string): ReactNode[] =>
  text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((chunk, index) => {
    if (chunk.startsWith('**') && chunk.endsWith('**')) return <strong key={index}>{chunk.slice(2, -2)}</strong>;
    if (chunk.startsWith('`') && chunk.endsWith('`')) return <code key={index}>{chunk.slice(1, -1)}</code>;
    return <Fragment key={index}>{chunk}</Fragment>;
  });

export const Markdown = ({ text }: { text: string }) => {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className="markdown">
      {blocks.map((block, index) => {
        const lines = block.split('\n');
        if (lines.every((line) => /^\s*([-*]|\d+\.)\s/.test(line))) {
          return (
            <ul key={index}>
              {lines.map((line, i) => (
                <li key={i}>{inline(line.replace(/^\s*([-*]|\d+\.)\s/, ''))}</li>
              ))}
            </ul>
          );
        }
        if (/^#{1,4}\s/.test(block)) return <h4 key={index}>{inline(block.replace(/^#+\s/, ''))}</h4>;
        return <p key={index}>{inline(block)}</p>;
      })}
    </div>
  );
};
