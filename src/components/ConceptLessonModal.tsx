import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  PauseCircle,
  Sparkles,
} from 'lucide-react';
import {
  CONCEPT_BY_ID,
  ConceptDefinition,
  MANAGEMENT_CONCEPTS,
} from '../sim/concepts';
import { LessonDebriefPayload, LessonStage } from '../sim/types';

interface ConceptLessonModalProps {
  lessonStage: LessonStage;
  activeConcept: ConceptDefinition | null;
  debrief: LessonDebriefPayload | null;
  onBeginPractice: () => void;
  onHideGuide: () => void;
  onAdvanceDebrief: (openNextBriefing: boolean) => void;
}

export const ConceptLessonModal: React.FC<ConceptLessonModalProps> = ({
  lessonStage,
  activeConcept,
  debrief,
  onBeginPractice,
  onHideGuide,
  onAdvanceDebrief,
}) => {
  const totalLessons = MANAGEMENT_CONCEPTS.length;

  // BRIEFING MODE: Introduces the active 1-by-1 concept with clock paused
  if (lessonStage === 'briefing' && activeConcept) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Lesson ${activeConcept.lessonNumber} of ${totalLessons}: ${activeConcept.shortTitle}`}
        data-testid="concept-lesson-modal"
        data-mode="briefing"
        className="fixed inset-0 z-50 bg-[#050A15]/88 flex items-center justify-center p-3 sm:p-4"
      >
        <div className="w-full max-w-[500px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-[#2D4570] bg-[#0B1426] shadow-2xl">
          {/* Header */}
          <div className="px-5 pt-4 pb-3.5 border-b border-[#1D3050] bg-[#08101E]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#9EB0CE]">
              <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] text-[#D4A359]">
                <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Lesson {activeConcept.lessonNumber} of {totalLessons} ·{' '}
                {activeConcept.theorist}
              </span>
              <span className="inline-flex items-center gap-1 text-[#93C5FD] shrink-0">
                <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Clock Paused
              </span>
            </div>

            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#F8FAFC] mt-2 leading-tight">
              {activeConcept.shortTitle}
            </h2>

            {/* 7-step progress rail */}
            <div className="grid grid-cols-7 gap-1.5 mt-3" aria-hidden="true">
              {MANAGEMENT_CONCEPTS.map((c) => {
                const isDone = c.lessonNumber < activeConcept.lessonNumber;
                const isCurrent = c.lessonNumber === activeConcept.lessonNumber;
                return (
                  <div
                    key={c.id}
                    className={`h-1.5 rounded-full ${
                      isDone
                        ? 'bg-[#34D399]'
                        : isCurrent
                          ? 'bg-[#D4A359]'
                          : 'bg-[#1D2F4F]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Focused 3-part lesson body */}
          <div className="px-5 py-4 space-y-3.5 text-sm">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#8FA2C2] mb-1">
                The Principle
              </div>
              <p className="text-[#F1F5F9] font-medium leading-relaxed">
                {activeConcept.oneLiner}
              </p>
            </div>

            <div className="rounded-xl border border-[#1E3356] bg-[#0E1B33] p-3.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#93C5FD] mb-1">
                On Your Floor Right Now
              </div>
              <p className="text-[13px] text-[#DCE5F4] leading-relaxed">
                {activeConcept.onYourFloor}
              </p>
            </div>

            <div className="rounded-xl border border-[#D4A359]/40 bg-[#1B1914] p-3.5">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#F2D091] mb-1">
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Try This Now</span>
              </div>
              <p className="text-[13px] text-[#F8FAFC] leading-relaxed">
                {activeConcept.howToTry}
              </p>
            </div>
          </div>

          {/* Footer CTAs */}
          <div className="px-5 pb-5 pt-2 flex flex-col gap-2">
            <button
              type="button"
              onClick={onBeginPractice}
              data-testid="lesson-got-it-btn"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#D4A359] hover:bg-[#E2B66E] active:bg-[#C69347] text-[#070D19] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
            >
              <span>Got It — Let Me Try</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onHideGuide}
              data-testid="lesson-hide-guide-btn"
              className="w-full min-h-[36px] text-xs font-medium text-[#8FA2C2] hover:text-[#CBD5E1] transition-colors cursor-pointer"
            >
              Hide Lesson Guide (you can reopen anytime from Concepts)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // DEBRIEF MODE: Confirms what the player just executed with clock paused
  if (lessonStage === 'debrief' && debrief) {
    const def = CONCEPT_BY_ID[debrief.conceptId];
    const nextLessonNumber = debrief.lessonNumber + 1;
    const hasNext = nextLessonNumber <= totalLessons;
    const nextDef = hasNext ? MANAGEMENT_CONCEPTS[nextLessonNumber - 1] : null;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Lesson ${debrief.lessonNumber} of ${totalLessons} Complete: ${def.shortTitle}`}
        data-testid="concept-lesson-modal"
        data-mode="debrief"
        className="fixed inset-0 z-50 bg-[#050A15]/88 flex items-center justify-center p-3 sm:p-4"
      >
        <div className="w-full max-w-[500px] max-h-[92dvh] overflow-y-auto rounded-2xl border border-[#34D399]/50 bg-[#0B1726] shadow-2xl">
          {/* Header */}
          <div className="px-5 pt-4 pb-3.5 border-b border-[#1A3544] bg-[#081320]">
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
              <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em] text-[#34D399]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Lesson {debrief.lessonNumber} of {totalLessons} Complete
              </span>
              <span className="inline-flex items-center gap-1 text-[#93C5FD] shrink-0">
                <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Clock Paused
              </span>
            </div>

            <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[#F8FAFC] mt-2 leading-tight">
              {debrief.headline}
            </h2>
            <div className="text-xs text-[#9EB0CE] mt-0.5">
              {def.shortTitle} · {def.theorist}
            </div>

            {/* 7-step progress rail */}
            <div className="grid grid-cols-7 gap-1.5 mt-3" aria-hidden="true">
              {MANAGEMENT_CONCEPTS.map((c) => {
                const isDone = c.lessonNumber <= debrief.lessonNumber;
                return (
                  <div
                    key={c.id}
                    className={`h-1.5 rounded-full ${
                      isDone ? 'bg-[#34D399]' : 'bg-[#1D2F4F]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Debrief body */}
          <div className="px-5 py-4 space-y-3.5 text-sm">
            <div className="rounded-xl border border-[#1E3B4A] bg-[#0D2130] p-3.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#6EE7B7] mb-1">
                What Just Happened
              </div>
              <p className="text-[13px] text-[#E6EDF7] leading-relaxed">
                {debrief.whatHappened}
              </p>
            </div>

            <div className="rounded-xl border border-[#223659] bg-[#0E1A30] p-3.5">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-[#D4A359] mb-1">
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Real-World Takeaway</span>
              </div>
              <p className="text-[13px] text-[#DCE5F4] leading-relaxed">
                {debrief.takeaway}
              </p>
            </div>
          </div>

          {/* Footer CTAs */}
          <div className="px-5 pb-5 pt-2 flex flex-col gap-2">
            {hasNext && nextDef ? (
              <>
                <button
                  type="button"
                  onClick={() => onAdvanceDebrief(true)}
                  data-testid="lesson-next-btn"
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#34D399] hover:bg-[#4ADE80] active:bg-[#22C55E] text-[#051410] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
                >
                  <span>
                    Got It — Next Lesson ({nextLessonNumber}/{totalLessons}:{' '}
                    {nextDef.shortTitle})
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => onAdvanceDebrief(false)}
                  data-testid="lesson-back-btn"
                  className="w-full min-h-[42px] px-4 rounded-xl border border-[#2B436B] bg-[#101E37] hover:bg-[#172B4D] text-[#DCE5F4] font-medium text-xs transition-colors cursor-pointer"
                >
                  Got It — Back to Floor First
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onAdvanceDebrief(false)}
                data-testid="lesson-finish-all-btn"
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#34D399] hover:bg-[#4ADE80] text-[#051410] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Got It — All 7 Principles Mastered!</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
};
