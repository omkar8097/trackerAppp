import type { Transaction } from '../types/index.ts';

export const getLocalDateISO = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseLocalDate = (dateString: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString.trim());
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date(dateString);
};

export const formatCurrency = (amount: number, currency: string = 'INR'): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  const date = parseLocalDate(dateString);
  if (isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

export const getCurrentMonthISO = (): { start: string; end: string } => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();
  
  return {
    start: `${year}-${month}-01`,
    end: `${year}-${month}-${String(lastDay).padStart(2, '0')}`,
  };
};

export const sanitizeCSVCell = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};

export const exportToCSV = (transactions: Transaction[], filename: string = 'expenseflow_transactions_export.csv') => {
  if (!transactions || !transactions.length) return;

  // Comprehensive CSV Headers
  const headers = [
    'Transaction ID',
    'Date',
    'Title / Description',
    'Type',
    'Category',
    'Tags',
    'Amount (₹)',
    'Payment Method',
    'Notes',
    'Created Timestamp'
  ];

  const rows = transactions.map((t) => {
    const formattedTags = (t.tags || []).map((tag) => `#${tag}`).join('; ');
    const paymentMethodLabel = (t.paymentMethod || 'card').replace('_', ' ');
    const createdAtIso = t.createdAt ? new Date(t.createdAt).toISOString() : '';

    return [
      sanitizeCSVCell(t.id),
      sanitizeCSVCell(t.date),
      sanitizeCSVCell(t.title),
      sanitizeCSVCell(t.type.toUpperCase()),
      sanitizeCSVCell(t.category),
      sanitizeCSVCell(formattedTags),
      t.amount,
      sanitizeCSVCell(paymentMethodLabel),
      sanitizeCSVCell(t.notes || ''),
      sanitizeCSVCell(createdAtIso),
    ];
  });

  // Include UTF-8 BOM (\uFEFF) for Excel, Numbers, and Google Sheets compatibility
  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
