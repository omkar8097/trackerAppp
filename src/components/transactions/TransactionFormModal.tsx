import React, { useMemo, useState } from 'react';
import { X, IndianRupee, Tag as TagIcon, CreditCard, AlignLeft, Plus, Hash, AlertCircle, Trash2, Sparkles, Check } from 'lucide-react';
import { useExpense } from '../../context/expenseHooks';
import { formatCurrency, getLocalDateISO } from '../../utils/formatters';
import { EntryPredictorModel } from '../../ai/entryPredictorModel';
import type { Transaction, TransactionType } from '../../types';
import { DatePicker } from '../common/DatePicker';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Transaction | null;
}

export const TransactionFormModal: React.FC<Props> = ({ isOpen, onClose, initialData }) => {
  if (!isOpen) return null;
  return (
    <TransactionFormModalContent
      key={initialData?.id || 'new'}
      onClose={onClose}
      initialData={initialData}
    />
  );
};

const TransactionFormModalContent: React.FC<{
  onClose: () => void;
  initialData?: Transaction | null;
}> = ({ onClose, initialData }) => {
  const { transactions, categories, availableTags, addTransaction, updateTransaction, addCategory, deleteCategory } = useExpense();

  const initialType: TransactionType = initialData ? initialData.type : 'expense';
  const defaultCat =
    initialData?.category ||
    categories.find((c) => c.type === initialType)?.name ||
    '';

  const [type, setType] = useState<TransactionType>(initialType);
  const [title, setTitle] = useState(initialData?.title || '');
  const [amount, setAmount] = useState(initialData ? String(initialData.amount) : '');
  const [category, setCategory] = useState(defaultCat);
  const [tags, setTags] = useState<string[]>(initialData?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [date, setDate] = useState(initialData?.date || getLocalDateISO);
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'bank_transfer' | 'digital_wallet'>(
    initialData?.paymentMethod || 'card'
  );
  
  // Custom Category State
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredCategories = categories.filter((c) => c.type === type);
  const selectedCategoryObj = filteredCategories.find((c) => c.name === category);

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    const available = categories.filter((c) => c.type === newType);
    if (available.length > 0) {
      setCategory(available[0].name);
    } else {
      setCategory('');
    }
  };

  const handleAddCustomCategory = async () => {
    const trimmed = customCategoryName.trim();
    if (!trimmed) return;
    try {
      const created = await addCategory(trimmed, type);
      setCategory(created.name);
      setCustomCategoryName('');
      setIsAddingCategory(false);
    } catch (err) {
      console.error('Failed to create custom category:', err);
    }
  };

  const handleDeleteCustomCategory = async () => {
    if (!selectedCategoryObj?.isCustom) return;
    await deleteCategory(selectedCategoryObj.id);
    const remaining = filteredCategories.filter((c) => c.id !== selectedCategoryObj.id);
    setCategory(remaining[0]?.name || '');
  };

  const handleAddTag = (tagToAdd?: string) => {
    const raw = tagToAdd || tagInput;
    const clean = raw.trim().toLowerCase().replace(/^#/, '');
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
    }
    setTagInput('');
    setShowTagSuggestions(false);
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const toggleSuggestedTag = (tag: string) => {
    if (tags.includes(tag)) {
      handleRemoveTag(tag);
    } else {
      setTags([...tags, tag]);
    }
  };

  const matchingTagSuggestions = availableTags.filter(
    (t) => t.toLowerCase().includes(tagInput.trim().toLowerCase()) && !tags.includes(t)
  );

  // On-device Naive Bayes + History Entry Predictor
  const predictorModel = useMemo(
    () => new EntryPredictorModel(transactions, categories),
    [transactions, categories]
  );

  const prediction = useMemo(() => {
    if (initialData) return null;
    return predictorModel.predict(title, notes);
  }, [predictorModel, title, notes, initialData]);

  const unappliedTags = prediction
    ? prediction.suggestedTags.filter((t) => !tags.includes(t))
    : [];

  const needsCategoryApply = Boolean(
    prediction &&
      categories.some((c) => c.name === prediction.predictedCategory) &&
      (category !== prediction.predictedCategory || type !== prediction.predictedType)
  );
  const needsAmountApply = Boolean(prediction?.suggestedAmount && !amount);
  const needsMethodApply = Boolean(
    prediction?.suggestedPaymentMethod && prediction.suggestedPaymentMethod !== paymentMethod
  );
  const hasAnyUnapplied =
    needsCategoryApply || needsAmountApply || needsMethodApply || unappliedTags.length > 0;

  const handleApplyPredictionCategory = (catName: string, predictedType?: TransactionType) => {
    const matched = categories.find((c) => c.name === catName);
    if (!matched) return;
    setType(predictedType || matched.type);
    setCategory(matched.name);
    setIsAddingCategory(false);
  };

  const handleApplyAllPredictions = () => {
    if (!prediction) return;
    const matched = categories.find((c) => c.name === prediction.predictedCategory);
    if (matched) {
      setType(prediction.predictedType);
      setCategory(matched.name);
      setIsAddingCategory(false);
    }
    if (prediction.suggestedAmount && !amount) {
      setAmount(String(prediction.suggestedAmount));
    }
    if (prediction.suggestedPaymentMethod) {
      setPaymentMethod(prediction.suggestedPaymentMethod);
    }
    if (unappliedTags.length > 0) {
      setTags((prev) => [...prev, ...unappliedTags]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // 1. Auto-resolve Category if custom category input is active or category is empty
    let finalCategory = category;
    if (isAddingCategory && customCategoryName.trim()) {
      try {
        const created = await addCategory(customCategoryName.trim(), type);
        finalCategory = created.name;
        setCategory(created.name);
        setIsAddingCategory(false);
      } catch (err) {
        console.error('Failed creating custom category on submit:', err);
        finalCategory = customCategoryName.trim();
      }
    }

    if (!finalCategory && filteredCategories.length > 0) {
      finalCategory = filteredCategories[0].name;
    }

    // 2. Validate Inputs with visual feedback
    const numAmount = parseFloat(amount);
    if (!title.trim()) {
      setFormError('Please enter a title or description.');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setFormError('Please enter a valid amount greater than ₹0.');
      return;
    }
    if (!date) {
      setFormError('Please select a valid date.');
      return;
    }
    if (!finalCategory) {
      setFormError('Please select or enter a category.');
      return;
    }

    setSubmitting(true);
    try {
      if (initialData) {
        await updateTransaction(initialData.id, {
          title: title.trim(),
          amount: numAmount,
          type,
          category: finalCategory,
          tags,
          date,
          notes: notes.trim() || '',
          paymentMethod,
        });
      } else {
        await addTransaction({
          title: title.trim(),
          amount: numAmount,
          type,
          category: finalCategory,
          tags,
          date,
          notes: notes.trim() || '',
          paymentMethod,
        });
      }
      onClose();
    } catch (err: any) {
      console.error('Failed saving transaction:', err);
      setFormError(err?.message || 'Failed to save transaction. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-md p-0 sm:p-4 overflow-y-auto animate-fade-in">
      <div className="bg-[#12141a] border border-white/[0.09] rounded-t-3xl sm:rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-zinc-100 animate-in slide-in-from-bottom sm:slide-in-from-bottom-0 duration-200">
        
        {/* Mobile Drag Indicator Handle */}
        <div className="w-12 h-1.5 bg-zinc-700/70 rounded-full mx-auto my-2 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.07] bg-[#0c0e12]/60">
          <h3 className="font-semibold text-lg text-zinc-100">
            {initialData ? 'Edit Transaction' : 'Add New Transaction'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
          
          {/* Validation Error Alert */}
          {formError && (
            <div className="p-3 rounded-xl bg-rose-400/10 border border-rose-400/25 text-rose-300 text-xs flex items-center gap-2 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Income vs Expense Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0c0e12] border border-white/[0.07]">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 rounded-lg font-medium text-xs transition-all flex items-center justify-center gap-1.5 ${
                type === 'expense'
                  ? 'bg-rose-400/15 text-rose-200 border border-rose-400/30 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              Expense (-)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 rounded-lg font-medium text-xs transition-all flex items-center justify-center gap-1.5 ${
                type === 'income'
                  ? 'bg-emerald-400/15 text-emerald-200 border border-emerald-400/30 shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              Income (+)
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Title / Description <span className="text-rose-300">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Grocery Shopping, Monthly Salary..."
              className="w-full px-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100 placeholder-zinc-600"
            />
          </div>

          {/* On-Device AI Entry Suggestion Strip */}
          {prediction && (
            <div className="p-3 rounded-xl bg-[#0c0e12]/90 border border-emerald-400/20 space-y-2 animate-in fade-in duration-150">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300 flex-shrink-0" />
                  <span className="text-[11px] font-medium text-emerald-200 truncate">
                    Smart Suggestion
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-400/10 border border-emerald-400/20 text-[10px] font-mono text-emerald-300/90">
                    {Math.round(prediction.categoryConfidence * 100)}%
                  </span>
                </div>
                {hasAnyUnapplied && (
                  <button
                    type="button"
                    onClick={handleApplyAllPredictions}
                    className="px-2.5 py-1 rounded-lg bg-emerald-400/15 hover:bg-emerald-400/25 border border-emerald-400/30 text-[11px] font-medium text-emerald-200 transition-colors flex items-center gap-1 flex-shrink-0"
                  >
                    <Check className="w-3 h-3" /> Apply All
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleApplyPredictionCategory(prediction.predictedCategory, prediction.predictedType)}
                  className={`px-2 py-1 rounded-lg text-[11px] border transition-colors flex items-center gap-1 ${
                    category === prediction.predictedCategory && type === prediction.predictedType
                      ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-200'
                      : 'bg-[#12141a] border-white/[0.08] text-zinc-300 hover:border-emerald-400/40 hover:text-emerald-200'
                  }`}
                >
                  <span className="capitalize text-zinc-400">{prediction.predictedType}:</span>
                  <span className="font-medium">{prediction.predictedCategory}</span>
                </button>

                {prediction.suggestedAmount !== null && (
                  <button
                    type="button"
                    onClick={() => setAmount(String(prediction.suggestedAmount))}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                      amount === String(prediction.suggestedAmount)
                        ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-[#12141a] border-white/[0.08] text-zinc-300 hover:border-emerald-400/40 hover:text-emerald-200'
                    }`}
                  >
                    {formatCurrency(prediction.suggestedAmount)}
                  </button>
                )}

                {prediction.suggestedPaymentMethod && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod(prediction.suggestedPaymentMethod!)}
                    className={`px-2 py-1 rounded-lg text-[11px] capitalize border transition-colors ${
                      paymentMethod === prediction.suggestedPaymentMethod
                        ? 'bg-emerald-400/15 border-emerald-400/35 text-emerald-200'
                        : 'bg-[#12141a] border-white/[0.08] text-zinc-300 hover:border-emerald-400/40 hover:text-emerald-200'
                    }`}
                  >
                    {prediction.suggestedPaymentMethod.replace('_', ' ')}
                  </button>
                )}

                {unappliedTags.map((suggestedTag) => (
                  <button
                    type="button"
                    key={suggestedTag}
                    onClick={() => handleAddTag(suggestedTag)}
                    className="px-2 py-1 rounded-lg text-[11px] font-mono bg-[#12141a] border border-white/[0.08] text-zinc-300 hover:border-emerald-400/40 hover:text-emerald-200 transition-colors"
                  >
                    + #{suggestedTag}
                  </button>
                ))}
              </div>

              <p className="text-[10px] text-zinc-500">{prediction.reason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">
                Amount (₹) <span className="text-rose-300">*</span>
              </label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-9 pr-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100 placeholder-zinc-600 font-mono"
                />
              </div>
            </div>

            {/* Date */}
            <div>
              <label htmlFor="transaction-date" className="block text-xs font-medium text-zinc-300 mb-1">
                Date <span className="text-rose-300">*</span>
              </label>
              <DatePicker
                id="transaction-date"
                ariaLabel="Transaction date"
                required
                value={date}
                onChange={setDate}
                placeholder="Select date"
              />
            </div>
          </div>

          {/* Category Selection & Custom Category Adder */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-zinc-300">Category</label>
              <button
                type="button"
                onClick={() => setIsAddingCategory(!isAddingCategory)}
                className="text-[11px] font-medium text-emerald-300/90 hover:underline flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> {isAddingCategory ? 'Select Existing' : 'Custom Category'}
              </button>
            </div>

            {isAddingCategory ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomCategory();
                    }
                  }}
                  placeholder="Enter new category name..."
                  className="flex-1 px-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100"
                />
                <button
                  type="button"
                  onClick={handleAddCustomCategory}
                  disabled={!customCategoryName.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-400/90 hover:bg-emerald-300 text-zinc-950 font-semibold text-xs transition-colors disabled:opacity-50 flex-shrink-0"
                >
                  Save Category
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <TagIcon className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100"
                  >
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name} {c.isCustom ? '(Custom)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {selectedCategoryObj?.isCustom && (
                  <button
                    type="button"
                    onClick={handleDeleteCustomCategory}
                    className="p-2.5 rounded-xl bg-[#0c0e12] border border-white/[0.08] text-zinc-400 hover:text-rose-300 hover:border-rose-400/30 transition-colors flex-shrink-0"
                    title={`Delete custom category "${selectedCategoryObj.name}"`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Multi-Tag System with Dropdown Suggestions */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">
              Tags (Multiple allowed)
            </label>
            <div className="flex items-center gap-2 mb-2 relative">
              <div className="relative flex-1">
                <Hash className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
                <input
                  type="text"
                  list="tag-suggestions-list"
                  value={tagInput}
                  onChange={(e) => {
                    setTagInput(e.target.value);
                    setShowTagSuggestions(true);
                  }}
                  onFocus={() => setShowTagSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="Type or select tag (e.g. vacation, tax-free)..."
                  className="w-full pl-9 pr-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100 placeholder-zinc-600"
                />

                {/* HTML5 Datalist Fallback */}
                <datalist id="tag-suggestions-list">
                  {availableTags.map((tag) => (
                    <option key={tag} value={tag} />
                  ))}
                </datalist>

                {/* Custom Interactive Dropdown Suggestions */}
                {showTagSuggestions && tagInput.trim() && matchingTagSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#14171f] border border-white/[0.09] rounded-xl shadow-2xl max-h-36 overflow-y-auto py-1">
                    {matchingTagSuggestions.map((tag) => (
                      <button
                        type="button"
                        key={tag}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleAddTag(tag)}
                        className="w-full text-left px-3 py-1.5 text-xs text-zinc-300 hover:bg-emerald-400/10 hover:text-emerald-300 font-mono flex items-center gap-1.5 transition-colors"
                      >
                        <Hash className="w-3 h-3 text-emerald-300/90" /> #{tag}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleAddTag()}
                disabled={!tagInput.trim()}
                className="px-3 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-zinc-200 font-medium text-xs transition-colors disabled:opacity-50 flex items-center gap-1 flex-shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add Tag
              </button>
            </div>

            {/* Selected Tags Chips */}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400/10 text-emerald-300 border border-emerald-400/25 text-xs font-mono animate-in fade-in duration-150"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="hover:text-rose-300 p-0.5 rounded"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Previously Used Tags Quick Picker */}
            {availableTags.length > 0 && (
              <div className="pt-1">
                <span className="text-[10px] text-zinc-400 block mb-1">Previously Used Tags:</span>
                <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
                  {availableTags.map((tag) => {
                    const isSelected = tags.includes(tag);
                    return (
                      <button
                        type="button"
                        key={tag}
                        onClick={() => toggleSuggestedTag(tag)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-colors ${
                          isSelected
                            ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/35 font-medium'
                            : 'bg-[#0c0e12] border border-white/[0.07] text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Payment Method</label>
            <div className="relative">
              <CreditCard className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full pl-9 pr-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100 capitalize"
              >
                <option value="card">Credit / Debit Card</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cash">Cash</option>
                <option value="digital_wallet">Digital Wallet</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Optional Notes</label>
            <div className="relative">
              <AlignLeft className="w-4 h-4 absolute left-3 top-3 text-zinc-500" />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional details, receipt reference..."
                className="w-full pl-9 pr-3 py-2 bg-[#0c0e12] border border-white/[0.08] rounded-xl text-sm focus:outline-none focus:border-emerald-400/50 text-zinc-100 placeholder-zinc-600"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.07]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-400/90 hover:bg-emerald-300 text-zinc-950 transition-colors shadow-sm disabled:opacity-50"
            >
              {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
