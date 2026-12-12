import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Flame,
  Rocket,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { CONCEPT_BY_ID } from '../sim/concepts';
import { DailySummaryReport } from '../sim/types';

interface DailySummaryModalProps {
  summary: DailySummaryReport;
  onStartNextDay: () => void;
  onLaunchEarly?: () => void;
}

function formatSignedCurrency(val: number): string {
  const abs = Math.abs(val).toLocaleString();
  return val >= 0 ? `+$${abs}` : `-$${abs}`;
}

function formatSignedDelta(val: number, suffix = ''): string {
  if (val === 0) return `0${suffix}`;
  return val > 0 ? `+${val}${suffix}` : `${val}${suffix}`;
}

export const DailySummaryModal: React.FC<DailySummaryModalProps> = ({
  summary,
  onStartNextDay,
  onLaunchEarly,
}) => {
  const netPositive = summary.netCashFlow >= 0;
  const canLaunchEarly = summary.endingLaunch >= 100 && Boolean(onLaunchEarly);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`End of Day ${summary.dayCompleted} Executive Summary`}
      data-testid="daily-summary-modal"
      className="fixed inset-0 z-50 bg-[#050A15]/88 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-xl max-h-[90dvh] rounded-2xl border border-[#2A4068] bg-[#091224] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#1D2F50] bg-[#070E1C] flex items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#D4A359] font-semibold">
              End of Day {summary.dayCompleted} · 06:00 PM
            </div>
            <h2 className="font-editorial text-lg sm:text-xl font-semibold text-[#F8FAFC] mt-0.5">
              Daily Executive Briefing
            </h2>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wider text-[#8FA2C2]">
              Ending Cash
            </div>
            <div
              className={`font-mono tabular-nums text-base sm:text-lg font-bold ${
                summary.endingBudget < 600 ? 'text-[#F87171]' : 'text-[#34D399]'
              }`}
            >
              ${summary.endingBudget.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* Cash Crunch Alert */}
          {summary.cashCrunchWarning && (
            <div className="rounded-xl border border-[#F87171]/55 bg-[#2A111A] px-3.5 py-2.5 flex items-start gap-2.5 text-[#FECACA]">
              <AlertTriangle className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold text-[#FCA5A5]">Cash Flow Crunch Warning</div>
                <p className="text-[11px] leading-snug mt-0.5 text-[#FECACA]/90">
                  Daily payroll &amp; upkeep are outpacing revenue. Prioritize skill-matched deliverables on Day {summary.nextDay} to keep reserves healthy.
                </p>
              </div>
            </div>
          )}

          {/* Top KPI Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[#1E3154] bg-[#0D182D] p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#8FA2C2]">
                <Rocket className="w-3.5 h-3.5 text-[#D4A359]" aria-hidden="true" />
                <span>Launch</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-base font-bold text-[#F8FAFC]">
                  {summary.endingLaunch}%
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    summary.launchDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'
                  }`}
                >
                  {formatSignedDelta(summary.launchDelta, '%')}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#1E3154] bg-[#0D182D] p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#8FA2C2]">
                <Briefcase className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
                <span>Deliverables</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-base font-bold text-[#34D399]">
                  {summary.tasksCompletedToday}
                </span>
                <span className="text-[11px] text-[#9EB0CE]">shipped</span>
                {summary.tasksMissedToday > 0 && (
                  <span className="text-[11px] text-[#F87171] font-semibold">
                    · {summary.tasksMissedToday} missed
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#1E3154] bg-[#0D182D] p-3">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#8FA2C2]">
                {summary.moraleDelta >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 text-[#F87171]" aria-hidden="true" />
                )}
                <span>Team Pulse</span>
              </div>
              <div className="mt-1 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 font-mono tabular-nums text-[11px] leading-tight">
                <span className={summary.moraleDelta >= 0 ? 'text-[#34D399]' : 'text-[#F87171]'}>
                  Morale {formatSignedDelta(summary.moraleDelta)}
                </span>
                <span className="hidden sm:inline text-[#4E6488]">·</span>
                <span className={summary.trustDelta >= 0 ? 'text-[#93C5FD]' : 'text-[#F87171]'}>
                  Trust {formatSignedDelta(summary.trustDelta)}
                </span>
              </div>
            </div>
          </div>

          {/* Daily Financial Ledger (P&L) */}
          <div className="rounded-xl border border-[#1E3154] bg-[#0C1629] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#9EB0CE] font-semibold">
                Day {summary.dayCompleted} Financial Ledger (P&amp;L)
              </span>
              <span
                className={`font-mono tabular-nums text-xs font-bold ${
                  netPositive ? 'text-[#34D399]' : 'text-[#F87171]'
                }`}
              >
                Net {formatSignedCurrency(summary.netCashFlow)}
              </span>
            </div>

            <div className="space-y-1 text-[11px] font-mono tabular-nums">
              <div className="flex items-center justify-between text-[#CBD5E1]">
                <span className="font-sans">Deliverable Revenue Earned</span>
                <span className="text-[#34D399]">+${summary.revenueEarned.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-[#CBD5E1]">
                <span className="font-sans">Daily Staff Payroll (12 Staff)</span>
                <span className="text-[#F87171]">-${summary.payrollExpense.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between text-[#CBD5E1]">
                <span className="font-sans">Workspace &amp; Desk Upkeep</span>
                <span className="text-[#F87171]">-${summary.deskUpkeepExpense.toLocaleString()}</span>
              </div>
              {summary.actionSpending > 0 && (
                <div className="flex items-center justify-between text-[#CBD5E1]">
                  <span className="font-sans">Management Investments (Huddles/Links/Desks)</span>
                  <span className="text-[#FBBF24]">-${summary.actionSpending.toLocaleString()}</span>
                </div>
              )}
              {summary.missedTaskFines > 0 && (
                <div className="flex items-center justify-between text-[#FCA5A5]">
                  <span className="font-sans">Missed SLA Deadline Fines</span>
                  <span className="text-[#F87171]">-${summary.missedTaskFines.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Floor Highlights & Concepts Mastered Today */}
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-[#1E3154] bg-[#0C1629] p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#9EB0CE]">
                <Sparkles className="w-3.5 h-3.5 text-[#D4A359]" aria-hidden="true" />
                <span>Floor Watch</span>
              </div>
              <div className="text-[11px] text-[#E6EDF7]">
                Top output: <strong className="text-[#34D399]">{summary.topPerformerName}</strong>
              </div>
              {summary.atRiskEmployeeName ? (
                <div className="flex items-center gap-1.5 text-[11px] text-[#FBBF24]">
                  <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Burnout watch: {summary.atRiskEmployeeName}</span>
                </div>
              ) : (
                <div className="text-[11px] text-[#8FA2C2]">
                  No staff in critical burnout zone.
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#1E3154] bg-[#0C1629] p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#9EB0CE]">
                <BookOpen className="w-3.5 h-3.5 text-[#60A5FA]" aria-hidden="true" />
                <span>Principles Applied Today</span>
              </div>
              {summary.conceptsMasteredToday.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {summary.conceptsMasteredToday.map((cid) => (
                    <span
                      key={cid}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#102926] border border-[#34D399]/35 text-[10px] font-medium text-[#A7F3D0]"
                    >
                      <CheckCircle2 className="w-3 h-3 text-[#34D399]" aria-hidden="true" />
                      {CONCEPT_BY_ID[cid].shortTitle}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] text-[#8FA2C2]">
                  Open the Concepts guide on Day {summary.nextDay} to try new management principles.
                </div>
              )}
            </div>
          </div>

          {/* Tomorrow's Incoming Pressure */}
          <div className="rounded-xl border border-[#D4A359]/45 bg-[#161D2E] p-3.5 space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#D4A359] font-semibold">
              Tomorrow’s Focus
            </div>
            <div className="text-xs font-semibold text-[#F8FAFC]">
              {summary.tomorrowTitle}
            </div>
            <p className="text-[11px] text-[#CBD5E1] leading-relaxed">
              {summary.tomorrowBrief}
            </p>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#1D2F50] bg-[#070E1C] flex flex-wrap items-center justify-end gap-2.5">
          {canLaunchEarly && (
            <button
              type="button"
              onClick={onLaunchEarly}
              className="min-h-[42px] px-4 rounded-xl border border-[#34D399]/60 bg-[#0E2B26] hover:bg-[#143D36] text-[#A7F3D0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Rocket className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
              <span>Launch Project Helios Early</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartNextDay}
            data-testid="start-next-day-btn"
            className="min-h-[42px] px-5 rounded-xl bg-[#D4A359] hover:bg-[#E2B671] text-[#070D19] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-lg transition-colors cursor-pointer"
          >
            <span>Start Day {summary.nextDay}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
