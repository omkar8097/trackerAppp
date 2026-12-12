import { createContext, useContext } from 'react';
import type {
  Transaction,
  Category,
  Budget,
  FinancialSummary,
  FilterOptions,
  TransactionType,
} from '../types';

export interface ExpenseContextType {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  availableTags: string[];
  loading: boolean;
  filterOptions: FilterOptions;
  filteredTransactions: Transaction[];
  summary: FinancialSummary;
  setFilterOptions: React.Dispatch<React.SetStateAction<FilterOptions>>;
  resetFilters: () => void;
  addTransaction: (t: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;
  updateTransaction: (id: string, t: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addCategory: (name: string, type: TransactionType, color?: string, icon?: string) => Promise<Category>;
  deleteCategory: (categoryId: string) => Promise<void>;
  updateBudget: (categoryId: string, monthlyLimit: number) => Promise<void>;
  deleteBudget: (categoryId: string) => Promise<void>;
  resetToDemoData: () => void;
}

export const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export const useExpense = () => {
  const context = useContext(ExpenseContext);
  if (!context) {
    throw new Error('useExpense must be used within an ExpenseProvider');
  }
  return context;
};
