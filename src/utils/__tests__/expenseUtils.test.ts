import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDate,
  getLocalDateISO,
  parseLocalDate,
  sanitizeCSVCell,
} from '../formatters.ts';
import {
  DEFAULT_FILTER_OPTIONS,
  computeFinancialSummary,
  filterAndSortTransactions,
  sanitizeFirestorePayload,
} from '../expenseHelpers.ts';
import type { Transaction } from '../../types/index.ts';

const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    title: 'Monthly Salary',
    amount: 50000,
    type: 'income',
    category: 'Salary & Wages',
    tags: ['work', 'monthly'],
    date: '2026-08-05',
    notes: 'August payout',
    paymentMethod: 'bank_transfer',
    createdAt: 1000,
  },
  {
    id: '2',
    title: 'Grocery Store',
    amount: 2500,
    type: 'expense',
    category: 'Food & Groceries',
    tags: ['essential'],
    date: '2026-08-10',
    notes: 'Vegetables and staples',
    paymentMethod: 'card',
    createdAt: 2000,
  },
  {
    id: '3',
    title: 'Flight Ticket',
    amount: 8500,
    type: 'expense',
    category: 'Transportation & Gas',
    tags: ['vacation'],
    date: '2026-07-20',
    paymentMethod: 'digital_wallet',
    createdAt: 3000,
  },
];

describe('formatters', () => {
  it('formats local ISO dates without UTC day shift', () => {
    const d = new Date(2026, 7, 23, 0, 15, 0); // Aug 23, 2026 00:15 local
    assert.equal(getLocalDateISO(d), '2026-08-23');

    const parsed = parseLocalDate('2026-08-23');
    assert.equal(parsed.getFullYear(), 2026);
    assert.equal(parsed.getMonth(), 7);
    assert.equal(parsed.getDate(), 23);
    assert.equal(formatDate('2026-08-23'), 'Aug 23, 2026');
  });

  it('neutralizes CSV formula injection characters and escapes quotes', () => {
    assert.equal(sanitizeCSVCell('=CMD("calc")'), '"\'=CMD(""calc"")"');
    assert.equal(sanitizeCSVCell('+1234'), '"\'+1234"');
    assert.equal(sanitizeCSVCell('-100'), '"\'-100"');
    assert.equal(sanitizeCSVCell('@SUM(A1:A2)'), '"\'@SUM(A1:A2)"');
    assert.equal(sanitizeCSVCell('Coffee "Latte"'), '"Coffee ""Latte"""');
  });
});

describe('expenseHelpers', () => {
  it('strips undefined values from Firestore payloads', () => {
    const cleaned = sanitizeFirestorePayload({
      title: 'Coffee',
      amount: 150,
      notes: undefined,
      tags: ['cafe'],
    });
    assert.deepEqual(cleaned, { title: 'Coffee', amount: 150, tags: ['cafe'] });
    assert.equal('notes' in cleaned, false);
  });

  it('filters by type, tag, search term, date range, and sorts accurately', () => {
    const byTag = filterAndSortTransactions(SAMPLE_TRANSACTIONS, {
      ...DEFAULT_FILTER_OPTIONS,
      tag: 'vacation',
    });
    assert.equal(byTag.length, 1);
    assert.equal(byTag[0].id, '3');

    const bySearch = filterAndSortTransactions(SAMPLE_TRANSACTIONS, {
      ...DEFAULT_FILTER_OPTIONS,
      searchTerm: 'august',
    });
    assert.equal(bySearch.length, 1);
    assert.equal(bySearch[0].id, '1');

    const sortedAsc = filterAndSortTransactions(SAMPLE_TRANSACTIONS, {
      ...DEFAULT_FILTER_OPTIONS,
      sortBy: 'amount_asc',
    });
    assert.deepEqual(
      sortedAsc.map((t) => t.id),
      ['2', '3', '1']
    );
  });

  it('computes total, monthly, net balance, and savings rate', () => {
    const summary = computeFinancialSummary(SAMPLE_TRANSACTIONS, {
      start: '2026-08-01',
      end: '2026-08-31',
    });
    assert.equal(summary.totalIncome, 50000);
    assert.equal(summary.totalExpense, 11000);
    assert.equal(summary.netBalance, 39000);
    assert.equal(summary.monthlyIncome, 50000);
    assert.equal(summary.monthlyExpense, 2500);
    assert.equal(summary.savingsRate, 78);
  });
});
