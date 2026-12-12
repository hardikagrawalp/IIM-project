import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Lightbulb,
  X,
} from 'lucide-react';
import { CONCEPT_BY_ID } from '../sim/concepts';
import { ConceptInsightToast, ViewLens } from '../sim/types';

interface PrincipleInsightCardProps {
  insight: ConceptInsightToast | null;
  hiddenByTutorial: boolean;
  onDismiss: () => void;
  onShowOnFloor: (opts: { employeeId?: string; lens?: ViewLens }) => void;
}

export const PrincipleInsightCard: React.FC<PrincipleInsightCardProps> = ({
  insight,
  hiddenByTutorial,
  onDismiss,
  onShowOnFloor,
}) => {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [insight?.id]);

  if (!insight || hiddenByTutorial) return null;

  const concept = CONCEPT_BY_ID[insight.conceptId];
  const borderClass =
    insight.tone === 'positive'
      ? 'border-[#34D399]/55'
      : insight.tone === 'warning'
        ? 'border-[#F59E0B]/60'
        : 'border-[#60A5FA]/55';
  const accentText =
    insight.tone === 'positive'
      ? 'text-[#34D399]'
      : insight.tone === 'warning'
        ? 'text-[#FBBF24]'
        : 'text-[#93C5FD]';

  const hasFocusAction = Boolean(
    insight.focusEmployeeId ||
      insight.recommendedLens ||
      concept.focusEmployeeId ||
      concept.recommendedLens
  );

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="principle-insight-card"
      className="pointer-events-none absolute top-[56px] lg:top-2 inset-x-2 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 lg:w-[460px] z-20 flex justify-center"
    >
      <div
        className={`pointer-events-auto w-full rounded-xl border ${borderClass} bg-[#091326]/96 px-3 py-2.5 shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              {insight.tone === 'positive' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#34D399] shrink-0" aria-hidden="true" />
              ) : insight.tone === 'warning' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
              ) : (
                <Lightbulb className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" aria-hidden="true" />
              )}
              <span
                className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${accentText} truncate`}
              >
                {concept.shortTitle}
              </span>
              <span className="text-[10px] text-[#7D90B0] shrink-0">
                · {concept.theorist}
              </span>
            </div>

            <div className="text-xs font-semibold text-[#F8FAFC] leading-snug">
              {insight.headline}
            </div>
            <p className="text-[11px] text-[#C2CFE3] leading-snug mt-0.5">
              {insight.detail}
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss principle insight"
            className="min-w-[30px] min-h-[30px] inline-flex items-center justify-center rounded-lg text-[#8FA2C2] hover:text-[#F8FAFC] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action row: Why? expand + Show me on floor */}
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="min-h-[30px] px-2.5 rounded-lg border border-[#24385D] bg-[#101D36] hover:bg-[#17294A] text-[11px] font-medium text-[#E6EDF7] inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3 h-3 text-[#D4A359]" aria-hidden="true" />
            <span>{expanded ? 'Hide Why' : 'Why it works'}</span>
            {expanded ? (
              <ChevronUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3 h-3" aria-hidden="true" />
            )}
          </button>

          {hasFocusAction && (
            <button
              type="button"
              onClick={() =>
                onShowOnFloor({
                  employeeId: insight.focusEmployeeId ?? concept.focusEmployeeId,
                  lens: insight.recommendedLens ?? concept.recommendedLens,
                })
              }
              className="min-h-[30px] px-2.5 rounded-lg bg-[#D4A359]/18 border border-[#D4A359]/50 text-[11px] font-semibold text-[#F2D091] hover:bg-[#D4A359]/28 inline-flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>Show on Floor</span>
            </button>
          )}
        </div>

        {/* Expanded plain-English theory insight */}
        {expanded && (
          <div className="mt-2 pt-2 border-t border-[#1D3054] space-y-1.5 text-[11px]">
            <p className="text-[#DCE5F4] leading-relaxed">{concept.whyItMatters}</p>
            <p className="text-[#D4A359] font-medium">
              Try on floor: <span className="text-[#E6EDF7] font-normal">{concept.howToTry}</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
