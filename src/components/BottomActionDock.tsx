import React from 'react';
import {
  AlertTriangle,
  Briefcase,
  Calendar,
  PlusSquare,
  Users,
  X,
} from 'lucide-react';
import { DESK_COST, HUDDLE_COST } from '../sim/roster';
import { LiveChallenge, SimulationState } from '../sim/types';

export type MobilePanelId = 'none' | 'tasks' | 'teams' | 'meetings';

interface BottomActionDockProps {
  sim: SimulationState;
  buildDeskMode: boolean;
  activeMobilePanel: MobilePanelId;
  desktopDrawerOpen: boolean;
  onToggleBuildDesk: () => void;
  onOpenMobilePanel: (panel: Exclude<MobilePanelId, 'none'>) => void;
  onToggleDesktopDrawer: () => void;
  onCallHuddle: () => void;
  onFocusChallenge: (challenge: LiveChallenge) => void;
}

export const BottomActionDock: React.FC<BottomActionDockProps> = ({
  sim,
  buildDeskMode,
  activeMobilePanel,
  desktopDrawerOpen,
  onToggleBuildDesk,
  onOpenMobilePanel,
  onToggleDesktopDrawer,
  onCallHuddle,
  onFocusChallenge,
}) => {
  const queuedTasks = sim.tasks.filter((t) => t.status === 'queued').length;
  const activeChallenges = sim.challenges.filter((c) => !c.resolved);
  const topChallenge = activeChallenges[0] ?? null;

  const canBuildDesk = sim.budget >= DESK_COST;
  const canHuddle = sim.budget >= HUDDLE_COST && sim.huddleCooldown <= 0;

  return (
    <footer className="w-full border-t border-[#1E2E4D] bg-[#08101E] z-20 shrink-0 pb-safe">
      {/* MOBILE COMPACT 4-ICON TOOLBAR (< lg) */}
      <nav
        aria-label="Mobile office actions"
        className="grid lg:hidden grid-cols-4 items-center px-1.5 pt-1"
      >
        <button
          type="button"
          disabled={!canBuildDesk && !buildDeskMode}
          onClick={onToggleBuildDesk}
          aria-pressed={buildDeskMode}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
            buildDeskMode
              ? 'bg-[#064E3B] text-[#34D399]'
              : canBuildDesk
                ? 'text-[#CBD5E1] active:bg-[#13223D]'
                : 'text-[#526585] opacity-60'
          }`}
        >
          {buildDeskMode ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <PlusSquare className="w-5 h-5 text-[#D4A359]" aria-hidden="true" />
          )}
          <span className="text-[10px] font-medium leading-none">
            {buildDeskMode ? 'Cancel' : 'Build'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenMobilePanel('tasks')}
          aria-expanded={activeMobilePanel === 'tasks'}
          className={`min-h-[48px] relative flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
            activeMobilePanel === 'tasks'
              ? 'bg-[#192A4A] text-[#D4A359]'
              : 'text-[#CBD5E1] active:bg-[#13223D]'
          }`}
        >
          <Briefcase className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none">
            Tasks{queuedTasks > 0 ? ` (${queuedTasks})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenMobilePanel('teams')}
          aria-expanded={activeMobilePanel === 'teams'}
          className={`min-h-[48px] relative flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
            activeMobilePanel === 'teams'
              ? 'bg-[#192A4A] text-[#D4A359]'
              : 'text-[#CBD5E1] active:bg-[#13223D]'
          }`}
        >
          <Users className="w-5 h-5" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none">
            Teams{activeChallenges.length > 0 ? ` (${activeChallenges.length})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenMobilePanel('meetings')}
          aria-expanded={activeMobilePanel === 'meetings'}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-lg transition-colors ${
            activeMobilePanel === 'meetings'
              ? 'bg-[#192A4A] text-[#D4A359]'
              : 'text-[#CBD5E1] active:bg-[#13223D]'
          }`}
        >
          <Calendar className="w-5 h-5 text-[#93C5FD]" aria-hidden="true" />
          <span className="text-[10px] font-medium leading-none">Meetings</span>
        </button>
      </nav>

      {/* DESKTOP FULL BOTTOM DOCK (>= lg) */}
      <div className="hidden lg:flex items-center justify-between gap-3 px-5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDesktopDrawer}
            aria-expanded={desktopDrawerOpen}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              desktopDrawerOpen
                ? 'bg-[#D4A359] text-[#070D19]'
                : 'bg-[#12203A] hover:bg-[#1A2D4F] text-[#F8FAFC] border border-[#273E66]'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tasks &amp; Org</span>
            {queuedTasks > 0 && (
              <span className="font-mono tabular-nums text-[11px] opacity-90">
                ({queuedTasks})
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={!canBuildDesk && !buildDeskMode}
            onClick={onToggleBuildDesk}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
              buildDeskMode
                ? 'bg-[#34D399] text-[#070D19] cursor-pointer'
                : canBuildDesk
                  ? 'bg-[#12203A] hover:bg-[#1A2D4F] text-[#E6EDF7] border border-[#273E66] cursor-pointer'
                  : 'bg-[#0D1628] text-[#566A8E] border border-[#192742] cursor-not-allowed'
            }`}
          >
            {buildDeskMode ? (
              <>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancel Desk Placement</span>
              </>
            ) : (
              <>
                <PlusSquare className="w-3.5 h-3.5 text-[#D4A359]" aria-hidden="true" />
                <span>Place Desk (${DESK_COST.toLocaleString()})</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={!canHuddle}
            onClick={onCallHuddle}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
              canHuddle
                ? 'bg-[#12203A] hover:bg-[#1A2D4F] text-[#E6EDF7] border border-[#273E66] cursor-pointer'
                : 'bg-[#0D1628] text-[#566A8E] border border-[#192742] cursor-not-allowed'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-[#93C5FD]" aria-hidden="true" />
            <span>
              {sim.huddleCooldown > 0
                ? `Huddle (${Math.ceil(sim.huddleCooldown)}s)`
                : `All-Hands Huddle ($${HUDDLE_COST})`}
            </span>
          </button>
        </div>

        <div className="flex-1 flex justify-center min-w-[200px]">
          {buildDeskMode ? (
            <div className="text-xs text-[#34D399] font-medium">
              Click any highlighted department tile on the isometric floor to build a new desk.
            </div>
          ) : topChallenge ? (
            <button
              type="button"
              onClick={() => onFocusChallenge(topChallenge)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-[#F59E0B]/45 bg-[#1F1812] hover:bg-[#2B2016] text-left transition-colors cursor-pointer max-w-md"
            >
              <AlertTriangle
                className={`w-3.5 h-3.5 shrink-0 ${
                  topChallenge.severity === 'high' ? 'text-[#F87171]' : 'text-[#F59E0B]'
                }`}
                aria-hidden="true"
              />
              <span className="text-xs text-[#F8FAFC] font-medium truncate">
                {topChallenge.title}
              </span>
              <span className="text-[11px] text-[#D4A359] whitespace-nowrap">
                · Inspect
              </span>
            </button>
          ) : (
            <div className="text-xs text-[#8FA2C2]">
              Drag employees between desks · Click any character to inspect &amp; manage
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
