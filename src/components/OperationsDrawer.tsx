import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Link2,
  Users,
  X,
} from 'lucide-react';
import {
  DEPARTMENTS,
  GANGPLANK_COST,
  SKILL_LABELS,
} from '../sim/roster';
import { SimulationState } from '../sim/types';

interface OperationsDrawerProps {
  sim: SimulationState;
  initialTab?: DrawerTab;
  onClose: () => void;
  onAssignTask: (taskId: string, employeeId: string) => void;
  onToggleGangPlank: (bridgeId: string) => void;
  onSelectEmployee: (employeeId: string) => void;
}

export type DrawerTab = 'tasks' | 'org' | 'theory';

export const OperationsDrawer: React.FC<OperationsDrawerProps> = ({
  sim,
  initialTab = 'tasks',
  onClose,
  onAssignTask,
  onToggleGangPlank,
  onSelectEmployee,
}) => {
  const [tab, setTab] = useState<DrawerTab>(initialTab);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const queuedTasks = sim.tasks.filter((t) => t.status === 'queued');
  const activeTasks = sim.tasks.filter((t) => t.status === 'in_progress');
  const openChallenges = sim.challenges.filter((c) => !c.resolved);

  return (
    <aside
      aria-label="Operations & Strategy Deck"
      className="fixed inset-x-2 bottom-[62px] max-h-[45dvh] [@media(max-height:500px)]:left-2 [@media(max-height:500px)]:right-auto [@media(max-height:500px)]:top-[52px] [@media(max-height:500px)]:bottom-[60px] [@media(max-height:500px)]:w-[310px] [@media(max-height:500px)]:max-h-none [@media(max-height:500px)]:rounded-xl lg:left-3 lg:right-auto lg:top-[68px] lg:bottom-[68px] lg:w-[370px] lg:max-h-none lg:rounded-lg z-30 rounded-t-2xl border border-[#24375A] bg-[#0A1324] shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Mobile portrait sheet drag handle */}
      <div className="flex lg:hidden [@media(max-height:500px)]:hidden justify-center pt-2 pb-0.5 bg-[#08101E]">
        <div className="w-10 h-1 rounded-full bg-[#334B70]" aria-hidden="true" />
      </div>

      {/* Header + Tabs */}
      <div className="border-b border-[#1E2E4D] bg-[#08101E] px-4 pt-2 lg:pt-3 pb-2 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-sm lg:text-base font-semibold text-[#F8FAFC]">
            Operations &amp; Organisation
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close operations drawer"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#8FA2C2] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 bg-[#0F1B33] p-0.5 rounded border border-[#223557]">
          {(
            [
              { id: 'tasks', label: `Tasks (${queuedTasks.length})`, icon: Briefcase },
              { id: 'org', label: 'Teams & Links', icon: Users },
              {
                id: 'theory',
                label: `Alerts (${openChallenges.length})`,
                icon: AlertTriangle,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#D4A359] text-[#070D19]'
                    : 'text-[#9EB0CE] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {tab === 'tasks' && (
          <>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#D4A359]">
                Queued Sprint Deliverables ({queuedTasks.length})
              </div>
              {queuedTasks.length === 0 ? (
                <p className="text-[#7D90B0] italic">
                  All current tasks are assigned! New launch deliverables arrive daily.
                </p>
              ) : (
                queuedTasks.map((task) => {
                  const dept = DEPARTMENTS[task.department];
                  const candidates = [...sim.employees].sort((a, b) => {
                    const aMatch = a.skills.includes(task.requiredSkill) ? 1 : 0;
                    const bMatch = b.skills.includes(task.requiredSkill) ? 1 : 0;
                    const aFree = a.activeTaskId ? 0 : 1;
                    const bFree = b.activeTaskId ? 0 : 1;
                    return bMatch * 2 + bFree - (aMatch * 2 + aFree);
                  });

                  return (
                    <div
                      key={task.id}
                      className="rounded border border-[#203254] bg-[#0E192E] p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded font-semibold ${
                                task.priority === 'priority'
                                  ? 'bg-[#D4A359]/20 text-[#F2D091] border border-[#D4A359]/40'
                                  : 'bg-[#172847] text-[#9EB0CE]'
                              }`}
                            >
                              {task.priority === 'priority' ? 'Priority' : 'Routine'}
                            </span>
                            <span className="font-semibold text-[#F8FAFC]">{task.title}</span>
                          </div>
                        </div>
                        <span className="font-mono tabular-nums text-[11px] text-[#34D399] shrink-0">
                          +${task.rewardBudget}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[#8FA2C2]">
                        <span style={{ color: dept.color }}>{dept.shortName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{SKILL_LABELS[task.requiredSkill]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D4A359]">+{task.launchValue}% Launch</span>
                        <span aria-hidden="true">·</span>
                        <span>Due Day {task.dueDay}</span>
                      </div>

                      <select
                        aria-label={`Assign ${task.title} to employee`}
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) {
                            onAssignTask(task.id, e.target.value);
                          }
                        }}
                        className="w-full rounded border border-[#2A4068] bg-[#12203A] px-2.5 py-1.5 text-xs text-[#F8FAFC] cursor-pointer"
                      >
                        <option value="" disabled>
                          Assign to employee...
                        </option>
                        {candidates.map((emp) => {
                          const match = emp.skills.includes(task.requiredSkill);
                          return (
                            <option key={emp.id} value={emp.id}>
                              {emp.name} ({DEPARTMENTS[emp.department].shortName})
                              {match ? ' ★ Skill Match' : ''}
                              {emp.activeTaskId ? ' [Busy]' : ' [Idle]'}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  );
                })
              )}
            </div>

            {activeTasks.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#1A2A47]">
                <div className="text-[11px] font-semibold text-[#93C5FD]">
                  In Progress ({activeTasks.length})
                </div>
                {activeTasks.map((task) => {
                  const owner = sim.employees.find((e) => e.id === task.assignedToId);
                  const pct = Math.round((task.progress / task.difficulty) * 100);
                  return (
                    <div
                      key={task.id}
                      className="rounded border border-[#1B2B49] bg-[#0B1426] p-2.5 space-y-1.5"
                    >
                      <div className="flex justify-between text-[#F8FAFC]">
                        <span className="font-medium truncate">{task.title}</span>
                        <span className="font-mono tabular-nums text-[#34D399]">{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-[#15223B] rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-[#34D399]"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[#8FA2C2]">
                        {owner ? (
                          <button
                            type="button"
                            onClick={() => onSelectEmployee(owner.id)}
                            className="text-[#93C5FD] hover:underline cursor-pointer"
                          >
                            {owner.name}
                          </button>
                        ) : (
                          <span>Unassigned</span>
                        )}
                        {task.crossDeptBlocked && (
                          <span className="text-[#F59E0B]">Cross-Dept Delay</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === 'org' && (
          <>
            {/* Fayol's Gang Plank Horizontal Bridges */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D4A359]">
                <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fayol’s Gang Plank Bridges (${GANGPLANK_COST})</span>
              </div>
              <p className="text-[11px] text-[#9EB0CE] leading-relaxed">
                Open direct lateral collaboration between departments to bypass Scalar Chain delays and strengthen informal trust.
              </p>
              <div className="space-y-1.5">
                {sim.gangPlanks.map((gp) => {
                  const canAfford = sim.budget >= GANGPLANK_COST;
                  return (
                    <div
                      key={gp.id}
                      className="flex items-center justify-between gap-2 rounded border border-[#1F3152] bg-[#0E192E] px-3 py-2"
                    >
                      <span className="font-medium text-[#E6EDF7]">
                        {DEPARTMENTS[gp.deptA].shortName} ↔ {DEPARTMENTS[gp.deptB].shortName}
                      </span>
                      <button
                        type="button"
                        disabled={!gp.active && !canAfford}
                        onClick={() => onToggleGangPlank(gp.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          gp.active
                            ? 'bg-[#064E3B] text-[#34D399] border border-[#34D399]/50'
                            : canAfford
                              ? 'bg-[#192A4A] hover:bg-[#233961] text-[#F2D091] border border-[#D4A359]/40'
                              : 'bg-[#0D1628] text-[#566A8E] cursor-not-allowed'
                        }`}
                      >
                        {gp.active ? 'Active' : `Open ($${GANGPLANK_COST})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All 12 Employees Roster Quick-Inspect */}
            <div className="space-y-2 pt-3 border-t border-[#1A2A47]">
              <div className="text-[11px] font-semibold text-[#93C5FD]">
                Company Roster ({sim.employees.length} Staff)
              </div>
              <div className="space-y-1">
                {sim.employees.map((emp) => (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => onSelectEmployee(emp.id)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded bg-[#0E192E] hover:bg-[#162747] transition-colors cursor-pointer text-left"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[#F8FAFC] truncate">
                        {emp.name}
                        {emp.isManager ? ' · Mgr' : ''}
                      </div>
                      <div className="text-[10px] text-[#8FA2C2] truncate">
                        {DEPARTMENTS[emp.department].shortName} ·{' '}
                        {emp.dualCommandWarning
                          ? 'Dual Command!'
                          : emp.hasRumour
                            ? 'Rumour Active'
                            : emp.activity}
                      </div>
                    </div>
                    <div className="font-mono tabular-nums text-[10px] text-right shrink-0">
                      <div className="text-[#D4A359]">Inf {Math.round(emp.informalInfluence)}</div>
                      <div
                        className={
                          emp.stress >= 75 ? 'text-[#F87171]' : 'text-[#9EB0CE]'
                        }
                      >
                        Str {Math.round(emp.stress)}%
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'theory' && (
          <>
            {/* Active Live Challenges */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#F59E0B]">
                Active Workplace Challenges ({openChallenges.length})
              </div>
              {openChallenges.length === 0 ? (
                <p className="text-[#34D399]">
                  No active workplace crises right now—keep monitoring stress and grapevine links.
                </p>
              ) : (
                openChallenges.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded border border-[#F59E0B]/40 bg-[#1B1713] p-3 space-y-1.5"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                      <span>{ch.title}</span>
                    </div>
                    <p className="text-[#DCE5F4] leading-relaxed">{ch.description}</p>
                    <div className="text-[11px] text-[#D4A359]">{ch.theoryConcept}</div>
                    <p className="text-[11px] text-[#9EB0CE]">
                      How to resolve: {ch.resolutionHint}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Emergent Principles of Management Log */}
            <div className="space-y-2 pt-3 border-t border-[#1A2A47]">
              <div className="text-[11px] font-semibold text-[#93C5FD]">
                Principles Observed on Your Floor
              </div>
              {sim.theoryLog.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded border border-[#1E2E4D] bg-[#0E192E] p-2.5 space-y-1"
                >
                  <div className="flex justify-between gap-2 text-[11px]">
                    <span
                      className={`font-semibold ${
                        entry.positive ? 'text-[#34D399]' : 'text-[#F87171]'
                      }`}
                    >
                      {entry.concept}
                    </span>
                    <span className="font-mono text-[#7D90B0]">Day {entry.day}</span>
                  </div>
                  <p className="text-[#C2CFE3] leading-relaxed">{entry.summary}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
