import React, { useState, useEffect } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { a11yDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import CopyIcon from './icons/CopyIcon';
import CheckIcon from './icons/CheckIcon';

interface CodeBlockProps {
  code: string;
  language: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (isCopied) {
        const timer = setTimeout(() => setIsCopied(false), 2000);
        return () => clearTimeout(timer);
    }
  }, [isCopied]);

  const handleCopy = () => {
    if (code) {
        navigator.clipboard.writeText(code).then(() => {
            setIsCopied(true);
        });
    }
  };

  return (
    <div className="relative bg-[#2d2d2d] rounded-lg h-full flex flex-col">
      <div className="flex justify-between items-center px-4 py-2 bg-surface rounded-t-lg">
        <span className="text-secondary-text text-sm font-mono uppercase">{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 text-secondary-text hover:text-primary-text transition-colors disabled:cursor-not-allowed"
          disabled={!code}
        >
          {isCopied ? <CheckIcon className="w-4 h-4 text-success" /> : <CopyIcon className="w-4 h-4" />}
          <span className="text-sm">{isCopied ? 'Copied!' : 'Copy code'}</span>
        </button>
      </div>
      <div className="flex-grow overflow-auto scrollbar-thin scrollbar-thumb-primary-accent/50 scrollbar-track-background">
        <SyntaxHighlighter
            language={language}
            style={a11yDark}
            customStyle={{ margin: 0, height: '100%', background: 'transparent' }}
            codeTagProps={{ style: { fontFamily: 'monospace' }}}
            wrapLines={true}
            wrapLongLines={true}
        >
            {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};

export default CodeBlock;
