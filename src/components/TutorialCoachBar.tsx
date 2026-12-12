import React from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { TUTORIAL_STEPS, TutorialStepId } from '../sim/camera';

interface TutorialCoachBarProps {
  step: TutorialStepId;
  onAcknowledgeInspect: () => void;
  onSkip: () => void;
}

export const TutorialCoachBar: React.FC<TutorialCoachBarProps> = ({
  step,
  onAcknowledgeInspect,
  onSkip,
}) => {
  if (step === 'done') return null;

  const meta = TUTORIAL_STEPS[step];

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="tutorial-coach-bar"
      data-step={step}
      className="pointer-events-none absolute top-2 inset-x-2 lg:inset-x-auto lg:left-1/2 lg:-translate-x-1/2 lg:w-[440px] z-20 flex justify-center"
    >
      <div className="pointer-events-auto w-full rounded-xl border border-[#D4A359]/55 bg-[#0A1324]/95 px-3 py-2 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-0.5">
              <Sparkles className="w-3.5 h-3.5 text-[#D4A359] shrink-0" aria-hidden="true" />
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4A359]">
                Step {meta.stepNumber}/{meta.totalSteps}
              </span>
              <span className="text-xs font-semibold text-[#F8FAFC] truncate">
                {meta.title}
              </span>
            </div>
            <p className="text-[11px] text-[#C2CFE3] leading-snug">
              {meta.hint}
            </p>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {step === 'inspect_profile' && (
              <button
                type="button"
                onClick={onAcknowledgeInspect}
                className="min-h-[32px] px-2.5 rounded-lg bg-[#D4A359] text-[#070D19] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Got it</span>
              </button>
            )}
            <button
              type="button"
              onClick={onSkip}
              aria-label="Skip tutorial"
              className="min-h-[32px] min-w-[32px] px-2 rounded-lg text-[11px] font-medium text-[#9EB0CE] hover:text-[#F8FAFC] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 4-segment progress track */}
        <div className="mt-1.5 grid grid-cols-4 gap-1" aria-hidden="true">
          {[1, 2, 3, 4].map((num) => (
            <div
              key={num}
              className={`h-1 rounded-full transition-colors ${
                num < meta.stepNumber
                  ? 'bg-[#34D399]'
                  : num === meta.stepNumber
                    ? 'bg-[#D4A359]'
                    : 'bg-[#1D2F4F]'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
