import { memo } from 'react';
import { ViewportPortal } from '@xyflow/react';
import type { AlignmentGuide } from '../../utils/alignmentGuides';

interface AlignmentGuidesOverlayProps {
  guides: AlignmentGuide[];
}

/** Draws dashed alignment guides in flow coordinates; renders nothing when there are none. */
export const AlignmentGuidesOverlay = memo(function AlignmentGuidesOverlay({
  guides,
}: AlignmentGuidesOverlayProps) {
  if (guides.length === 0) return null;

  return (
    <ViewportPortal>
      <svg
        className="absolute top-0 left-0 overflow-visible pointer-events-none text-accent-400"
        style={{ zIndex: 2000 }}
        width={1}
        height={1}
        aria-hidden="true"
      >
        {guides.map((guide) => {
          const vertical = guide.orientation === 'vertical';
          return (
            <line
              key={`${guide.orientation}-${guide.position}`}
              x1={vertical ? guide.position : guide.start}
              y1={vertical ? guide.start : guide.position}
              x2={vertical ? guide.position : guide.end}
              y2={vertical ? guide.end : guide.position}
              stroke="currentColor"
              strokeWidth={1}
              strokeDasharray="6 4"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
    </ViewportPortal>
  );
});
