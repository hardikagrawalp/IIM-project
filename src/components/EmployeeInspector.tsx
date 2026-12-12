import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coffee,
  HeartHandshake,
  Network,
  Sparkles,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { MANAGEMENT_CONCEPTS } from '../sim/concepts';
import {
  COACHING_COST,
  DEPARTMENTS,
  SKILL_LABELS,
} from '../sim/roster';
import { Employee, SimulationState } from '../sim/types';

interface EmployeeInspectorProps {
  sim: SimulationState;
  employee: Employee;
  onClose: () => void;
  onSelectEmployee: (id: string) => void;
  onProfileInspected?: () => void;
  onAssignTask: (taskId: string, employeeId: string) => void;
  onReassignManager: (employeeId: string, managerId: string | null) => void;
  onMoveToDesk: (employeeId: string, deskId: string) => void;
  onSendToBreak: (employeeId: string) => void;
  onCoach: (employeeId: string) => void;
  onConfirmInformalLeader?: (employeeId: string) => void;
  onApproveManagerSpan?: (managerId: string) => void;
}

export const EmployeeInspector: React.FC<EmployeeInspectorProps> = ({
  sim,
  employee,
  onClose,
  onSelectEmployee,
  onProfileInspected,
  onAssignTask,
  onReassignManager,
  onMoveToDesk,
  onSendToBreak,
  onCoach,
  onConfirmInformalLeader,
  onApproveManagerSpan,
}) => {
  const dept = DEPARTMENTS[employee.department];
  const activeTask = employee.activeTaskId
    ? sim.tasks.find((t) => t.id === employee.activeTaskId)
    : undefined;
  const queuedTasks = sim.tasks.filter((t) => t.status === 'queued');
  const managers = sim.employees.filter((e) => e.isManager && e.id !== employee.id);
  const directReports = employee.isManager
    ? sim.employees.filter((e) => e.managerId === employee.id)
    : [];
  const openDesks = sim.desks.filter(
    (d) => !d.occupantId || d.id === employee.deskId
  );

  const rels = sim.relationships
    .filter((r) => r.a === employee.id || r.b === employee.id)
    .sort((a, b) => b.trust + b.friction - (a.trust + a.friction))
    .slice(0, 5);

  const canCoach = sim.budget >= COACHING_COST;
  const activeLesson =
    sim.lessonStage === 'practicing' &&
    sim.activeConceptIndex >= 0 &&
    sim.activeConceptIndex < MANAGEMENT_CONCEPTS.length
      ? MANAGEMENT_CONCEPTS[sim.activeConceptIndex]
      : null;
  const canConfirmInformalHub =
    activeLesson?.id === 'formal_vs_informal' &&
    employee.informalInfluence >= 80 &&
    Boolean(onConfirmInformalLeader);
  const canApproveSpan =
    activeLesson?.id === 'delegation_span' &&
    employee.isManager &&
    Boolean(onApproveManagerSpan);

  return (
    <aside
      aria-label={`Employee Inspector: ${employee.name}`}
      className="fixed inset-x-2 bottom-[62px] max-h-[43dvh] [@media(max-height:500px)]:left-auto [@media(max-height:500px)]:right-2 [@media(max-height:500px)]:top-[52px] [@media(max-height:500px)]:bottom-[60px] [@media(max-height:500px)]:w-[300px] [@media(max-height:500px)]:max-h-none [@media(max-height:500px)]:rounded-xl lg:left-auto lg:right-3 lg:top-[68px] lg:bottom-[68px] lg:w-[350px] lg:max-h-none lg:rounded-lg z-30 rounded-t-2xl border border-[#24375A] bg-[#0A1324] shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Mobile portrait drag handle */}
      <div className="flex lg:hidden [@media(max-height:500px)]:hidden justify-center pt-2 pb-0.5 bg-[#08101E]">
        <div className="w-10 h-1 rounded-full bg-[#334B70]" aria-hidden="true" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 lg:py-3.5 border-b border-[#1E2E4D] bg-[#08101E]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 lg:w-10 lg:h-10 rounded-full flex items-center justify-center font-bold text-xs text-[#F8FAFC] shrink-0 border-2"
            style={{ backgroundColor: '#111F38', borderColor: employee.shirtColor }}
          >
            {employee.initials}
          </div>
          <div className="min-w-0">
            <h2 className="font-editorial text-sm lg:text-base font-semibold text-[#F8FAFC] truncate">
              {employee.name}
            </h2>
            <p className="text-[11px] text-[#9EB0CE] truncate">
              {employee.role} · {dept.shortName}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close employee inspector"
          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#8FA2C2] hover:text-[#F8FAFC] rounded cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div
        onScroll={() => onProfileInspected?.()}
        onPointerDown={() => onProfileInspected?.()}
        className="flex-1 overflow-y-auto p-3.5 lg:p-4 space-y-3.5 lg:space-y-4 text-xs"
      >
        {/* Live Alerts on Employee */}
        {(employee.dualCommandWarning || employee.hasRumour || employee.stress >= 76) && (
          <div className="space-y-1.5">
            {employee.dualCommandWarning && (() => {
              const deptManager = managers.find((m) => m.department === employee.department);
              return (
                <div className="rounded-lg border border-[#F87171]/50 bg-[#26121A] p-2.5 text-[#FECACA] space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="font-semibold text-[#F87171]">Unity of Command Conflict</div>
                      <p className="text-[11px] mt-0.5 leading-snug">
                        Sitting in {dept.shortName} while reporting to another wing causes conflicting bosses (-18% output).
                      </p>
                    </div>
                  </div>
                  {deptManager && !employee.isManager && (
                    <button
                      type="button"
                      onClick={() => onReassignManager(employee.id, deptManager.id)}
                      className="w-full min-h-[36px] rounded-lg bg-[#34D399] hover:bg-[#4ADE80] text-[#070D19] font-semibold text-xs px-3 py-1.5 transition-colors cursor-pointer"
                    >
                      Fix Now: Report to {deptManager.name.split(' ')[0]} ({dept.shortName})
                    </button>
                  )}
                </div>
              );
            })()}
            {employee.hasRumour && (
              <div className="rounded border border-[#F59E0B]/50 bg-[#241B10] p-2.5 text-[#FDE68A]">
                <span className="font-semibold text-[#F59E0B]">Grapevine Rumour Active: </span>
                Spreading anxiety to peers. Run Coaching or call an All-Hands Huddle.
              </div>
            )}
          </div>
        )}

        {/* Personality & Skills */}
        <div className="space-y-1.5">
          <div className="text-[11px] text-[#8FA2C2]">Personality &amp; Skills</div>
          <p className="text-[#CBD5E1] leading-relaxed">{employee.personality}</p>
          <div className="text-[11px] text-[#93C5FD]">
            {employee.skills.map((sk) => SKILL_LABELS[sk]).join(' · ')}
          </div>
        </div>

        {/* Formal Authority vs Informal Influence */}
        <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#1A2A47]">
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[#93C5FD]">Formal Auth</span>
              <span className="font-mono tabular-nums text-[#F8FAFC]">
                {employee.formalAuthority}
              </span>
            </div>
            <div className="h-1.5 bg-[#15223B] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#60A5FA]"
                style={{ width: `${employee.formalAuthority}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="text-[#D4A359]">Shadow Infl</span>
              <span className="font-mono tabular-nums text-[#F8FAFC]">
                {Math.round(employee.informalInfluence)}
              </span>
            </div>
            <div className="h-1.5 bg-[#15223B] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#D4A359]"
                style={{ width: `${employee.informalInfluence}%` }}
              />
            </div>
          </div>

          {canConfirmInformalHub && (
            <div className="col-span-2 rounded-lg border border-[#D4A359]/50 bg-[#1B1914] p-2.5 space-y-2">
              <div className="flex items-start gap-2">
                <Network className="w-4 h-4 text-[#D4A359] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[11px] text-[#F2D091] leading-snug">
                  <span className="font-semibold text-[#F8FAFC]">Hidden Shadow Leader:</span>{' '}
                  {employee.name.split(' ')[0]} holds {Math.round(employee.informalInfluence)} Shadow Influence vs. {employee.formalAuthority} Formal Authority.
                </div>
              </div>
              <button
                type="button"
                data-testid="confirm-shadow-hub-btn"
                onClick={() => onConfirmInformalLeader?.(employee.id)}
                className="w-full min-h-[38px] rounded-lg bg-[#D4A359] hover:bg-[#E2B66E] text-[#070D19] font-semibold text-xs px-3 py-1.5 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Confirm Informal Leader</span>
              </button>
            </div>
          )}
        </div>

        {/* Live State Gauges: Productivity, Workload, Stress, Morale */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
          {[
            { label: 'Productivity', val: employee.productivity, color: 'bg-[#38BDF8]' },
            {
              label: 'Morale',
              val: employee.morale,
              color: employee.morale >= 60 ? 'bg-[#34D399]' : 'bg-[#D4A359]',
            },
            { label: 'Workload', val: employee.workload, color: 'bg-[#A78BFA]' },
            {
              label: 'Stress',
              val: employee.stress,
              color: employee.stress >= 70 ? 'bg-[#F87171]' : 'bg-[#F59E0B]',
            },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span className="text-[#9EB0CE]">{stat.label}</span>
                <span className="font-mono tabular-nums text-[#F8FAFC]">
                  {Math.round(stat.val)}%
                </span>
              </div>
              <div className="h-1.5 bg-[#15223B] rounded-sm overflow-hidden">
                <div
                  className={`h-full ${stat.color}`}
                  style={{ width: `${Math.max(4, stat.val)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Direct Care & Motivation Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onSendToBreak(employee.id)}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded border border-[#24385D] bg-[#101C33] hover:bg-[#172847] text-[#E6EDF7] font-medium cursor-pointer"
          >
            <Coffee className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
            <span>Coffee Break</span>
          </button>
          <button
            type="button"
            disabled={!canCoach}
            onClick={() => onCoach(employee.id)}
            className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded font-medium ${
              canCoach
                ? 'border border-[#D4A359]/50 bg-[#1B253A] hover:bg-[#24324E] text-[#F2D091] cursor-pointer'
                : 'border border-[#1A2842] bg-[#0D1628] text-[#566A8E] cursor-not-allowed'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Coach (${COACHING_COST})</span>
          </button>
        </div>

        {/* Formal Reporting Line & Desk Controls */}
        <div className="space-y-2.5 pt-3 border-t border-[#1A2A47]">
          <div className="flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
            <UserCog className="w-3.5 h-3.5 text-[#93C5FD]" aria-hidden="true" />
            <span>Structure &amp; Assignment</span>
          </div>

          {employee.isManager ? (
            <div className="rounded-lg border border-[#223659] bg-[#0E192E] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#93C5FD]">
                  <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Span of Control</span>
                </span>
                <span
                  className={`font-mono tabular-nums text-[11px] font-semibold ${
                    directReports.length > 4 ? 'text-[#F87171]' : 'text-[#34D399]'
                  }`}
                >
                  {directReports.length}/4 {directReports.length > 4 ? 'Overloaded' : 'Healthy'}
                </span>
              </div>
              <p className="text-[11px] text-[#9EB0CE] leading-snug">
                {directReports.length > 0
                  ? `Direct reports: ${directReports.map((r) => r.name.split(' ')[0]).join(', ')}`
                  : 'No direct reports assigned yet.'}
              </p>
              {canApproveSpan && (
                <button
                  type="button"
                  data-testid="approve-span-btn"
                  onClick={() => onApproveManagerSpan?.(employee.id)}
                  className="w-full min-h-[38px] rounded-lg bg-[#34D399] hover:bg-[#4ADE80] text-[#051410] font-semibold text-xs px-3 py-1.5 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve Span &amp; Delegation ({directReports.length}/4)</span>
                </button>
              )}
            </div>
          ) : (
            <label className="block space-y-1">
              <span className="text-[11px] text-[#8FA2C2]">Formal Manager (Unity of Command)</span>
              <select
                value={employee.managerId ?? ''}
                onChange={(e) =>
                  onReassignManager(employee.id, e.target.value || null)
                }
                className="w-full rounded border border-[#253A5F] bg-[#0F1B33] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-2 focus:outline-[#D4A359]"
              >
                <option value="">Reports Directly to You (Ops Head)</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({DEPARTMENTS[m.department].shortName})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-[11px] text-[#8FA2C2]">Assigned Desk (or Drag on Floor)</span>
            <select
              value={employee.deskId}
              onChange={(e) => onMoveToDesk(employee.id, e.target.value)}
              className="w-full rounded border border-[#253A5F] bg-[#0F1B33] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-2 focus:outline-[#D4A359]"
            >
              {openDesks.map((d) => (
                <option key={d.id} value={d.id}>
                  {DEPARTMENTS[d.department].shortName} Desk ({d.gx}, {d.gy})
                  {d.id === employee.deskId ? ' · Current' : ' · Open'}
                </option>
              ))}
            </select>
          </label>

          {/* Active or Assignable Task */}
          <div className="space-y-1.5 pt-1">
            <div className="text-[11px] text-[#8FA2C2]">Current Deliverable</div>
            {activeTask ? (
              <div className="rounded border border-[#213457] bg-[#0E192E] p-2.5 space-y-1">
                <div className="flex justify-between font-medium text-[#F8FAFC]">
                  <span className="truncate">{activeTask.title}</span>
                  <span className="font-mono tabular-nums text-[#34D399]">
                    {Math.round((activeTask.progress / activeTask.difficulty) * 100)}%
                  </span>
                </div>
                <div className="h-1.5 bg-[#15223B] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#34D399]"
                    style={{
                      width: `${Math.min(100, (activeTask.progress / activeTask.difficulty) * 100)}%`,
                    }}
                  />
                </div>
                <div className="text-[10px] text-[#8FA2C2]">
                  Skill: {SKILL_LABELS[activeTask.requiredSkill]} ·{' '}
                  {employee.skills.includes(activeTask.requiredSkill)
                    ? 'Strong Skill Match (+45%)'
                    : 'Skill Mismatch (Slower)'}
                </div>
              </div>
            ) : queuedTasks.length > 0 ? (
              <div className="space-y-1">
                {queuedTasks.slice(0, 3).map((t) => {
                  const match = employee.skills.includes(t.requiredSkill);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onAssignTask(t.id, employee.id)}
                      className="w-full text-left rounded border border-[#23375B] bg-[#0F1B33] hover:border-[#D4A359] p-2 transition-colors cursor-pointer"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="font-medium text-[#F8FAFC] truncate">
                          Assign: {t.title}
                        </span>
                        <span
                          className={`text-[10px] font-semibold shrink-0 ${
                            match ? 'text-[#34D399]' : 'text-[#9EB0CE]'
                          }`}
                        >
                          {match ? 'Skill Match' : SKILL_LABELS[t.requiredSkill]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-[#7D90B0] italic">
                No queued tasks right now.
              </div>
            )}
          </div>
        </div>

        {/* Informal Relationships Explorer */}
        <div className="space-y-2 pt-3 border-t border-[#1A2A47]">
          <div className="flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
            <HeartHandshake className="w-3.5 h-3.5 text-[#D4A359]" aria-hidden="true" />
            <span>Key Relationships (Shadow Network)</span>
          </div>
          <div className="space-y-1.5">
            {rels.map((r) => {
              const otherId = r.a === employee.id ? r.b : r.a;
              const other = sim.employees.find((e) => e.id === otherId);
              if (!other) return null;
              const isFriction = r.friction >= 55;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSelectEmployee(other.id)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#0E192E] hover:bg-[#152442] transition-colors cursor-pointer text-left"
                >
                  <span className="text-[#E6EDF7] font-medium truncate">
                    {other.name}
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[11px] shrink-0 ${
                      isFriction ? 'text-[#F87171]' : 'text-[#D4A359]'
                    }`}
                  >
                    {isFriction
                      ? `Friction ${Math.round(r.friction)}`
                      : `Trust ${Math.round(r.trust)}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
};
