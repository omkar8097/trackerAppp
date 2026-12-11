import React from 'react';
import { Wallet, TrendingUp, TrendingDown, PiggyBank, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useExpense } from '../../context/ExpenseContext';
import { formatCurrency } from '../../utils/formatters';

export const SummaryCards: React.FC = () => {
  const { summary } = useExpense();

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      
      {/* Net Balance Card */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm relative overflow-hidden group hover:border-white/[0.12] transition-all">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Net Balance</span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-sky-400/10 text-sky-300/90 border border-sky-400/20">
            <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="flex items-baseline gap-1">
          <h2 className={`text-base sm:text-2xl font-semibold tracking-tight truncate ${summary.netBalance >= 0 ? 'text-zinc-100' : 'text-rose-300/90'}`}>
            {formatCurrency(summary.netBalance)}
          </h2>
        </div>
        <p className="text-[10px] sm:text-xs text-zinc-500 mt-1.5 flex items-center gap-1 truncate">
          <span>Overall standing</span>
        </p>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-sky-400/[0.04] rounded-full blur-2xl group-hover:bg-sky-400/[0.07] transition-all" />
      </div>

      {/* Monthly Income Card */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm relative overflow-hidden group hover:border-white/[0.12] transition-all">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Total Income</span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-emerald-400/10 text-emerald-300/90 border border-emerald-400/20">
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-1">
          <h2 className="text-base sm:text-2xl font-semibold tracking-tight text-emerald-300/95 truncate">
            +{formatCurrency(summary.totalIncome)}
          </h2>
          <span className="hidden sm:flex text-[11px] font-medium text-emerald-300/85 bg-emerald-400/10 border border-emerald-400/15 px-2 py-0.5 rounded-md items-center">
            <ArrowUpRight className="w-3 h-3 mr-0.5" /> Active
          </span>
        </div>
        <p className="text-[10px] sm:text-xs text-zinc-500 mt-1.5 truncate">
          This month: <span className="text-zinc-300 font-medium">+{formatCurrency(summary.monthlyIncome)}</span>
        </p>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-emerald-400/[0.04] rounded-full blur-2xl group-hover:bg-emerald-400/[0.07] transition-all" />
      </div>

      {/* Monthly Expense Card */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm relative overflow-hidden group hover:border-white/[0.12] transition-all">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Total Expenses</span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-rose-400/10 text-rose-300/90 border border-rose-400/20">
            <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-1">
          <h2 className="text-base sm:text-2xl font-semibold tracking-tight text-rose-300/95 truncate">
            -{formatCurrency(summary.totalExpense)}
          </h2>
          <span className="hidden sm:flex text-[11px] font-medium text-rose-300/85 bg-rose-400/10 border border-rose-400/15 px-2 py-0.5 rounded-md items-center">
            <ArrowDownRight className="w-3 h-3 mr-0.5" /> Spent
          </span>
        </div>
        <p className="text-[10px] sm:text-xs text-zinc-500 mt-1.5 truncate">
          This month: <span className="text-zinc-300 font-medium">-{formatCurrency(summary.monthlyExpense)}</span>
        </p>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-rose-400/[0.04] rounded-full blur-2xl group-hover:bg-rose-400/[0.07] transition-all" />
      </div>

      {/* Savings Rate Card */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm relative overflow-hidden group hover:border-white/[0.12] transition-all">
        <div className="flex items-center justify-between mb-2 sm:mb-3">
          <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Savings Rate</span>
          <div className="p-1.5 sm:p-2 rounded-xl bg-indigo-400/10 text-indigo-300/90 border border-indigo-400/20">
            <PiggyBank className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-1">
          <h2 className="text-base sm:text-2xl font-semibold tracking-tight text-indigo-200/95">
            {summary.savingsRate.toFixed(1)}%
          </h2>
          <span className="text-[10px] sm:text-xs text-zinc-500 hidden sm:inline">Target: 20%+</span>
        </div>
        
        {/* Progress bar */}
        <div className="w-full bg-[#0a0b0e] rounded-full h-1.5 mt-3.5 overflow-hidden border border-white/[0.06]">
          <div
            className="bg-gradient-to-r from-indigo-400/80 to-violet-300/80 h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, summary.savingsRate))}%` }}
          />
        </div>
        <div className="absolute right-0 bottom-0 w-24 h-24 bg-indigo-400/[0.04] rounded-full blur-2xl group-hover:bg-indigo-400/[0.07] transition-all" />
      </div>

    </div>
  );
};
