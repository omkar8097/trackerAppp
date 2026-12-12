import React, { useState } from 'react';
import { Edit2, Trash2, ArrowUpRight, ArrowDownRight, Tag, CreditCard, Inbox, ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react';
import { useExpense } from '../../context/expenseHooks';
import type { Transaction } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { TransactionFilter } from './TransactionFilter';
import { TransactionFormModal } from './TransactionFormModal';

const ITEMS_PER_PAGE = 8;

export const TransactionList: React.FC = () => {
  const { filteredTransactions, filterOptions, deleteTransaction } = useExpense();
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [confirmDeleteTx, setConfirmDeleteTx] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Reset pagination to page 1 when filter options change without using useEffect
  const filterKey = JSON.stringify(filterOptions);
  const [prevFilterKey, setPrevFilterKey] = useState(filterKey);
  if (filterKey !== prevFilterKey) {
    setPrevFilterKey(filterKey);
    setCurrentPage(1);
  }

  const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const paginatedTransactions = filteredTransactions.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  const handleConfirmDelete = async () => {
    if (!confirmDeleteTx) return;
    setDeleting(true);
    try {
      await deleteTransaction(confirmDeleteTx.id);
      setConfirmDeleteTx(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = (t: Transaction) => {
    setEditingTransaction(t);
  };

  return (
    <div className="space-y-4">
      {/* Top Filter Component */}
      <TransactionFilter onAddClick={() => setIsAddModalOpen(true)} />

      {/* Main Table / Mobile Cards Container */}
      <div className="bg-[#12141a]/90 border border-white/[0.07] rounded-2xl shadow-sm overflow-hidden">
        
        {paginatedTransactions.length > 0 ? (
          <>
            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-white/[0.06]">
              {paginatedTransactions.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <div key={tx.id} className="p-4 space-y-2.5 hover:bg-white/[0.02] transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className={`p-2 rounded-xl border flex-shrink-0 mt-0.5 ${
                          isIncome
                            ? 'bg-emerald-400/10 text-emerald-300/90 border-emerald-400/20'
                            : 'bg-rose-400/10 text-rose-300/90 border-rose-400/20'
                        }`}>
                          {isIncome ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-zinc-100 truncate">{tx.title}</p>
                          <p className="text-[11px] text-zinc-400 mt-0.5">{formatDate(tx.date)}</p>
                        </div>
                      </div>
                      <span className={`font-semibold font-mono text-sm flex-shrink-0 ${isIncome ? 'text-emerald-300/95' : 'text-rose-300/95'}`}>
                        {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                    </div>

                    {tx.notes && <p className="text-xs text-zinc-400 line-clamp-2">{tx.notes}</p>}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0c0e12] border border-white/[0.07] text-[10px] font-medium text-zinc-300">
                          <Tag className="w-2.5 h-2.5 text-zinc-500" />
                          {tx.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 capitalize">
                          <CreditCard className="w-2.5 h-2.5 text-zinc-500" />
                          {(tx.paymentMethod || 'card').replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEdit(tx)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
                          title="Edit transaction"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteTx(tx)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-400/10 transition-colors"
                          title="Delete transaction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {tx.tags && tx.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {tx.tags.map((tag) => (
                          <span key={tag} className="px-1.5 py-0.5 rounded text-[10px] bg-[#0c0e12] border border-white/[0.07] text-emerald-300/85 font-mono">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block overflow-x-auto">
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
                              onClick={() => setConfirmDeleteTx(tx)}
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
          </>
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
              Showing {Math.min(filteredTransactions.length, (safeCurrentPage - 1) * ITEMS_PER_PAGE + 1)} to{' '}
              {Math.min(filteredTransactions.length, safeCurrentPage * ITEMS_PER_PAGE)} of {filteredTransactions.length} entries
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                className="p-1.5 rounded-lg bg-[#0c0e12] border border-white/[0.07] text-zinc-300 hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-medium text-zinc-300 font-mono">
                Page {safeCurrentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                className="p-1.5 rounded-lg bg-[#0c0e12] border border-white/[0.07] text-zinc-300 hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* In-App Delete Confirmation Modal */}
      {confirmDeleteTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-[#12141a] border border-white/[0.09] rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-400/10 border border-rose-400/20 text-rose-300 flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-zinc-100">Delete Transaction?</h4>
                <p className="text-xs text-zinc-400 mt-1">
                  Are you sure you want to delete <span className="text-zinc-200 font-medium">"{confirmDeleteTx.title}"</span> ({formatCurrency(confirmDeleteTx.amount)})?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.07]">
              <button
                type="button"
                onClick={() => setConfirmDeleteTx(null)}
                disabled={deleting}
                className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-rose-400/90 hover:bg-rose-300 text-zinc-950 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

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
