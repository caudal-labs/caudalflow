import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';
import { Merge } from 'lucide-react';
import { useFlowStore } from '../../stores/flowStore';

interface MergePlanArgs {
  title?: string;
  nodeIds?: string[];
  rationale?: string;
  steps?: string[];
}

export function MergePlanCard({ args }: { args: MergePlanArgs }) {
  const { t } = useTranslation();
  const topics = useFlowStore(
    useShallow((state) =>
      state.nodes.filter((node) => args.nodeIds?.includes(node.id)).map((node) => node.data.topic),
    ),
  );

  return (
    <div className="my-2 rounded-lg border border-border bg-surface-950 p-3 text-text-primary shadow-lg">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
        <Merge size={15} className="text-accent-400" />
        <span>{args.title ?? t('copilot.chat.mergePlan')}</span>
      </div>
      {args.rationale && <p className="mb-2 text-xs leading-5 text-text-secondary">{args.rationale}</p>}
      <div className="mb-2 flex flex-wrap gap-1.5">
        {topics.map((topic, index) => (
          <span key={`${topic}-${index}`} className="rounded-full bg-surface-800 px-2 py-0.5 text-[11px] text-text-secondary">
            {topic}
          </span>
        ))}
      </div>
      {args.steps?.length ? (
        <ol className="space-y-1 text-xs text-text-secondary">
          {args.steps.map((step, index) => (
            <li key={`${step}-${index}`}>{index + 1}. {step}</li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
