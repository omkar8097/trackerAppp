import type { FilterOptions, FinancialSummary, Transaction } from '../types/index.ts';
import { getCurrentMonthISO, parseLocalDate } from './formatters.ts';

export const DEFAULT_FILTER_OPTIONS: FilterOptions = {
  searchTerm: '',
  type: 'all',
  category: 'all',
  tag: 'all',
  startDate: '',
  endDate: '',
  sortBy: 'date_desc',
};

export function sanitizeFirestorePayload<T extends Record<string, unknown>>(docData: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(docData).filter(([, value]) => value !== undefined)
  ) as Partial<T>;
}

export function filterAndSortTransactions(
  transactions: Transaction[],
  filterOptions: FilterOptions
): Transaction[] {
  return transactions
    .filter((t) => {
      if (filterOptions.type !== 'all' && t.type !== filterOptions.type) {
        return false;
      }
      if (filterOptions.category !== 'all' && t.category !== filterOptions.category) {
        return false;
      }
      if (filterOptions.tag !== 'all') {
        if (!t.tags || !t.tags.includes(filterOptions.tag.toLowerCase())) {
          return false;
        }
      }
      if (filterOptions.searchTerm) {
        const queryStr = filterOptions.searchTerm.toLowerCase();
        const titleMatch = t.title.toLowerCase().includes(queryStr);
        const notesMatch = (t.notes || '').toLowerCase().includes(queryStr);
        const categoryMatch = t.category.toLowerCase().includes(queryStr);
        const tagMatch = (t.tags || []).some((tag) => tag.toLowerCase().includes(queryStr));
        if (!titleMatch && !notesMatch && !categoryMatch && !tagMatch) {
          return false;
        }
      }
      if (filterOptions.startDate && t.date < filterOptions.startDate) {
        return false;
      }
      if (filterOptions.endDate && t.date > filterOptions.endDate) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (filterOptions.sortBy === 'date_desc') {
        return parseLocalDate(b.date).getTime() - parseLocalDate(a.date).getTime();
      }
      if (filterOptions.sortBy === 'date_asc') {
        return parseLocalDate(a.date).getTime() - parseLocalDate(b.date).getTime();
      }
      if (filterOptions.sortBy === 'amount_desc') return b.amount - a.amount;
      if (filterOptions.sortBy === 'amount_asc') return a.amount - b.amount;
      return 0;
    });
}

export function computeFinancialSummary(
  transactions: Transaction[],
  currentMonth = getCurrentMonthISO()
): FinancialSummary {
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netBalance = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? Math.max(0, ((totalIncome - totalExpense) / totalIncome) * 100) : 0;

  const monthlyIncome = transactions
    .filter((t) => t.type === 'income' && t.date >= currentMonth.start && t.date <= currentMonth.end)
    .reduce((sum, t) => sum + t.amount, 0);

  const monthlyExpense = transactions
    .filter((t) => t.type === 'expense' && t.date >= currentMonth.start && t.date <= currentMonth.end)
    .reduce((sum, t) => sum + t.amount, 0);

  return {
    netBalance,
    totalIncome,
    totalExpense,
    savingsRate,
    monthlyIncome,
    monthlyExpense,
  };
}
