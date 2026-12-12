import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EntryPredictorModel } from '../../ai/entryPredictorModel.ts';
import { analyzeFinancialHealth } from '../../ai/financialAdvisorModel.ts';
import { DEFAULT_CATEGORIES } from '../defaultData.ts';
import type { Budget, Transaction } from '../../types/index.ts';

const HISTORY_TX: Transaction[] = [
  {
    id: 'h1',
    title: 'Swiggy Dinner Order',
    amount: 480,
    type: 'expense',
    category: 'Food & Groceries',
    tags: ['dinner', 'swiggy'],
    date: '2026-08-05',
    paymentMethod: 'digital_wallet',
    createdAt: 1000,
  },
  {
    id: 'h2',
    title: 'Swiggy Lunch Bowl',
    amount: 320,
    type: 'expense',
    category: 'Food & Groceries',
    tags: ['lunch', 'swiggy'],
    date: '2026-08-08',
    paymentMethod: 'digital_wallet',
    createdAt: 2000,
  },
  {
    id: 'h3',
    title: 'Monthly Tech Salary',
    amount: 90000,
    type: 'income',
    category: 'Salary & Wages',
    tags: ['salary'],
    date: '2026-08-01',
    paymentMethod: 'bank_transfer',
    createdAt: 3000,
  },
  {
    id: 'h4',
    title: 'Spotify Premium',
    amount: 199,
    type: 'expense',
    category: 'Subscriptions & Software',
    tags: ['music'],
    date: '2026-07-10',
    paymentMethod: 'card',
    createdAt: 4000,
  },
  {
    id: 'h5',
    title: 'Food & Groceries Supermarket',
    amount: 2000,
    type: 'expense',
    category: 'Food & Groceries',
    date: '2026-07-15',
    paymentMethod: 'card',
    createdAt: 5000,
  },
  {
    id: 'h6',
    title: 'Weekend Dinner Party',
    amount: 8500,
    type: 'expense',
    category: 'Food & Groceries',
    date: '2026-08-09', // Sunday
    paymentMethod: 'card',
    createdAt: 6000,
  },
];

const SAMPLE_BUDGETS: Budget[] = [
  { categoryId: 'exp_food', categoryName: 'Food & Groceries', monthlyLimit: 7000 },
];

describe('EntryPredictorModel', () => {
  it('predicts category, type, amount, payment method, and tags from history', () => {
    const model = new EntryPredictorModel(HISTORY_TX, DEFAULT_CATEGORIES);
    const pred = model.predict('Swiggy');

    assert.ok(pred);
    assert.equal(pred.predictedType, 'expense');
    assert.equal(pred.predictedCategory, 'Food & Groceries');
    assert.equal(pred.suggestedAmount, 400); // median of 480 and 320
    assert.equal(pred.suggestedPaymentMethod, 'digital_wallet');
    assert.ok(pred.suggestedTags.includes('swiggy'));
  });

  it('predicts income from domain priors even without direct title history', () => {
    const model = new EntryPredictorModel(HISTORY_TX, DEFAULT_CATEGORIES);
    const pred = model.predict('Client Freelance Invoice');

    assert.ok(pred);
    assert.equal(pred.predictedType, 'income');
    assert.equal(pred.predictedCategory, 'Freelance & Projects');
  });

  it('adapts to custom categories added by the user', () => {
    const customCategories = [
      ...DEFAULT_CATEGORIES,
      { id: 'c1', name: 'Pet Care', type: 'expense' as const, icon: 'Tag', color: '#5BB998', isCustom: true },
    ];
    const customTx: Transaction[] = [
      ...HISTORY_TX,
      {
        id: 'pet1',
        title: 'Dog Kibble & Vet',
        amount: 1800,
        type: 'expense',
        category: 'Pet Care',
        tags: ['dog'],
        date: '2026-08-10',
        paymentMethod: 'card',
        createdAt: 7000,
      },
    ];
    const model = new EntryPredictorModel(customTx, customCategories);
    const pred = model.predict('Dog Kibble');

    assert.ok(pred);
    assert.equal(pred.predictedCategory, 'Pet Care');
    assert.equal(pred.suggestedAmount, 1800);
  });
});

describe('analyzeFinancialHealth', () => {
  it('computes health score, budget overage, and spending spike alerts', () => {
    const report = analyzeFinancialHealth(HISTORY_TX, SAMPLE_BUDGETS, new Date(2026, 7, 15));

    assert.ok(report.healthScore >= 0 && report.healthScore <= 100);
    assert.equal(report.monthlyIncome, 90000);
    assert.equal(report.monthlyExpense, 9300); // 480 + 320 + 8500 in Aug
    assert.equal(report.topExpenseCategory?.name, 'Food & Groceries');

    const ids = report.recommendations.map((r) => r.id);
    assert.ok(ids.includes('budget-over-exp_food'));
    assert.ok(ids.includes('spike-Food & Groceries'));
  });

  it('handles empty transaction lists gracefully', () => {
    const report = analyzeFinancialHealth([], []);
    assert.equal(report.healthScore, 50);
    assert.equal(report.recommendations[0].id, 'no-data');
  });
});
