import React, { useState } from 'react';
import { Search, Filter, Download, Plus, ArrowUpDown, Calendar, Hash, ChevronDown, RotateCcw } from 'lucide-react';
import { useExpense } from '../../context/expenseHooks';
import { exportToCSV, getLocalDateISO } from '../../utils/formatters';
import { DEFAULT_FILTER_OPTIONS } from '../../utils/expenseHelpers';
import { DatePicker } from '../common/DatePicker';

interface Props {
  onAddClick: () => void;
}

export const TransactionFilter: React.FC<Props> = ({ onAddClick }) => {
  const { transactions, categories, availableTags, filterOptions, setFilterOptions, resetFilters, filteredTransactions } = useExpense();
  const [showExportMenu, setShowExportMenu] = useState(false);

  const hasActiveFilters =
    filterOptions.searchTerm !== DEFAULT_FILTER_OPTIONS.searchTerm ||
    filterOptions.type !== DEFAULT_FILTER_OPTIONS.type ||
    filterOptions.category !== DEFAULT_FILTER_OPTIONS.category ||
    filterOptions.tag !== DEFAULT_FILTER_OPTIONS.tag ||
    filterOptions.startDate !== DEFAULT_FILTER_OPTIONS.startDate ||
    filterOptions.endDate !== DEFAULT_FILTER_OPTIONS.endDate ||
    filterOptions.sortBy !== DEFAULT_FILTER_OPTIONS.sortBy;

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFilterOptions((prev) => ({ ...prev, searchTerm: e.target.value }));
  };

  const handleTypeChange = (type: 'all' | 'income' | 'expense') => {
    setFilterOptions((prev) => ({ ...prev, type }));
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilterOptions((prev) => ({ ...prev, category: e.target.value }));
  };

  const handleTagChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilterOptions((prev) => ({ ...prev, tag: e.target.value }));
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilterOptions((prev) => ({ ...prev, sortBy: e.target.value as any }));
  };

  const handleStartDate = (value: string) => {
    setFilterOptions((prev) => ({ ...prev, startDate: value }));
  };

  const handleEndDate = (value: string) => {
    setFilterOptions((prev) => ({ ...prev, endDate: value }));
  };

  const handleExportFiltered = () => {
    exportToCSV(filteredTransactions, `expenseflow_filtered_${getLocalDateISO()}.csv`);
    setShowExportMenu(false);
  };

  const handleExportAll = () => {
    exportToCSV(transactions, `expenseflow_all_transactions_${getLocalDateISO()}.csv`);
    setShowExportMenu(false);
  };

  return (
    <div className="p-4 rounded-2xl bg-[#12141a]/90 border border-white/[0.07] shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">

        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-zinc-500" />
          <input
            type="text"
            value={filterOptions.searchTerm}
            onChange={handleSearchChange}
            placeholder="Search by description, notes, category, or #tags..."
            className="w-full pl-10 pr-4 py-2 bg-[#0c0e12] border border-white/[0.07] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100 placeholder-zinc-600 transition-colors"
          />
        </div>

        {/* Primary Type Pills */}
        <div className="flex items-center p-1 rounded-xl bg-[#0c0e12] border border-white/[0.07] text-xs overflow-x-auto no-scrollbar">
          {(['all', 'income', 'expense'] as const).map((t) => (
            <button
              key={t}
              onClick={() => handleTypeChange(t)}
              className={`px-3 py-1.5 rounded-lg capitalize font-medium transition-all ${filterOptions.type === t
                  ? 'bg-white/[0.09] text-zinc-100 border border-white/[0.08] shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Buttons: Clear, Export & Add */}
        <div className="flex items-center gap-2 relative flex-wrap">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 rounded-xl bg-[#0c0e12] border border-white/[0.07] text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors flex items-center gap-1.5"
              title="Reset all search & filters"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Clear Filters
            </button>
          )}
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              disabled={!transactions.length}
              className="px-3 py-2 rounded-xl bg-[#0c0e12] border border-white/[0.07] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors disabled:opacity-50 flex items-center gap-1.5"
              title="Export detailed transaction records to CSV"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV <ChevronDown className="w-3 h-3 text-zinc-500" />
            </button>

            {/* Export Menu Dropdown */}
            {showExportMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-[#14171f] border border-white/[0.09] rounded-2xl shadow-2xl z-50 p-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
                <button
                  onClick={handleExportFiltered}
                  disabled={!filteredTransactions.length}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-emerald-400/10 hover:text-emerald-300 rounded-xl transition-colors disabled:opacity-40 flex items-center justify-between"
                >
                  <span>Export Filtered List</span>
                  <span className="text-[10px] font-mono text-emerald-300/90 bg-emerald-400/10 px-1.5 py-0.5 rounded border border-emerald-400/20">
                    {filteredTransactions.length}
                  </span>
                </button>
                <button
                  onClick={handleExportAll}
                  disabled={!transactions.length}
                  className="w-full text-left px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-sky-400/10 hover:text-sky-300 rounded-xl transition-colors disabled:opacity-40 flex items-center justify-between mt-1"
                >
                  <span>Export All History</span>
                  <span className="text-[10px] font-mono text-sky-300/90 bg-sky-400/10 px-1.5 py-0.5 rounded border border-sky-400/20">
                    {transactions.length}
                  </span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={onAddClick}
            className="px-4 py-2 rounded-xl bg-emerald-400/90 hover:bg-emerald-300 text-zinc-950 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Transaction
          </button>
        </div>
      </div>

      {/* Secondary Filters: Category, Tag, Date Range, Sort */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-3 border-t border-white/[0.06]">

        {/* Category Dropdown */}
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-zinc-500" /> Category
          </label>
          <select
            value={filterOptions.category}
            onChange={handleCategoryChange}
            className="w-full px-3 py-1.5 bg-[#0c0e12] border border-white/[0.07] rounded-xl text-xs focus:outline-none focus:border-emerald-400/50 text-zinc-200"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Tag Dropdown */}
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
            <Hash className="w-3 h-3 text-zinc-500" /> Tag
          </label>
          <select
            value={filterOptions.tag}
            onChange={handleTagChange}
            className="w-full px-3 py-1.5 bg-[#0c0e12] border border-white/[0.07] rounded-xl text-xs focus:outline-none focus:border-emerald-400/50 text-zinc-200 font-mono"
          >
            <option value="all">All Tags</option>
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
        </div>

        {/* Start Date */}
        <div>
          <label htmlFor="filter-start-date" className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-zinc-500" /> From Date
          </label>
          <DatePicker
            id="filter-start-date"
            ariaLabel="From Date"
            size="sm"
            clearable
            value={filterOptions.startDate}
            max={filterOptions.endDate || undefined}
            onChange={handleStartDate}
            placeholder="Start date"
          />
        </div>

        {/* End Date */}
        <div>
          <label htmlFor="filter-end-date" className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-zinc-500" /> To Date
          </label>
          <DatePicker
            id="filter-end-date"
            ariaLabel="To Date"
            size="sm"
            clearable
            value={filterOptions.endDate}
            min={filterOptions.startDate || undefined}
            onChange={handleEndDate}
            placeholder="End date"
          />
        </div>

        {/* Sort By Dropdown */}
        <div className="col-span-2 sm:col-span-1">
          <label className="block text-[11px] font-medium text-zinc-400 mb-1 flex items-center gap-1">
            <ArrowUpDown className="w-3 h-3 text-zinc-500" /> Sort Order
          </label>
          <select
            value={filterOptions.sortBy}
            onChange={handleSortChange}
            className="w-full px-3 py-1.5 bg-[#0c0e12] border border-white/[0.07] rounded-xl text-xs focus:outline-none focus:border-emerald-400/50 text-zinc-200"
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>
        </div>

      </div>
    </div>
  );
};
