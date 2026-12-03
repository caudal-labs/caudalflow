import { useTranslation } from 'react-i18next';
import { AlertTriangle, Check } from 'lucide-react';
import type { AgentToolActivity } from '../../hooks/useAgent';
import { BranchProposalCard } from './BranchProposalCard';
import { ChartRenderer } from './ChartRenderer';
import { MergePlanCard } from './MergePlanCard';
import { NodePreviewCard } from './NodePreviewCard';

/** One tool call in the assistant chat: a generative-UI card, or a one-line canvas action. */
export function AgentToolCard({ tool }: { tool: AgentToolActivity }) {
  const { t } = useTranslation();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- input was validated against the tool schema
  const args = tool.input as any;

  if (tool.ok) {
    switch (tool.name) {
      case 'renderChart':
        return <ChartRenderer args={args} />;
      case 'renderBranchProposal':
        return <BranchProposalCard args={args} />;
      case 'renderMergePlan':
        return <MergePlanCard args={args} />;
      case 'renderNodePreview':
        return <NodePreviewCard args={args} />;
    }
  }

  const label = t(`copilot.tools.${tool.name}`, { defaultValue: tool.name });
  return (
    <div
      className={`my-1 flex items-start gap-1.5 rounded-md border px-2 py-1 text-[11px] ${
        tool.ok ? 'border-border text-text-secondary' : 'border-red-500/40 text-red-300'
      }`}
      title={tool.output}
    >
      {tool.ok ? <Check size={12} className="mt-0.5 shrink-0 text-accent-400" /> : <AlertTriangle size={12} className="mt-0.5 shrink-0" />}
      <span className="min-w-0 break-words">
        <span className="font-medium">{label}</span>
        {args?.topic || args?.title ? `: ${args.topic ?? args.title}` : ''}
        {!tool.ok && ` (${tool.output})`}
      </span>
    </div>
  );
}
