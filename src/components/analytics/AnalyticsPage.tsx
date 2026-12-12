import React, { useState, useMemo } from 'react';
import {
  PieChart as PieIcon,
  BarChart3,
  Hash,
  CreditCard,
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Legend
} from 'recharts';
import { useExpense } from '../../context/expenseHooks';
import { formatCurrency, parseLocalDate } from '../../utils/formatters';
import { FinancialCoachCard } from '../dashboard/FinancialCoachCard';

type TimeRange = 'this_month' | '3_months' | '6_months' | 'ytd' | 'all';

const CATEGORY_COLORS = [
  '#5BB998', '#6FA8DC', '#9F9FED', '#D88CA3', '#D9B468',
  '#E07A7A', '#818CF8', '#64B6AC', '#84A98C', '#94A3B8'
];

export const AnalyticsPage: React.FC = () => {
  const { transactions } = useExpense();
  const [timeRange, setTimeRange] = useState<TimeRange>('this_month');

  // Filter transactions according to selected time range
  const filteredData = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return transactions.filter((tx) => {
      const txDate = parseLocalDate(tx.date);
      if (isNaN(txDate.getTime())) return true;

      if (timeRange === 'this_month') {
        return txDate.getFullYear() === currentYear && txDate.getMonth() === currentMonth;
      }
      if (timeRange === '3_months') {
        const threeMonthsAgo = new Date(now);
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        return txDate >= threeMonthsAgo;
      }
      if (timeRange === '6_months') {
        const sixMonthsAgo = new Date(now);
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        return txDate >= sixMonthsAgo;
      }
      if (timeRange === 'ytd') {
        return txDate.getFullYear() === currentYear;
      }
      return true; // 'all'
    });
  }, [transactions, timeRange]);

  // Compute key summary totals for the selected period
  const periodSummary = useMemo(() => {
    const income = filteredData.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expense = filteredData.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const net = income - expense;
    const savingsRate = income > 0 ? Math.max(0, ((income - expense) / income) * 100) : 0;

    return { income, expense, net, savingsRate };
  }, [filteredData]);

  // Monthly trend chart data (chronologically sorted by YYYY-MM)
  const monthlyTrendData = useMemo(() => {
    const monthlyMap: Record<string, { month: string; income: number; expense: number }> = {};

    filteredData.forEach((tx) => {
      const d = parseLocalDate(tx.date);
      if (isNaN(d.getTime())) return;
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      if (!monthlyMap[sortKey]) {
        monthlyMap[sortKey] = { month: monthLabel, income: 0, expense: 0 };
      }
      if (tx.type === 'income') {
        monthlyMap[sortKey].income += tx.amount;
      } else {
        monthlyMap[sortKey].expense += tx.amount;
      }
    });

    return Object.keys(monthlyMap)
      .sort()
      .map((key) => monthlyMap[key]);
  }, [filteredData]);

  // Category breakdown for Pie Chart
  const categoryPieData = useMemo(() => {
    const catMap: Record<string, number> = {};
    filteredData
      .filter((t) => t.type === 'expense')
      .forEach((tx) => {
        catMap[tx.category] = (catMap[tx.category] || 0) + tx.amount;
      });

    return Object.entries(catMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData]);

  // Tag analytics breakdown
  const tagAnalytics = useMemo(() => {
    const tagMap: Record<string, { total: number; count: number; income: number; expense: number }> = {};

    filteredData.forEach((tx) => {
      if (tx.tags && Array.isArray(tx.tags) && tx.tags.length > 0) {
        tx.tags.forEach((tag) => {
          const cleanTag = tag.trim().toLowerCase();
          if (!tagMap[cleanTag]) {
            tagMap[cleanTag] = { total: 0, count: 0, income: 0, expense: 0 };
          }
          tagMap[cleanTag].count += 1;
          tagMap[cleanTag].total += tx.amount;
          if (tx.type === 'income') {
            tagMap[cleanTag].income += tx.amount;
          } else {
            tagMap[cleanTag].expense += tx.amount;
          }
        });
      }
    });

    return Object.entries(tagMap)
      .map(([tag, data]) => ({ tag, ...data }))
      .sort((a, b) => b.expense - a.expense);
  }, [filteredData]);

  // Payment method breakdown
  const paymentMethodData = useMemo(() => {
    const pMap: Record<string, { label: string; amount: number; count: number }> = {
      card: { label: 'Credit / Debit Card', amount: 0, count: 0 },
      bank_transfer: { label: 'Bank Transfer', amount: 0, count: 0 },
      digital_wallet: { label: 'Digital Wallet', amount: 0, count: 0 },
      cash: { label: 'Cash', amount: 0, count: 0 },
    };

    filteredData.forEach((tx) => {
      const method = tx.paymentMethod || 'card';
      if (pMap[method]) {
        pMap[method].amount += tx.amount;
        pMap[method].count += 1;
      }
    });

    return Object.values(pMap).filter((item) => item.count > 0);
  }, [filteredData]);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-400/10 text-emerald-300/90 border border-emerald-400/20">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-semibold text-zinc-100 tracking-tight">Financial Analytics & Insights</h2>
          </div>
          <p className="text-xs text-zinc-400 mt-1">Deep-dive into income patterns, category expenses, and tag analytics</p>
        </div>

        {/* Time Period Filter Pills */}
        <div className="flex items-center p-1 rounded-xl bg-[#0c0e12] border border-white/[0.07] text-xs overflow-x-auto no-scrollbar">
          {(
            [
              { key: 'this_month', label: 'This Month' },
              { key: '3_months', label: '3 Months' },
              { key: '6_months', label: '6 Months' },
              { key: 'ytd', label: 'YTD' },
              { key: 'all', label: 'All Time' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              onClick={() => setTimeRange(item.key)}
              className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                timeRange === item.key
                  ? 'bg-white/[0.09] text-zinc-100 border border-white/[0.08] shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Period Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Net Balance */}
        <div className="p-4 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Net Surplus</span>
            <Wallet className="w-4 h-4 text-sky-300/90" />
          </div>
          <h3 className={`text-lg sm:text-2xl font-semibold ${periodSummary.net >= 0 ? 'text-zinc-100' : 'text-rose-300/90'}`}>
            {formatCurrency(periodSummary.net)}
          </h3>
        </div>

        {/* Period Income */}
        <div className="p-4 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Period Income</span>
            <TrendingUp className="w-4 h-4 text-emerald-300/90" />
          </div>
          <h3 className="text-lg sm:text-2xl font-semibold text-emerald-300/95">
            +{formatCurrency(periodSummary.income)}
          </h3>
        </div>

        {/* Period Expenses */}
        <div className="p-4 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Period Expenses</span>
            <TrendingDown className="w-4 h-4 text-rose-300/90" />
          </div>
          <h3 className="text-lg sm:text-2xl font-semibold text-rose-300/95">
            -{formatCurrency(periodSummary.expense)}
          </h3>
        </div>

        {/* Period Savings Rate */}
        <div className="p-4 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] sm:text-xs font-medium text-zinc-400 uppercase tracking-wider">Savings Rate</span>
            <PiggyBank className="w-4 h-4 text-indigo-300/90" />
          </div>
          <h3 className="text-lg sm:text-2xl font-semibold text-indigo-200/95">
            {periodSummary.savingsRate.toFixed(1)}%
          </h3>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Income vs Expense Monthly Trend Bar Chart */}
        <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-zinc-100 text-base flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-300/90" /> Monthly Comparison
            </h3>
            <span className="text-xs text-zinc-400 font-mono">Income vs Expenses</span>
          </div>

          <div className="h-72 w-full pt-2">
            {monthlyTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                  <XAxis dataKey="month" stroke="#71717a" tick={{ fontSize: 11, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
                  <YAxis stroke="#71717a" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#14171f', borderColor: 'rgba(255,255,255,0.09)', borderRadius: '12px', color: '#f4f4f5', fontSize: '12px' }}
                    formatter={(val: any) => [formatCurrency(Number(val) || 0)]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#a1a1aa' }} />
                  <Bar dataKey="income" name="Income" fill="#5BB998" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#E07A7A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
                No monthly trend data for this period
              </div>
            )}
          </div>
        </div>

        {/* Category Expense Distribution Pie Chart */}
        <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-zinc-100 text-base flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-sky-300/90" /> Category Breakdown
            </h3>
            <span className="text-xs text-zinc-400 font-mono">Share of total spend</span>
          </div>

          <div className="h-72 w-full pt-2 flex items-center justify-center">
            {categoryPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    stroke="none"
                    dataKey="value"
                  >
                    {categoryPieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#14171f', borderColor: 'rgba(255,255,255,0.09)', borderRadius: '12px', color: '#f4f4f5', fontSize: '12px' }}
                    itemStyle={{ color: '#e4e4e7' }}
                    formatter={(val: any) => [formatCurrency(Number(val) || 0)]}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#a1a1aa' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-zinc-500 text-xs">
                No category expenses recorded for this period
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Dedicated Multi-Tag Analytics Section */}
      <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
          <div>
            <h3 className="font-semibold text-zinc-100 text-base flex items-center gap-2">
              <Hash className="w-4 h-4 text-emerald-300/90" /> Tag Spending Analytics
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Expense distribution categorized by custom transaction #tags
            </p>
          </div>
          <span className="text-xs text-emerald-300/90 bg-emerald-400/10 px-3 py-1 rounded-xl border border-emerald-400/20 font-mono self-start sm:self-auto">
            {tagAnalytics.length} Tags Tracked
          </span>
        </div>

        {tagAnalytics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tagAnalytics.map((item) => {
              const percentage = periodSummary.expense > 0 ? (item.expense / periodSummary.expense) * 100 : 0;

              return (
                <div key={item.tag} className="p-4 rounded-xl bg-[#0c0e12] border border-white/[0.06] hover:border-white/[0.12] transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono font-medium text-sm text-emerald-300/90 bg-emerald-400/10 px-2.5 py-1 rounded-lg border border-emerald-400/20">
                      #{item.tag}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {item.count} {item.count === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between mt-3 mb-1">
                    <span className="text-xs text-zinc-400">Total Spent:</span>
                    <span className="font-semibold font-mono text-sm text-zinc-100">
                      {formatCurrency(item.expense)}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-[#161922] rounded-full h-1.5 overflow-hidden border border-white/[0.05]">
                    <div
                      className="bg-emerald-400/80 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-zinc-500 mt-1">
                    <span>Share of Expenses</span>
                    <span className="font-mono text-zinc-400">{percentage.toFixed(1)}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-zinc-500 text-xs">
            No tags found in current transactions. Add tags like <code className="text-emerald-300/90">#vacation</code> or <code className="text-emerald-300/90">#essential</code> when creating entries!
          </div>
        )}
      </div>

      {/* Payment Method Distribution */}
      <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm space-y-4">
        <h3 className="font-semibold text-zinc-100 text-base flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-indigo-300/90" /> Payment Methods Usage
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {paymentMethodData.map((item) => (
            <div key={item.label} className="p-4 rounded-xl bg-[#0c0e12] border border-white/[0.06]">
              <span className="text-xs font-medium text-zinc-400 block mb-1">{item.label}</span>
              <h4 className="text-lg font-semibold text-zinc-100 font-mono">{formatCurrency(item.amount)}</h4>
              <span className="text-[11px] text-zinc-500 mt-1 block">{item.count} transactions</span>
            </div>
          ))}
        </div>
      </div>

      {/* Full AI Financial Coach Report */}
      <FinancialCoachCard />
    </div>
  );
};
