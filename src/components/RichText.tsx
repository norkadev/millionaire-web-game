import React from 'react';
import { parseInlineCode } from '../game/engine';

interface RichTextProps {
  text: string;
  codeClassName?: string;
}

export const RichText: React.FC<RichTextProps> = ({
  text,
  codeClassName = 'px-1.5 py-0.5 mx-0.5 rounded bg-slate-900/10 text-amber-800 dark:bg-amber-300/12 dark:text-amber-300 font-mono text-[0.92em]',
}) => {
  const tokens = parseInlineCode(text);
  return (
    <>
      {tokens.map((token, idx) =>
        token.type === 'code' ? (
          <code key={idx} className={codeClassName}>
            {token.value}
          </code>
        ) : (
          <React.Fragment key={idx}>{token.value}</React.Fragment>
        )
      )}
    </>
  );
};
