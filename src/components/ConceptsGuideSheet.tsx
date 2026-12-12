import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react';
import { ConceptDefinition, MANAGEMENT_CONCEPTS } from '../sim/concepts';
import { ConceptId, SimulationState } from '../sim/types';

interface ConceptsGuideSheetProps {
  sim: SimulationState;
  onClose: () => void;
  onReadActiveLesson: () => void;
  onFocusConcept: (concept: ConceptDefinition) => void;
  onRestartLessons: () => void;
}

export const ConceptsGuideSheet: React.FC<ConceptsGuideSheetProps> = ({
  sim,
  onClose,
  onReadActiveLesson,
  onFocusConcept,
  onRestartLessons,
}) => {
  const activeDef =
    sim.activeConceptIndex < MANAGEMENT_CONCEPTS.length
      ? MANAGEMENT_CONCEPTS[sim.activeConceptIndex]
      : null;

  const [expandedId, setExpandedId] = useState<ConceptId | null>(
    activeDef?.id ?? MANAGEMENT_CONCEPTS[0].id
  );
  const masteredCount = sim.conceptsMastered.length;
  const totalCount = MANAGEMENT_CONCEPTS.length;

  return (
    <aside
      aria-label="Management Concepts Guide"
      data-testid="concepts-guide-sheet"
      className="fixed inset-x-2 bottom-[62px] max-h-[58dvh] [@media(max-height:500px)]:left-2 [@media(max-height:500px)]:right-auto [@media(max-height:500px)]:top-[52px] [@media(max-height:500px)]:bottom-[60px] [@media(max-height:500px)]:w-[320px] [@media(max-height:500px)]:max-h-none [@media(max-height:500px)]:rounded-xl lg:left-1/2 lg:-translate-x-1/2 lg:top-[72px] lg:bottom-auto lg:w-[540px] lg:max-h-[76vh] lg:rounded-xl z-30 rounded-t-2xl border border-[#2A4068] bg-[#0A1324] shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Mobile portrait drag handle */}
      <div className="flex lg:hidden [@media(max-height:500px)]:hidden justify-center pt-2 pb-0.5 bg-[#08101E]">
        <div className="w-10 h-1 rounded-full bg-[#334B70]" aria-hidden="true" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#1E2E4D] bg-[#08101E]">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-[#D4A359] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="font-editorial text-sm lg:text-base font-semibold text-[#F8FAFC] truncate">
              1-by-1 Management Lessons
            </h2>
            <div className="text-[11px] font-mono tabular-nums text-[#9EB0CE]">
              {masteredCount}/{totalCount} mastered · Completed only by your actions
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close concepts guide"
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#8FA2C2] hover:text-[#F8FAFC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Concept Mastery Progress Strip */}
      <div className="px-4 py-2 bg-[#0C172B] border-b border-[#1A2A47] flex items-center justify-between gap-3">
        <div className="grid grid-cols-7 gap-1 flex-1" aria-hidden="true">
          {MANAGEMENT_CONCEPTS.map((c, idx) => {
            const mastered = sim.conceptsMastered.includes(c.id);
            const isActive = idx === sim.activeConceptIndex && sim.lessonStage !== 'completed_all';
            return (
              <div
                key={c.id}
                className={`h-1.5 rounded-full transition-colors ${
                  mastered
                    ? 'bg-[#34D399]'
                    : isActive
                      ? 'bg-[#D4A359]'
                      : 'bg-[#1D2F4F]'
                }`}
              />
            );
          })}
        </div>
        {sim.lessonStage === 'completed_all' && (
          <button
            type="button"
            onClick={() => {
              onRestartLessons();
              onClose();
            }}
            className="text-[11px] font-medium text-[#93C5FD] hover:text-[#F8FAFC] inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Replay Track
          </button>
        )}
      </div>

      {/* Sequential 1-7 Concept List */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2 text-xs">
        {MANAGEMENT_CONCEPTS.map((concept, idx) => {
          const mastered = sim.conceptsMastered.includes(concept.id);
          const isActive =
            idx === sim.activeConceptIndex && sim.lessonStage !== 'completed_all';
          const isUpNext = !mastered && !isActive;
          const isOpen = expandedId === concept.id;

          return (
            <div
              key={concept.id}
              data-testid={`concept-row-${concept.lessonNumber}`}
              className={`rounded-lg border transition-colors ${
                mastered
                  ? 'border-[#34D399]/35 bg-[#0D1E2B]'
                  : isActive
                    ? 'border-[#D4A359]/55 bg-[#142038]'
                    : 'border-[#1B2B49] bg-[#0B1426]/80'
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : concept.id)}
                className="w-full flex items-center justify-between gap-2.5 p-3 text-left cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {mastered ? (
                    <CheckCircle2
                      className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : isActive ? (
                    <Compass
                      className="w-4 h-4 text-[#D4A359] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="w-3.5 h-3.5 text-[#566D96] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[10px] text-[#8FA2C2]">
                        {concept.lessonNumber}.
                      </span>
                      <span
                        className={`font-semibold ${
                          isUpNext ? 'text-[#9EB0CE]' : 'text-[#F8FAFC]'
                        }`}
                      >
                        {concept.shortTitle}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase tracking-wider ${
                          mastered
                            ? 'text-[#34D399]'
                            : isActive
                              ? 'text-[#D4A359]'
                              : 'text-[#647CA3]'
                        }`}
                      >
                        · {mastered ? 'Mastered' : isActive ? 'Active Lesson' : 'Up Next'}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        isUpNext ? 'text-[#7C91B4]' : 'text-[#C2CFE3]'
                      }`}
                    >
                      {concept.oneLiner}
                    </p>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-[#8FA2C2] shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[#8FA2C2] shrink-0" aria-hidden="true" />
                )}
              </button>

              {isOpen && (
                <div className="px-3 pb-3 pt-1.5 border-t border-[#1D2F50] space-y-2.5">
                  <p className="text-[11px] text-[#DCE5F4] leading-relaxed">
                    {concept.onYourFloor}
                  </p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] text-[#9EB0CE] leading-snug">
                      {isUpNext
                        ? `Unlocks automatically after Lesson ${concept.lessonNumber - 1}.`
                        : concept.howToTry}
                    </span>

                    {isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onReadActiveLesson();
                        }}
                        data-testid="guide-read-active-lesson-btn"
                        className="min-h-[36px] px-3 rounded-lg bg-[#D4A359] hover:bg-[#E2B66E] text-[#070D19] text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Read Lesson</span>
                      </button>
                    )}

                    {mastered && (
                      <button
                        type="button"
                        onClick={() => {
                          onFocusConcept(concept);
                          onClose();
                        }}
                        className="min-h-[36px] px-3 rounded-lg border border-[#34D399]/40 bg-[#0D2B24] hover:bg-[#133A30] text-[#6EE7B7] text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Show Floor</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
