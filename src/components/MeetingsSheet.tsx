import React from 'react';
import {
  AlertTriangle,
  ClipboardList,
  Clock,
  Pause,
  Play,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { formatSimClock } from '../sim/engine';
import { HUDDLE_COST } from '../sim/roster';
import { LiveChallenge, SimSpeed, SimulationState } from '../sim/types';

interface MeetingsSheetProps {
  sim: SimulationState;
  muted: boolean;
  onClose: () => void;
  onCallHuddle: () => void;
  onSetSpeed: (speed: SimSpeed) => void;
  onOpenReport: () => void;
  onToggleMute: () => void;
  onFocusChallenge: (challenge: LiveChallenge) => void;
}

export const MeetingsSheet: React.FC<MeetingsSheetProps> = ({
  sim,
  muted,
  onClose,
  onCallHuddle,
  onSetSpeed,
  onOpenReport,
  onToggleMute,
  onFocusChallenge,
}) => {
  const canHuddle = sim.budget >= HUDDLE_COST && sim.huddleCooldown <= 0;
  const openChallenges = sim.challenges.filter((c) => !c.resolved);

  return (
    <aside
      aria-label="Meetings and Sprint Controls"
      className="fixed inset-x-2 bottom-[62px] max-h-[45dvh] [@media(max-height:500px)]:left-auto [@media(max-height:500px)]:right-2 [@media(max-height:500px)]:top-[52px] [@media(max-height:500px)]:bottom-[60px] [@media(max-height:500px)]:w-[300px] [@media(max-height:500px)]:max-h-none [@media(max-height:500px)]:rounded-xl z-30 rounded-t-2xl border border-[#24375A] bg-[#0A1324] shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Mobile sheet handle */}
      <div className="flex justify-center pt-2 pb-1 [@media(max-height:500px)]:hidden">
        <div className="w-10 h-1 rounded-full bg-[#334B70]" aria-hidden="true" />
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-b border-[#1E2E4D] bg-[#08101E]">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#D4A359]" aria-hidden="true" />
          <h2 className="font-editorial text-sm font-semibold text-[#F8FAFC]">
            Meetings &amp; Sprint Pace
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close meetings panel"
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#8FA2C2] hover:text-[#F8FAFC] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {/* Clock & Speed Row */}
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1F3152] bg-[#0E192E] p-3">
          <div>
            <div className="text-[11px] text-[#8FA2C2]">Sprint Clock</div>
            <div
              data-testid="sim-clock-mobile"
              className="font-mono tabular-nums text-sm font-semibold text-[#D4A359]"
            >
              {formatSimClock(sim.day, sim.minuteOfDay)}
            </div>
          </div>

          <div
            className="inline-flex items-center bg-[#091223] border border-[#223557] rounded p-0.5"
            role="group"
            aria-label="Mobile simulation speed controls"
          >
            <button
              type="button"
              onClick={() => onSetSpeed(sim.speed === 0 ? 1 : 0)}
              aria-label={sim.speed === 0 ? 'Play simulation' : 'Pause simulation speed'}
              className={`min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded cursor-pointer ${
                sim.speed === 0
                  ? 'bg-[#D4A359] text-[#070D19]'
                  : 'text-[#CBD5E1]'
              }`}
            >
              {sim.speed === 0 ? (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            {([1, 2, 3] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onSetSpeed(spd)}
                aria-label={`Set speed ${spd}x`}
                aria-pressed={sim.speed === spd}
                className={`min-w-[34px] min-h-[34px] font-mono tabular-nums text-xs font-semibold rounded cursor-pointer ${
                  sim.speed === spd
                    ? 'bg-[#1F355C] text-[#F8FAFC]'
                    : 'text-[#8FA2C2]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* All-Hands Town Hall Huddle */}
        <div className="rounded-lg border border-[#213457] bg-[#0E192E] p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#F8FAFC]">All-Hands Boardroom Huddle</span>
            <span className="font-mono tabular-nums text-[#D4A359]">${HUDDLE_COST}</span>
          </div>
          <p className="text-[11px] text-[#9EB0CE] leading-relaxed">
            Gather all 12 staff in the Glass Boardroom to clear grapevine rumours, boost morale, and strengthen cross-wing trust.
          </p>
          <button
            type="button"
            disabled={!canHuddle}
            onClick={() => {
              onCallHuddle();
              onClose();
            }}
            className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors ${
              canHuddle
                ? 'bg-[#D4A359] text-[#070D19] active:bg-[#E2B66E] cursor-pointer'
                : 'bg-[#111E36] text-[#566A8E] border border-[#1C2C4A] cursor-not-allowed'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>
              {sim.huddleCooldown > 0
                ? `Huddle Cooldown (${Math.ceil(sim.huddleCooldown)}s)`
                : `Call All-Hands Huddle ($${HUDDLE_COST})`}
            </span>
          </button>
        </div>

        {/* Live Alert Quick Jump */}
        {openChallenges.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[#F59E0B]">
              Active Workplace Alerts ({openChallenges.length})
            </div>
            {openChallenges.slice(0, 2).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  onFocusChallenge(ch);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#1F1812] px-3 py-2.5 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span className="font-medium text-[#F8FAFC] truncate">{ch.title}</span>
                </div>
                <span className="text-[11px] text-[#D4A359] shrink-0">Inspect</span>
              </button>
            ))}
          </div>
        )}

        {/* Secondary Metrics + Report & Audio */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReport();
            }}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#24385D] bg-[#101C33] text-[#E6EDF7] font-medium cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-[#D4A359]" aria-hidden="true" />
            <span>Autopsy Report</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#24385D] bg-[#101C33] text-[#E6EDF7] font-medium cursor-pointer"
          >
            {muted ? (
              <>
                <VolumeX className="w-4 h-4 text-[#8FA2C2]" aria-hidden="true" />
                <span>Unmute Audio</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                <span>Sound On</span>
              </>
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
