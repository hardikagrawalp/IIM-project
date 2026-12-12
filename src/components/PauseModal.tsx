import React from 'react';
import { Home, Play, RotateCcw, Sparkles } from 'lucide-react';
import { formatSimClock } from '../sim/engine';
import { SimulationState } from '../sim/types';

interface PauseModalProps {
  sim: SimulationState;
  onResume: () => void;
  onRestart: () => void;
  onReplayTutorial: () => void;
  onReturnToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  sim,
  onResume,
  onRestart,
  onReplayTutorial,
  onReturnToTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040811]/85 p-4"
    >
      <div className="w-full max-w-md rounded-lg border border-[#243658] bg-[#0B1426] p-6 sm:p-7 space-y-5 shadow-2xl">
        <div>
          <p className="text-xs font-mono text-[#D4A359] mb-1">Simulation Paused</p>
          <h2 id="pause-modal-title" className="font-editorial text-2xl font-semibold text-[#F8FAFC]">
            Office Floor Paused
          </h2>
          <p className="text-xs text-[#9EB0CE] mt-1">
            {formatSimClock(sim.day, sim.minuteOfDay)} · {sim.employees.length} active staff
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 py-3 border-y border-[#1E2E4D] text-center">
          <div>
            <div className="text-[11px] text-[#8FA2C2]">Launch Ready</div>
            <div className="font-mono tabular-nums text-base font-semibold text-[#D4A359]">
              {sim.metrics.launchReadiness}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA2C2]">Budget</div>
            <div className="font-mono tabular-nums text-base font-semibold text-[#34D399]">
              ${sim.budget.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8FA2C2]">Delivered</div>
            <div className="font-mono tabular-nums text-base font-semibold text-[#F8FAFC]">
              {sim.tasksCompleted}
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#D4A359] hover:bg-[#E2B66E] text-[#070D19] font-semibold text-sm py-3 px-4 rounded transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Resume Simulation</span>
          </button>

          <button
            type="button"
            onClick={onReplayTutorial}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 border border-[#2A3F66] bg-[#101C33] hover:bg-[#172847] text-[#E6EDF7] font-medium text-sm py-2.5 px-4 rounded transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#D4A359]" aria-hidden="true" />
            <span>Replay Interactive Tutorial</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 border border-[#2A3F66] bg-[#101C33] hover:bg-[#172847] text-[#E6EDF7] font-medium text-sm py-2.5 px-4 rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-[#9EB0CE]" aria-hidden="true" />
            <span>Restart 5-Day Sprint</span>
          </button>

          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 text-[#9EB0CE] hover:text-[#F8FAFC] font-medium text-xs py-2 px-4 rounded transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to Title Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
};
