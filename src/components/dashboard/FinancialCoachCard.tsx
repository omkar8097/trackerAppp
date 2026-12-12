import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import { useExpense } from '../../context/expenseHooks';
import { analyzeFinancialHealth } from '../../ai/financialAdvisorModel';
import { formatCurrency } from '../../utils/formatters';

interface Props {
  compact?: boolean;
}

export const FinancialCoachCard: React.FC<Props> = ({ compact = false }) => {
  const { transactions, budgets } = useExpense();
  const [showAll, setShowAll] = useState(!compact);
  const [cutPercent, setCutPercent] = useState<number>(15);

  const report = useMemo(
    () => analyzeFinancialHealth(transactions, budgets),
    [transactions, budgets]
  );

  const visibleRecommendations = showAll
    ? report.recommendations
    : report.recommendations.slice(0, 3);

  const scoreAccent =
    report.healthScore >= 80
      ? 'text-emerald-300 border-emerald-400/25 bg-emerald-400/10'
      : report.healthScore >= 60
      ? 'text-sky-300 border-sky-400/25 bg-sky-400/10'
      : report.healthScore >= 40
      ? 'text-amber-300 border-amber-400/25 bg-amber-400/10'
      : 'text-rose-300 border-rose-400/25 bg-rose-400/10';

  const topCat = report.topExpenseCategory;
  const simulatedMonthlyCut = topCat ? Math.round((topCat.amount * cutPercent) / 100) : 0;
  const simulatedSavingsRate =
    report.monthlyIncome > 0
      ? Math.max(
          0,
          ((report.monthlyIncome - (report.monthlyExpense - simulatedMonthlyCut)) /
            report.monthlyIncome) *
            100
        )
      : 0;

  return (
    <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-400/10 text-emerald-300/90 border border-emerald-400/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-semibold text-base text-zinc-100">AI Financial Coach</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/[0.06] border border-white/[0.08] text-zinc-300">
                On-Device Model
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Analyzes cashflow, category spikes, recurring spend & budget pace
            </p>
          </div>
        </div>

        {/* Health Score & Savings Opportunity Pills */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {report.potentialTotalMonthlySavings > 0 && (
            <div className="px-3 py-1.5 rounded-xl bg-[#0c0e12] border border-white/[0.07] text-xs flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-300/90" />
              <span className="text-zinc-400">Est. Potential:</span>
              <span className="font-semibold font-mono text-emerald-300/95">
                +{formatCurrency(report.potentialTotalMonthlySavings)}/mo
              </span>
            </div>
          )}

          <div className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${scoreAccent}`}>
            <span className="font-mono">{report.healthScore}/100</span>
            <span className="text-[11px] font-medium opacity-90">• {report.healthGrade}</span>
          </div>
        </div>
      </div>

      {/* Sub-score Breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'Savings', value: report.breakdown.savingsScore, max: 35, bar: 'bg-emerald-400/80' },
          { label: 'Budgets', value: report.breakdown.budgetScore, max: 25, bar: 'bg-indigo-400/80' },
          { label: 'Cashflow', value: report.breakdown.cashflowScore, max: 25, bar: 'bg-sky-400/80' },
          { label: 'Stability', value: report.breakdown.stabilityScore, max: 15, bar: 'bg-amber-300/80' },
        ].map((metric) => (
          <div key={metric.label} className="p-3 rounded-xl bg-[#0c0e12] border border-white/[0.06] space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-400">{metric.label}</span>
              <span className="font-mono font-medium text-zinc-200">
                {metric.value}/{metric.max}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#161922] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${metric.bar}`}
                style={{ width: `${Math.min(100, (metric.value / metric.max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Recommendations List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {visibleRecommendations.map((rec) => {
          const priorityBadge =
            rec.priority === 'high'
              ? 'bg-rose-400/10 text-rose-300 border-rose-400/25'
              : rec.priority === 'medium'
              ? 'bg-amber-400/10 text-amber-300 border-amber-400/25'
              : 'bg-emerald-400/10 text-emerald-300 border-emerald-400/25';

          const Icon = rec.priority === 'high' ? AlertTriangle : Lightbulb;

          return (
            <div
              key={rec.id}
              className="p-4 rounded-xl bg-[#0c0e12]/90 border border-white/[0.06] hover:border-white/[0.11] transition-colors flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-medium capitalize ${priorityBadge}`}
                  >
                    <Icon className="w-3 h-3" />
                    {rec.priority === 'tip' ? rec.topic : `${rec.priority} priority`}
                  </span>
                  {rec.potentialMonthlySavings && rec.potentialMonthlySavings > 0 ? (
                    <span className="text-[10px] font-mono text-emerald-300/90 bg-emerald-400/10 border border-emerald-400/20 px-1.5 py-0.5 rounded">
                      Save ~{formatCurrency(rec.potentialMonthlySavings)}/mo
                    </span>
                  ) : null}
                </div>
                <h4 className="text-xs font-semibold text-zinc-100 leading-snug">{rec.title}</h4>
                <p className="text-[11px] text-zinc-400 leading-relaxed">{rec.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Show More / Less Toggle */}
      {report.recommendations.length > 3 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="px-3.5 py-1.5 rounded-xl bg-[#0c0e12] border border-white/[0.07] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors flex items-center gap-1.5"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" /> Show fewer insights
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" /> View all {report.recommendations.length} insights
              </>
            )}
          </button>
        </div>
      )}

      {/* Interactive What-If Savings Simulator */}
      {topCat && topCat.amount > 0 && (
        <div className="p-4 rounded-xl bg-[#0c0e12] border border-white/[0.06] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-indigo-300/90 flex-shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-xs">
              <span className="text-zinc-300 font-medium">What-If Simulator: </span>
              <span className="text-zinc-400">
                Trim <span className="text-zinc-200 font-medium">{topCat.name}</span> by{' '}
                <span className="text-indigo-300 font-mono font-semibold">{cutPercent}%</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center p-0.5 rounded-lg bg-[#12141a] border border-white/[0.07] text-[11px]">
              {[5, 10, 15, 25].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setCutPercent(pct)}
                  className={`px-2 py-1 rounded-md font-mono transition-colors ${
                    cutPercent === pct
                      ? 'bg-white/[0.09] text-zinc-100 font-semibold'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  -{pct}%
                </button>
              ))}
            </div>

            <div className="text-xs text-zinc-400 flex items-center gap-2 font-mono">
              <span className="text-emerald-300/95 font-semibold">
                +{formatCurrency(simulatedMonthlyCut)}/mo
              </span>
              <span className="text-zinc-600">•</span>
              <span>{formatCurrency(simulatedMonthlyCut * 12)}/yr</span>
              {report.monthlyIncome > 0 && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className="text-indigo-300">{simulatedSavingsRate.toFixed(1)}% rate</span>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
