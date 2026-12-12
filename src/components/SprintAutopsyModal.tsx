import React from 'react';
import { Award, BookOpen, RotateCcw, X } from 'lucide-react';
import { computeSprintAutopsy } from '../sim/engine';
import { SimulationState } from '../sim/types';

interface SprintAutopsyModalProps {
  sim: SimulationState;
  isFinal: boolean;
  onClose?: () => void;
  onPlayAgain: () => void;
}

export const SprintAutopsyModal: React.FC<SprintAutopsyModalProps> = ({
  sim,
  isFinal,
  onClose,
  onPlayAgain,
}) => {
  const report = computeSprintAutopsy(sim);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="autopsy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/88 p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-lg border border-[#24375A] bg-[#0B1426] p-6 sm:p-7 space-y-6 shadow-2xl my-auto">
        <div className="flex items-start justify-between gap-4 border-b border-[#1E2E4D] pb-4">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-widest text-[#D4A359]">
              {isFinal ? `Day ${sim.day} Sprint Complete · ${report.verdict}` : `Live Management Report · Day ${sim.day}`}
            </div>
            <h2
              id="autopsy-modal-title"
              className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F8FAFC]"
            >
              {report.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#C2CFE3] leading-relaxed">
              {report.summary}
            </p>
          </div>

          {!isFinal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close report"
              className="p-1.5 text-[#8FA2C2] hover:text-[#F8FAFC] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Key Snapshot Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="rounded border border-[#1E2E4D] bg-[#0E192E] p-3">
            <div className="text-[11px] text-[#8FA2C2]">Launch Ready</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-[#D4A359]">
              {sim.metrics.launchReadiness}%
            </div>
          </div>
          <div className="rounded border border-[#1E2E4D] bg-[#0E192E] p-3">
            <div className="text-[11px] text-[#8FA2C2]">Delivered</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-[#34D399]">
              {sim.tasksCompleted}
            </div>
          </div>
          <div className="rounded border border-[#1E2E4D] bg-[#0E192E] p-3">
            <div className="text-[11px] text-[#8FA2C2]">Trust / Morale</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-[#F8FAFC]">
              {sim.metrics.trust}/{sim.metrics.morale}
            </div>
          </div>
          <div className="rounded border border-[#1E2E4D] bg-[#0E192E] p-3">
            <div className="text-[11px] text-[#8FA2C2]">Budget Left</div>
            <div className="font-mono tabular-nums text-xl font-semibold text-[#93C5FD]">
              ${sim.budget.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Style & Formal vs Shadow Comparison */}
        <div className="rounded border border-[#223557] bg-[#0E192E] p-4 flex items-start gap-3">
          <Award className="w-5 h-5 text-[#D4A359] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-xs">
            <div className="font-semibold text-[#F8FAFC]">
              Leadership Profile: {report.styleTitle}
            </div>
            <p className="text-[#C2CFE3] leading-relaxed">{report.styleDescription}</p>
          </div>
        </div>

        {/* Management Principles Observed */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D4A359]">
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Principles of Management Autopsy</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {report.highlights.map((h, i) => (
              <div
                key={i}
                className="rounded border border-[#1D2E4E] bg-[#091223] p-3 space-y-1 text-xs"
              >
                <div className="font-semibold text-[#93C5FD]">{h.principle}</div>
                <p className="text-[#C2CFE3] leading-relaxed">{h.takeaway}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#1E2E4D]">
          {!isFinal && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
            >
              Return to Office Floor
            </button>
          )}
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 bg-[#D4A359] hover:bg-[#E2B66E] text-[#070D19] font-semibold text-xs sm:text-sm px-5 py-2.5 rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{isFinal ? 'Play Again' : 'Restart Sprint'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
