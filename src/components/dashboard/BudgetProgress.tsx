import React, { useState } from 'react';
import { Target, Edit2, Check, AlertTriangle, Trash2 } from 'lucide-react';
import { useExpense } from '../../context/expenseHooks';
import { formatCurrency, getCurrentMonthISO } from '../../utils/formatters';

export const BudgetProgress: React.FC = () => {
  const { categories, budgets, transactions, updateBudget, deleteBudget } = useExpense();
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [tempLimit, setTempLimit] = useState<string>('');

  const currentMonth = getCurrentMonthISO();

  // Expenses per category for current month
  const monthlyExpensesByCategory = React.useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'expense' && t.date >= currentMonth.start && t.date <= currentMonth.end)
      .forEach((t) => {
        map[t.category] = (map[t.category] || 0) + t.amount;
      });
    return map;
  }, [transactions, currentMonth]);

  const expenseCategories = categories.filter((c) => c.type === 'expense');

  const handleStartEdit = (categoryId: string, currentLimit: number) => {
    setEditingCategoryId(categoryId);
    setTempLimit(currentLimit ? String(currentLimit) : '');
  };

  const handleSaveBudget = async (categoryId: string) => {
    const limitNum = parseFloat(tempLimit);
    if (!isNaN(limitNum) && limitNum >= 0) {
      await updateBudget(categoryId, limitNum);
    }
    setEditingCategoryId(null);
  };

  return (
    <div className="p-6 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-400/10 text-indigo-300/90 border border-indigo-400/20">
            <Target className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-base text-zinc-100">Monthly Category Budgets</h3>
            <p className="text-xs text-zinc-400">Track spending targets & limits</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {expenseCategories.map((cat) => {
          const budgetObj = budgets.find((b) => b.categoryId === cat.id || b.categoryName === cat.name);
          const limit = budgetObj ? budgetObj.monthlyLimit : 0;
          const spent = monthlyExpensesByCategory[cat.name] || 0;
          const percentage = limit > 0 ? (spent / limit) * 100 : 0;
          const isOver = limit > 0 && spent > limit;
          const isWarning = limit > 0 && percentage >= 80 && !isOver;

          const isEditing = editingCategoryId === cat.id;

          return (
            <div
              key={cat.id}
              className={`p-4 rounded-xl border transition-all ${
                isOver
                  ? 'bg-rose-400/[0.04] border-rose-400/25'
                  : isWarning
                  ? 'bg-amber-400/[0.04] border-amber-400/25'
                  : 'bg-[#0c0e12]/90 border-white/[0.06] hover:border-white/[0.12]'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="font-medium text-sm text-zinc-200 truncate max-w-[130px]">{cat.name}</span>
                </div>

                {isEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      value={tempLimit}
                      onChange={(e) => setTempLimit(e.target.value)}
                      placeholder="Limit"
                      className="w-20 px-2 py-0.5 bg-[#12141a] border border-white/[0.12] rounded text-xs text-zinc-100 focus:outline-none focus:border-indigo-400/60"
                    />
                    <button
                      onClick={() => handleSaveBudget(cat.id)}
                      className="p-1 text-emerald-300 hover:bg-emerald-400/15 rounded"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => handleStartEdit(cat.id, limit)}
                      className="text-zinc-500 hover:text-zinc-300 p-1 transition-colors"
                      title="Set Monthly Budget Limit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {limit > 0 && (
                      <button
                        onClick={() => deleteBudget(cat.id)}
                        className="text-zinc-500 hover:text-rose-300 p-1 transition-colors"
                        title="Remove Monthly Budget Limit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Progress and Numbers */}
              <div className="flex items-baseline justify-between text-xs mb-1.5">
                <span className="text-zinc-400">
                  Spent: <span className="text-zinc-200 font-medium">{formatCurrency(spent)}</span>
                </span>
                <span className="text-zinc-400">
                  Limit: <span className="text-zinc-300 font-medium">{limit > 0 ? formatCurrency(limit) : 'Not set'}</span>
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-[#161922] rounded-full h-1.5 overflow-hidden border border-white/[0.05]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isOver
                      ? 'bg-rose-400/85'
                      : isWarning
                      ? 'bg-amber-300/85'
                      : 'bg-emerald-400/80'
                  }`}
                  style={{ width: `${Math.min(100, percentage)}%` }}
                />
              </div>

              {/* Status footer */}
              <div className="mt-2 flex items-center justify-between text-[11px]">
                {limit > 0 ? (
                  <>
                    <span className={isOver ? 'text-rose-300/90 font-medium flex items-center gap-1' : isWarning ? 'text-amber-300/90 font-medium flex items-center gap-1' : 'text-zinc-500'}>
                      {(isOver || isWarning) && <AlertTriangle className="w-3 h-3" />}
                      {percentage.toFixed(0)}% used
                    </span>
                    <span className="text-zinc-500">
                      {isOver ? `Over by ${formatCurrency(spent - limit)}` : `${formatCurrency(limit - spent)} remaining`}
                    </span>
                  </>
                ) : (
                  <span className="text-zinc-500 italic">Click pencil icon to set budget limit</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
