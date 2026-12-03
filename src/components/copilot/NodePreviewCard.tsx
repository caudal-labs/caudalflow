import { useTranslation } from 'react-i18next';
import { useReactFlow } from '@xyflow/react';
import { Eye, Sparkles } from 'lucide-react';
import { useFlowStore } from '../../stores/flowStore';
import { useChatStore } from '../../stores/chatStore';
import { focusAndHighlightNode } from '../../utils/focusNode';
import type { ChatMessage } from '../../types/chat';

const EMPTY_MESSAGES: ChatMessage[] = [];

interface NodePreviewArgs {
  nodeId?: string;
  title?: string;
  summary?: string;
}

export function NodePreviewCard({ args }: { args: NodePreviewArgs }) {
  const { t } = useTranslation();
  const { setCenter } = useReactFlow();
  const node = useFlowStore((state) => state.nodes.find((item) => item.id === args.nodeId));
  const messages = useChatStore((state) =>
    args.nodeId ? state.conversations[args.nodeId]?.messages ?? EMPTY_MESSAGES : EMPTY_MESSAGES,
  );
  const title = args.title ?? node?.data.topic ?? t('copilot.chat.nodePreview');
  const body =
    args.summary ??
    [...messages].reverse().find((message) => message.role === 'assistant')?.content ??
    t('copilot.chat.noAssistantReply');

  return (
    <div className="my-2 rounded-lg border border-border bg-surface-950 p-3 text-text-primary shadow-lg">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Sparkles size={15} className="text-accent-400" />
        <span className="truncate">{title}</span>
      </div>
      <p className="line-clamp-4 text-xs leading-5 text-text-secondary">{body}</p>
      {node && (
        <button
          type="button"
          onClick={() => focusAndHighlightNode(node.id, setCenter)}
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-xs text-text-primary transition-colors hover:border-accent-500 hover:text-accent-300"
        >
          <Eye size={13} />
          {t('copilot.chat.focus')}
        </button>
      )}
    </div>
  );
}
