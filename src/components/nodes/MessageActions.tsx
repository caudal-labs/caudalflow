import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, GitBranch } from 'lucide-react';

interface MessageActionsProps {
  content: string;
  /** When provided, shows a "branch from this message" button. */
  onBranch?: () => void;
  /** Keep the row visible instead of revealing it on hover/focus. */
  alwaysVisible?: boolean;
  align?: 'start' | 'end';
}

const buttonBase = 'p-1 rounded-md text-text-muted hover:bg-surface-800 transition-colors';

export function MessageActions({
  content,
  onBranch,
  alwaysVisible = false,
  align = 'start',
}: MessageActionsProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const resetTimeoutRef = useRef<number | null>(null);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(content || '');
      setCopied(true);
      if (resetTimeoutRef.current !== null) {
        window.clearTimeout(resetTimeoutRef.current);
      }
      resetTimeoutRef.current = window.setTimeout(() => {
        setCopied(false);
        resetTimeoutRef.current = null;
      }, 1500);
    } catch (error) {
      console.error('Failed to copy message content', error);
    }
  }, [content]);

  useEffect(() => {
    return () => {
      if (resetTimeoutRef.current !== null) {
        window.clearTimeout(resetTimeoutRef.current);
      }
    };
  }, []);

  const copyLabel = copied ? t('chat.copiedMessage') : t('chat.copyMessage');

  return (
    <div
      data-message-actions
      className={`flex items-center gap-0.5 mt-1 transition-opacity ${
        align === 'end' ? 'justify-end' : 'justify-start'
      } ${alwaysVisible ? '' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'}`}
    >
      <button
        type="button"
        aria-label={copyLabel}
        title={copyLabel}
        data-state={copied ? 'copied' : 'idle'}
        onClick={handleCopy}
        className={`${buttonBase} hover:text-text-primary`}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </button>
      {onBranch && (
        <button
          type="button"
          aria-label={t('chat.branchFromMessage')}
          title={t('chat.branchFromMessage')}
          onClick={onBranch}
          className={`${buttonBase} hover:text-accent-400`}
        >
          <GitBranch size={14} />
        </button>
      )}
    </div>
  );
}
