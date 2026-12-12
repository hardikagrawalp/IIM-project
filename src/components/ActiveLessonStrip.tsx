import React from 'react';
import { BookOpen } from 'lucide-react';
import { ConceptDefinition, MANAGEMENT_CONCEPTS } from '../sim/concepts';

interface ActiveLessonStripProps {
  activeConcept: ConceptDefinition | null;
  visible: boolean;
  onReadLesson: () => void;
}

export const ActiveLessonStrip: React.FC<ActiveLessonStripProps> = ({
  activeConcept,
  visible,
  onReadLesson,
}) => {
  if (!visible || !activeConcept) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="active-lesson-strip"
      className="absolute top-2 left-2.5 right-2.5 lg:left-1/2 lg:right-auto lg:-translate-x-1/2 lg:w-[min(540px,calc(100vw-380px))] z-20 rounded-xl border border-[#D4A359]/55 bg-[#0A1428]/96 px-3 py-1.5 shadow-xl flex items-center justify-between gap-2.5"
    >
      <div className="min-w-0 flex items-center gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4A359] shrink-0">
          Lesson {activeConcept.lessonNumber}/{MANAGEMENT_CONCEPTS.length}
        </span>
        <span className="text-[#3A527A] shrink-0" aria-hidden="true">
          ·
        </span>
        <div className="min-w-0 truncate text-xs text-[#F8FAFC]">
          <span className="font-semibold">{activeConcept.shortTitle}:</span>{' '}
          <span className="text-[#CBD5E1]">{activeConcept.shortGoal}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onReadLesson}
        data-testid="read-lesson-btn"
        className="min-h-[34px] px-2.5 rounded-lg bg-[#D4A359] hover:bg-[#E2B66E] active:bg-[#C69347] text-[#070D19] text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
      >
        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Read Lesson</span>
      </button>
    </div>
  );
};
