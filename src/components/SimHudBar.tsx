import React from 'react';
import {
  Activity,
  Building2,
  ClipboardList,
  DollarSign,
  GitBranch,
  Heart,
  MessageSquare,
  Network,
  Pause,
  Play,
  Rocket,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatSimClock } from '../sim/engine';
import { SimSpeed, SimulationState, ViewLens } from '../sim/types';

interface SimHudBarProps {
  sim: SimulationState;
  lens: ViewLens;
  muted: boolean;
  onSetSpeed: (speed: SimSpeed) => void;
  onSetLens: (lens: ViewLens) => void;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onOpenReport: () => void;
  onLaunchEarly?: () => void;
}

export const SimHudBar: React.FC<SimHudBarProps> = ({
  sim,
  lens,
  muted,
  onSetSpeed,
  onSetLens,
  onToggleMute,
  onOpenPause,
  onOpenReport,
  onLaunchEarly,
}) => {
  const moraleColor =
    sim.metrics.morale >= 62
      ? 'text-[#34D399]'
      : sim.metrics.morale >= 46
        ? 'text-[#D4A359]'
        : 'text-[#F87171]';

  const budgetColor = sim.budget < 600 ? 'text-[#F87171]' : 'text-[#F8FAFC]';
  const canLaunchEarly = sim.metrics.launchReadiness >= 100 && !sim.sprintEnded && Boolean(onLaunchEarly);

  const compactClock = `D${sim.day} · ${formatSimClock(sim.day, sim.minuteOfDay).split('· ')[1] ?? '09:00 AM'}`;

  return (
    <header className="w-full border-b border-[#1E2E4D] bg-[#08101E] px-2.5 lg:px-3.5 xl:px-5 py-1.5 lg:py-2 z-20 shrink-0 pt-safe overflow-x-clip">
      {/* MOBILE COMPACT HUD (< lg): Only Money, Launch, Productivity, Morale + Pause */}
      <div className="flex lg:hidden items-center justify-between gap-2 h-9">
        <div
          className="flex items-center justify-between flex-1 gap-2 font-mono tabular-nums text-xs min-w-0"
          aria-label="Key company metrics"
        >
          <div className="flex items-center gap-1 min-w-0" title="Budget">
            <DollarSign className="w-3.5 h-3.5 text-[#34D399] shrink-0" aria-hidden="true" />
            <span data-testid="hud-budget-mobile" className={`font-semibold truncate ${budgetColor}`}>
              ${sim.budget.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0" title="Launch Progress">
            <Rocket className="w-3.5 h-3.5 text-[#D4A359] shrink-0" aria-hidden="true" />
            <span data-testid="hud-launch-mobile" className="font-semibold text-[#D4A359]">
              {sim.metrics.launchReadiness}%
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0" title="Productivity">
            <Activity className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#E6EDF7]">{sim.metrics.productivity}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0" title="Morale">
            <Heart className="w-3.5 h-3.5 text-[#F472B6] shrink-0" aria-hidden="true" />
            <span className={`font-semibold ${moraleColor}`}>{sim.metrics.morale}</span>
          </div>
        </div>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenPause();
          }}
          aria-label="Open Pause Menu"
          className="min-w-[40px] min-h-[36px] inline-flex items-center justify-center rounded border border-[#1E2E4D] text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer shrink-0"
        >
          <Pause className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* DESKTOP EXECUTIVE HUD (>= lg): Clean non-overlapping progressive breakpoints */}
      <div
        data-testid="desktop-hud"
        className="hidden lg:flex items-center justify-between gap-2 xl:gap-3 min-w-0"
      >
        {/* Left: Brand + Clock + Speed Controls */}
        <div className="flex items-center gap-2 xl:gap-3 shrink-0">
          <span className="font-editorial text-sm xl:text-base font-semibold text-[#F8FAFC] whitespace-nowrap">
            <span className="hidden 2xl:inline">The </span>Shadow Office
          </span>

          <div className="flex items-center bg-[#0F1B33] border border-[#223557] rounded px-2 py-1 shrink-0">
            <span
              data-testid="sim-clock"
              className="font-mono tabular-nums text-[11px] xl:text-xs font-semibold text-[#D4A359] whitespace-nowrap"
            >
              <span className="xl:hidden">{compactClock}</span>
              <span className="hidden xl:inline">{formatSimClock(sim.day, sim.minuteOfDay)}</span>
            </span>
          </div>

          <div
            className="inline-flex items-center bg-[#0F1B33] border border-[#223557] rounded p-0.5 shrink-0"
            role="group"
            aria-label="Simulation speed controls"
          >
            <button
              type="button"
              onClick={() => onSetSpeed(sim.speed === 0 ? 1 : 0)}
              aria-label={sim.speed === 0 ? 'Play simulation' : 'Pause simulation speed'}
              className={`p-1 rounded transition-colors cursor-pointer ${
                sim.speed === 0
                  ? 'bg-[#D4A359] text-[#070D19]'
                  : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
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
                className={`px-1.5 xl:px-2 py-1 text-[11px] font-mono tabular-nums font-semibold rounded transition-colors cursor-pointer ${
                  sim.speed === spd
                    ? 'bg-[#1F355C] text-[#F8FAFC]'
                    : 'text-[#8FA2C2] hover:text-[#F8FAFC]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Center: Budget, Launch Readiness & Live Organisation Metrics */}
        <div className="flex items-center gap-2.5 xl:gap-4 font-mono tabular-nums text-[11px] xl:text-xs min-w-0 shrink">
          <div className="flex items-center gap-1 shrink-0" title="Available Operations Budget (Daily payroll deducted at 6 PM)">
            <DollarSign className="w-3.5 h-3.5 text-[#34D399] shrink-0" aria-hidden="true" />
            <span data-testid="hud-budget" className={`font-semibold whitespace-nowrap ${budgetColor}`}>
              ${sim.budget.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0" title="Project Helios Launch Readiness">
            <Rocket className="w-3.5 h-3.5 text-[#D4A359] shrink-0" aria-hidden="true" />
            <span className="hidden 2xl:inline text-[#9EB0CE] font-sans text-[11px]">Launch</span>
            <span data-testid="hud-launch" className="font-semibold text-[#D4A359] whitespace-nowrap">
              {sim.metrics.launchReadiness}%
            </span>
          </div>

          {canLaunchEarly && (
            <button
              type="button"
              onClick={onLaunchEarly}
              className="px-2 py-1 rounded bg-[#103029] border border-[#34D399]/60 text-[#A7F3D0] hover:bg-[#164238] font-sans text-[11px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              Launch Now
            </button>
          )}

          <div className="h-4 w-px bg-[#1E2E4D] shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-2.5 xl:gap-3.5 text-[11px] shrink-0">
            <span className="inline-flex items-center gap-1" title="Productivity">
              <Activity className="w-3.5 h-3.5 text-[#60A5FA] 2xl:hidden shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline text-[#8FA2C2] font-sans">Prod</span>
              <span className="text-[#F8FAFC] font-semibold">{sim.metrics.productivity}</span>
            </span>
            <span className="inline-flex items-center gap-1" title="Trust">
              <ShieldCheck className="w-3.5 h-3.5 text-[#A78BFA] 2xl:hidden shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline text-[#8FA2C2] font-sans">Trust</span>
              <span className="text-[#F8FAFC] font-semibold">{sim.metrics.trust}</span>
            </span>
            <span className="hidden xl:inline-flex items-center gap-1" title="Communication Clarity">
              <MessageSquare className="w-3.5 h-3.5 text-[#38BDF8] 2xl:hidden shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline text-[#8FA2C2] font-sans">Comms</span>
              <span className="text-[#F8FAFC] font-semibold">{sim.metrics.communication}</span>
            </span>
            <span className="inline-flex items-center gap-1" title="Team Morale">
              <Heart className="w-3.5 h-3.5 text-[#F472B6] 2xl:hidden shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline text-[#8FA2C2] font-sans">Morale</span>
              <span className={`font-semibold ${moraleColor}`}>{sim.metrics.morale}</span>
            </span>
          </div>
        </div>

        {/* Right: 3-Lens Overlay Switcher + Utility Buttons */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div
            role="tablist"
            aria-label="Office view overlay lens"
            className="inline-flex items-center p-0.5 rounded bg-[#0F1B33] border border-[#223557]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={lens === 'office'}
              onClick={() => onSetLens('office')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] xl:text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                lens === 'office'
                  ? 'bg-[#1D3257] text-[#F8FAFC]'
                  : 'text-[#9EB0CE] hover:text-[#F8FAFC]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Office</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lens === 'formal'}
              onClick={() => onSetLens('formal')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] xl:text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                lens === 'formal'
                  ? 'bg-[#2563EB] text-[#F8FAFC]'
                  : 'text-[#9EB0CE] hover:text-[#F8FAFC]'
              }`}
            >
              <GitBranch className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Formal</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lens === 'shadow'}
              onClick={() => onSetLens('shadow')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] xl:text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                lens === 'shadow'
                  ? 'bg-[#D4A359] text-[#070D19] font-semibold'
                  : 'text-[#9EB0CE] hover:text-[#F8FAFC]'
              }`}
            >
              <Network className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Shadow</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenReport}
            aria-label="Open Management Report"
            title="Management Report & Autopsy"
            className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded border border-[#223557] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#3A5585] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ClipboardList className="w-3.5 h-3.5 text-[#D4A359] shrink-0" aria-hidden="true" />
            <span className="hidden 2xl:inline">Report</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-1.5 rounded border border-[#1E2E4D] text-[#9EB0CE] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            aria-label="Open Pause Menu"
            className="p-1.5 rounded border border-[#1E2E4D] text-[#9EB0CE] hover:text-[#F8FAFC] transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
