import { useState, useRef, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollText } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspaceStore';

/** Button + popover for editing the active workspace's system prompt. */
export function WorkspacePromptEditor(): React.JSX.Element | null {
  const { t } = useTranslation();
  const active = useWorkspaceStore((s) =>
    s.workspaces.find((w) => w.id === s.activeWorkspaceId)
  );
  const setWorkspaceSystemPrompt = useWorkspaceStore((s) => s.setWorkspaceSystemPrompt);

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const hasPrompt = Boolean(active?.systemPrompt?.trim());

  const commit = useCallback(() => {
    if (active && draft !== (active.systemPrompt ?? '')) {
      setWorkspaceSystemPrompt(active.id, draft);
    }
    setOpen(false);
  }, [active, draft, setWorkspaceSystemPrompt]);

  const toggle = useCallback(() => {
    if (open) {
      commit();
    } else {
      setDraft(active?.systemPrompt ?? '');
      setOpen(true);
    }
  }, [open, commit, active]);

  // Save and close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        commit();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, commit]);

  if (!active) return null;

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={toggle}
        className={`p-1 transition-colors ${
          hasPrompt ? 'text-accent-400 hover:text-accent-500' : 'text-text-muted hover:text-text-primary'
        }`}
        title={t('workspace.systemPrompt')}
      >
        <ScrollText size={13} />
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-80 bg-surface-900 border border-border rounded-lg shadow-xl z-50 p-3">
          <label className="block text-xs font-medium text-text-secondary mb-1">
            {t('workspace.systemPrompt')}
          </label>
          <textarea
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
            }}
            rows={6}
            placeholder={t('workspace.systemPromptPlaceholder')}
            className="w-full bg-surface-800 border border-border rounded-lg px-3 py-2 text-sm text-text-primary focus:border-accent-500/50 focus:outline-none transition-colors resize-y"
          />
          <p className="text-[10px] text-text-muted mt-1">
            {t('workspace.systemPromptDescription')}
          </p>
          <div className="flex justify-end mt-2">
            <button
              onClick={commit}
              className="px-3 py-1 text-xs bg-accent-500 hover:bg-accent-600 text-white rounded-md transition-colors"
            >
              {t('common.save')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
