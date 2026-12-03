import { useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';
import type { AgentChatMessage as AgentChatMessageData } from '../../hooks/useAgent';
import { AgentToolCard } from './AgentToolCard';

const markdownComponents = {
  p: ({ children }: { children?: React.ReactNode }) => <p className="mb-2 last:mb-0">{children}</p>,
  ul: ({ children }: { children?: React.ReactNode }) => <ul className="list-disc pl-4 mb-2 space-y-0.5">{children}</ul>,
  ol: ({ children }: { children?: React.ReactNode }) => <ol className="list-decimal pl-4 mb-2 space-y-0.5">{children}</ol>,
  strong: ({ children }: { children?: React.ReactNode }) => <strong className="font-semibold">{children}</strong>,
  code: ({ children }: { children?: React.ReactNode }) => (
    <code className="bg-surface-700 px-1 py-0.5 rounded text-xs">{children}</code>
  ),
};

export function AgentChatMessage({ message }: { message: AgentChatMessageData }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const text = message.parts
    .flatMap((part) => (part.type === 'text' ? [part.text] : []))
    .join('\n\n')
    .trim();

  const handleCopy = (): void => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (message.parts.length === 0) return null;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] rounded-xl px-4 py-2.5 ${
          isUser
            ? 'bg-accent-500 text-white'
            : `bg-surface-800 text-text-primary ${message.error ? 'border border-red-500/40' : ''}`
        }`}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap break-words">{text}</p>
        ) : (
          message.parts.map((part, index) =>
            part.type === 'tool' ? (
              <AgentToolCard key={part.tool.id} tool={part.tool} />
            ) : (
              <div key={index} className="text-sm break-words my-1">
                <Markdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
                  {part.text}
                </Markdown>
              </div>
            ),
          )
        )}
        {!isUser && text && (
          <div className="flex items-center gap-2 mt-1.5">
            <button onClick={handleCopy} className="text-text-muted hover:text-text-primary transition-colors">
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
