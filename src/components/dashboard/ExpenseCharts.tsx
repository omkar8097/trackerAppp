import React, { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import { PieChart as PieIcon, BarChart3, Info } from 'lucide-react';
import { useExpense } from '../../context/expenseHooks';
import { formatCurrency, parseLocalDate } from '../../utils/formatters';

const CHART_COLORS = [
  '#5BB998', '#6FA8DC', '#E07A7A', '#D9B468', '#9F9FED',
  '#D88CA3', '#64B6AC', '#818CF8', '#84A98C', '#94A3B8',
];

export const ExpenseCharts: React.FC = () => {
  const { transactions } = useExpense();

  // Category Pie Data
  const categoryData = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense');
    const map: Record<string, number> = {};

    expenses.forEach((t) => {
      map[t.category] = (map[t.category] || 0) + t.amount;
    });

    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  // Monthly Income vs Expense Bar Data
  const monthlyData = useMemo(() => {
    const map: Record<string, { month: string; income: number; expense: number }> = {};

    transactions.forEach((t) => {
      const date = parseLocalDate(t.date);
      if (isNaN(date.getTime())) return;
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      if (!map[monthKey]) {
        map[monthKey] = { month: monthLabel, income: 0, expense: 0 };
      }

      if (t.type === 'income') {
        map[monthKey].income += t.amount;
      } else {
        map[monthKey].expense += t.amount;
      }
    });

    return Object.keys(map)
      .sort()
      .slice(-6)
      .map((key) => map[key]);
  }, [transactions]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      
      {/* Donut Chart Card */}
      <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-400/10 text-amber-300/90 border border-amber-400/20">
              <PieIcon className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-zinc-100">Expenses by Category</h3>
              <p className="text-xs text-zinc-400">Distribution of current spending</p>
            </div>
          </div>
        </div>

        {categoryData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  stroke="none"
                  dataKey="value"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val) || 0), 'Amount']}
                  contentStyle={{ backgroundColor: '#14171f', borderColor: 'rgba(255,255,255,0.09)', borderRadius: '12px', color: '#f4f4f5', fontSize: '12px' }}
                  itemStyle={{ color: '#e4e4e7' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-zinc-500 border border-dashed border-white/[0.08] rounded-xl">
            <Info className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No expense data to display chart</p>
          </div>
        )}

        {/* Category Legend Pills */}
        <div className="flex flex-wrap gap-2 mt-4 max-h-20 overflow-y-auto">
          {categoryData.slice(0, 6).map((item, idx) => (
            <div key={item.name} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c0e12] border border-white/[0.06] text-[11px] text-zinc-300">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
              />
              <span className="truncate max-w-[100px]">{item.name}</span>
              <span className="font-semibold text-zinc-400">{formatCurrency(item.value)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bar Chart Card */}
      <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-400/10 text-sky-300/90 border border-sky-400/20">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-zinc-100">Income vs Expense Trend</h3>
              <p className="text-xs text-zinc-400">Monthly financial comparison</p>
            </div>
          </div>
        </div>

        {monthlyData.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="month" stroke="#71717a" tick={{ fontSize: 12, fill: '#a1a1aa' }} axisLine={false} tickLine={false} />
                <YAxis stroke="#71717a" tick={{ fontSize: 11, fill: '#71717a' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [formatCurrency(Number(val) || 0)]}
                  contentStyle={{ backgroundColor: '#14171f', borderColor: 'rgba(255,255,255,0.09)', borderRadius: '12px', color: '#f4f4f5', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px', color: '#a1a1aa' }} />
                <Bar dataKey="income" name="Income" fill="#5BB998" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#E07A7A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-zinc-500 border border-dashed border-white/[0.08] rounded-xl">
            <Info className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No monthly data available</p>
          </div>
        )}
      </div>

    </div>
  );
};
