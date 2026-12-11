import React, { useState } from 'react';
import { Edit2, Trash2, ArrowUpRight, ArrowDownRight, Tag, CreditCard, Inbox, ChevronLeft, ChevronRight } from 'lucide-react';
import { useExpense } from '../../context/ExpenseContext';
import type { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { TransactionFilter } from './TransactionFilter';
import { TransactionFormModal } from './TransactionFormModal';

const ITEMS_PER_PAGE = 8;

export const TransactionList: React.FC = () => {
  const { filteredTransactions, deleteTransaction } = useExpense();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE) || 1;
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleDelete = async (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete transaction "${title}"?`)) {
      await deleteTransaction(id);
    }
  };

  const handleEdit = (t: Transaction) => {
    setEditingTransaction(t);
  };

  return (
    <div className="space-y-4">
      {/* Top Filter Component */}
      <TransactionFilter onAddClick={() => setIsAddModalOpen(true)} />

      {/* Main Table Card */}
      <div className="bg-[#12141a]/90 border border-white/[0.07] rounded-2xl shadow-sm overflow-hidden">
        
        {paginatedTransactions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.07] bg-[#0c0e12]/70 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  <th className="py-3.5 px-4">Transaction</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Method</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-xs">
                {paginatedTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';

                  return (
                    <tr key={tx.id} className="hover:bg-white/[0.03] transition-colors group">
                      {/* Title & Notes */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-xl border flex-shrink-0 ${
                            isIncome
                              ? 'bg-emerald-400/10 text-emerald-300/90 border-emerald-400/20'
                              : 'bg-rose-400/10 text-rose-300/90 border-rose-400/20'
                          }`}>
                            {isIncome ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                          </div>
                          <div>
                            <p className="font-medium text-zinc-200 group-hover:text-zinc-50 transition-colors">{tx.title}</p>
                            {tx.notes && <p className="text-[11px] text-zinc-400 truncate max-w-xs">{tx.notes}</p>}
                            {tx.tags && tx.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {tx.tags.map((tag) => (
                                  <span key={tag} className="px-1.5 py-0.5 rounded text-[10px] bg-[#0c0e12] border border-white/[0.07] text-emerald-300/85 font-mono">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Category Badge */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0c0e12] border border-white/[0.07] text-[11px] font-medium text-zinc-300">
                          <Tag className="w-3 h-3 text-zinc-500" />
                          {tx.category}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-zinc-300 font-mono text-[11px]">
                        {formatDate(tx.date)}
                      </td>

                      {/* Payment Method */}
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 capitalize">
                          <CreditCard className="w-3 h-3 text-zinc-500" />
                          {(tx.paymentMethod || 'card').replace('_', ' ')}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4 text-right">
                        <span className={`font-semibold font-mono text-sm ${isIncome ? 'text-emerald-300/95' : 'text-rose-300/95'}`}>
                          {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleEdit(tx)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
                            title="Edit transaction"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(tx.id, tx.title)}
                            className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-400/10 transition-colors"
                            title="Delete transaction"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 px-4 flex flex-col items-center justify-center text-zinc-500">
            <div className="p-3 rounded-2xl bg-[#0c0e12] border border-white/[0.07] mb-3">
              <Inbox className="w-8 h-8 opacity-50" />
            </div>
            <p className="text-sm font-medium text-zinc-300 mb-1">No Transactions Found</p>
            <p className="text-xs text-zinc-400 max-w-sm text-center">
              No financial entries matched your filter parameters. Try adjusting your search query or add a new transaction.
            </p>
          </div>
        )}

        {/* Footer & Pagination */}
        {filteredTransactions.length > 0 && (
          <div className="px-4 py-3 border-t border-white/[0.06] bg-[#0c0e12]/50 flex items-center justify-between text-xs text-zinc-400">
            <span>
              Showing {Math.min(filteredTransactions.length, (currentPage - 1) * ITEMS_PER_PAGE + 1)} to{' '}
              {Math.min(filteredTransactions.length, currentPage * ITEMS_PER_PAGE)} of {filteredTransactions.length} entries
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1.5 rounded-lg bg-[#0c0e12] border border-white/[0.07] text-zinc-300 hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-medium text-zinc-300 font-mono">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1.5 rounded-lg bg-[#0c0e12] border border-white/[0.07] text-zinc-300 hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Add / Edit Form Modal */}
      <TransactionFormModal
        isOpen={isAddModalOpen || Boolean(editingTransaction)}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTransaction(null);
        }}
        initialData={editingTransaction}
      />
    </div>
  );
};
